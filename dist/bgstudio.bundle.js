/*!
 * ST BGStudio v1.2.0+f7e45efe95
 * Built: 2026-12-08T02:38:54.468Z
 * Repo: https://github.com/cone97218-alt/bgstudio
 */
(function (globalScope) {
  'use strict';

  const BGS = {
    VERSION: "1.2.0",
    BUILD_HASH: "f7e45efe95",
    BUILD_TIME: "2026-12-08T02:38:54.468Z",
    REPO: 'cone97218-alt/bgstudio',
    BRANCH: 'main',
  };

  // === MODULE: core/env.js ===
  {
    // Host environment bridge, idempotent runtime cleanup, and IndexedDB helpers
    const host = (window.parent && window.parent !== window) ? window.parent : window;
    const doc = host.document;

    const RUNTIME_SYM = Symbol.for('st-bgstudio-runtime');
    const HOTSTATE_SYM = Symbol.for('st-bgstudio-hotstate');

    // Run previous runtime cleanup before initializing (hot-reload safe)
    if (typeof host[RUNTIME_SYM] === 'function') {
      try {
        host[RUNTIME_SYM]();
      } catch (err) {
        console.warn('[BGStudio] Previous cleanup error:', err);
      }
    }

    const HostAbortController = host.AbortController || AbortController;
    const abortController = new HostAbortController();
    const cleanupFns = [];
    let isCleanedUp = false;

    function onCleanup(fn) {
      if (typeof fn === 'function') cleanupFns.push(fn);
    }

    function cleanup() {
      if (isCleanedUp) return;
      isCleanedUp = true;
      try { abortController.abort(); } catch {}
      for (let i = cleanupFns.length - 1; i >= 0; i--) {
        try { cleanupFns[i](); } catch (err) {
          console.warn('[BGStudio] Cleanup hook error:', err);
        }
      }
      cleanupFns.length = 0;
      if (host[RUNTIME_SYM] === cleanup) {
        try { delete host[RUNTIME_SYM]; } catch { host[RUNTIME_SYM] = null; }
      }
    }

    host[RUNTIME_SYM] = cleanup;
    window.addEventListener('unload', cleanup, { once: true });

    function notify(type, msg) {
      try {
        if (host.toastr && typeof host.toastr[type] === 'function') {
          host.toastr[type](msg, 'BGStudio');
          return;
        }
      } catch {}
      console.log(`[BGStudio:${type}]`, msg);
    }

    function escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeDecode(str) {
      try {
        return decodeURIComponent(str);
      } catch {
        return str;
      }
    }

    /**
     * Normalize any background reference (css url(...), /backgrounds/foo.jpg, backgrounds/foo%201.jpg, foo.jpg)
     * into a canonical lowercase key for reliable matching across ST, bgBinding, and window.themeManager.
     */
    function normalizeBgKey(raw) {
      if (!raw || typeof raw !== 'string') return '';
      let s = raw.trim();
      const urlMatch = s.match(/^url\((['"]?)(.*?)\1\)$/i);
      if (urlMatch) s = urlMatch[2].trim();
      // Strip origin if present
      s = s.replace(/^https?:\/\/[^/]+/i, '');
      // Strip query/hash
      s = s.split(/[?#]/)[0];
      s = safeDecode(s).replace(/\\/g, '/').replace(/^\/+/, '');
      if (s.toLowerCase().startsWith('backgrounds/')) {
        s = s.slice('backgrounds/'.length);
      }
      return s.toLowerCase();
    }

    function extractBgFileFromCssUrl(cssVal) {
      if (!cssVal || typeof cssVal !== 'string' || cssVal === 'none') return '';
      const m = cssVal.match(/url\((['"]?)(.*?)\1\)/i);
      if (!m) return '';
      return normalizeBgKey(m[2]);
    }

    // IndexedDB helper for KV & Thumbnails
    function openIdb(dbName, storeName) {
      return new Promise((resolve, reject) => {
        try {
          const idb = host.indexedDB || window.indexedDB;
          if (!idb) return reject(new Error('IndexedDB unavailable'));
          const req = idb.open(dbName, 1);
          req.onupgradeneeded = () => {
            if (!req.result.objectStoreNames.contains(storeName)) {
              req.result.createObjectStore(storeName);
            }
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        } catch (e) {
          reject(e);
        }
      });
    }

    function createIdbStore(dbName, storeName) {
      let dbPromise = null;
      function getDb() {
        if (!dbPromise) dbPromise = openIdb(dbName, storeName);
        return dbPromise;
      }
      return {
        async get(key) {
          try {
            const db = await getDb();
            return await new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readonly');
              const req = tx.objectStore(storeName).get(key);
              req.onsuccess = () => resolve(req.result);
              req.onerror = () => reject(req.error);
            });
          } catch {
            return null;
          }
        },
        async set(key, val) {
          try {
            const db = await getDb();
            await new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readwrite');
              tx.objectStore(storeName).put(val, key);
              tx.oncomplete = () => resolve();
              tx.onerror = () => reject(tx.error);
            });
          } catch {}
        },
        async del(key) {
          try {
            const db = await getDb();
            await new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readwrite');
              tx.objectStore(storeName).delete(key);
              tx.oncomplete = () => resolve();
              tx.onerror = () => reject(tx.error);
            });
          } catch {}
        },
        async clear() {
          try {
            const db = await getDb();
            await new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readwrite');
              tx.objectStore(storeName).clear();
              tx.oncomplete = () => resolve();
              tx.onerror = () => reject(tx.error);
            });
          } catch {}
        },
        async count() {
          try {
            const db = await getDb();
            return await new Promise((resolve, reject) => {
              const tx = db.transaction(storeName, 'readonly');
              const req = tx.objectStore(storeName).count();
              req.onsuccess = () => resolve(req.result || 0);
              req.onerror = () => reject(req.error);
            });
          } catch {
            return 0;
          }
        },
      };
    }

    const kvDb = createIdbStore('st_bgstudio_db', 'kv');
    const thumbDb = createIdbStore('st_bgstudio_thumbs', 'thumbs');

    BGS.env = {
      host,
      doc,
      signal: abortController.signal,
      onCleanup,
      cleanup,
      notify,
      escapeHtml,
      safeDecode,
      normalizeBgKey,
      extractBgFileFromCssUrl,
      kvDb,
      thumbDb,
      HOTSTATE_SYM,
    };
  }

  // === MODULE: core/store.js ===
  {
    // Reactive preference store (IndexedDB primary + localStorage sync + dirty-key guard)
    const LS_PREFS_KEY = 'st_bgstudio_prefs_v1';
    const IDB_PREFS_KEY = 'prefs_v1';

    const DEFAULT_PREFS = Object.freeze({
      // Independent Performance Engine
      perfEnabled: true,
      hdThumbnails: true,
      hdMaxEdge: 560, // 480 | 560 | 720 | 0 (original)
      smoothRender: true,
      fastSearch: true,
      crispNativeTitle: true,

      // Independent Appearance Engine (false = 100% native ST drawer appearance)
      uiEnabled: true,
      themeId: 'native-polish',
      colorMode: 'auto', // 'auto' | 'light' | 'dark'
      showTitles: 'always', // 'always' | 'hover' | 'clean'
      cardRatio: 'auto', // 'auto' | '16/9' | '4/3' | '1/1' | '3/4'
      showBoundBadges: true,
      filterBoundOnly: false,
      hideScrollbar: true,
    });

    const PREF_KEYS = Object.keys(DEFAULT_PREFS);
    const dirtyKeys = new Set();

    function readLocalSync() {
      try {
        const raw = BGS.env.host.localStorage?.getItem(LS_PREFS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    function sanitizePrefs(raw) {
      const out = { ...DEFAULT_PREFS };
      if (!raw || typeof raw !== 'object') return out;
      for (const k of PREF_KEYS) {
        if (Object.prototype.hasOwnProperty.call(raw, k) && typeof raw[k] === typeof DEFAULT_PREFS[k]) {
          out[k] = raw[k];
        }
      }
      return out;
    }

    const state = sanitizePrefs(readLocalSync());
    const listeners = new Set();

    function persistPrefs() {
      const snapshot = {};
      for (const k of PREF_KEYS) snapshot[k] = state[k];
      try {
        BGS.env.host.localStorage?.setItem(LS_PREFS_KEY, JSON.stringify(snapshot));
      } catch {}
      BGS.env.kvDb.set(IDB_PREFS_KEY, snapshot).catch(() => {});
    }

    async function hydrateFromIdb() {
      const saved = await BGS.env.kvDb.get(IDB_PREFS_KEY);
      if (!saved || typeof saved !== 'object') return;
      const merged = sanitizePrefs(saved);
      const changed = [];
      for (const k of PREF_KEYS) {
        // Never overwrite keys the user already modified in this session
        if (dirtyKeys.has(k)) continue;
        if (state[k] !== merged[k]) {
          state[k] = merged[k];
          changed.push(k);
        }
      }
      if (changed.length) emit(changed);
    }

    function emit(changedKeys) {
      for (const fn of listeners) {
        try { fn(state, changedKeys); } catch (err) {
          console.warn('[BGStudio] Store subscriber error:', err);
        }
      }
    }

    function get(key) {
      return key ? state[key] : { ...state };
    }

    function update(patch) {
      if (!patch || typeof patch !== 'object') return [];
      const changed = [];
      for (const k of Object.keys(patch)) {
        if (!PREF_KEYS.includes(k)) continue;
        dirtyKeys.add(k);
        if (state[k] !== patch[k]) {
          state[k] = patch[k];
          changed.push(k);
        }
      }
      if (changed.length) {
        persistPrefs();
        emit(changed);
      }
      return changed;
    }

    function reset() {
      return update({ ...DEFAULT_PREFS });
    }

    function subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    }

    BGS.env.onCleanup(() => listeners.clear());

    BGS.store = {
      DEFAULT_PREFS,
      PREF_KEYS,
      get,
      update,
      reset,
      subscribe,
      hydrateFromIdb,
    };
  }

  // === MODULE: core/hot-reload.js ===
  {
    // Stale-proof SHA-pinned multi-CDN remote hot-reload
    const REPO = BGS.REPO;
    const BRANCH = BGS.BRANCH;
    const VERSION_PATH = 'dist/version.json';
    const BUNDLE_PATH = 'dist/bgstudio.bundle.js';
    const KEY_CODE = 'loader_bundle_code';
    const KEY_HASH = 'loader_bundle_hash';
    const LS_HASH_KEY = 'st_bgstudio_loader_hash';

    let reloadInFlight = false;

    function fetchText(url, timeoutMs = 6500) {
      const { host } = BGS.env;
      return new Promise((resolve, reject) => {
        let done = false;
        const timer = host.setTimeout(() => {
          if (done) return;
          done = true;
          reject(new Error('timeout'));
        }, timeoutMs);
        host.fetch(url, { cache: 'no-store' })
          .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.text();
          })
          .then((text) => {
            if (done) return;
            done = true;
            host.clearTimeout(timer);
            resolve(text);
          })
          .catch((err) => {
            if (done) return;
            done = true;
            host.clearTimeout(timer);
            reject(err);
          });
      });
    }

    function firstFulfilled(promises) {
      return new Promise((resolve, reject) => {
        let pending = promises.length;
        let firstErr = null;
        if (!pending) return reject(new Error('empty'));
        promises.forEach((p) => {
          Promise.resolve(p).then(resolve, (err) => {
            if (!firstErr) firstErr = err;
            pending -= 1;
            if (pending === 0) reject(firstErr || new Error('all failed'));
          });
        });
      });
    }

    async function resolveSha() {
      try {
        const raw = await fetchText(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, 4000);
        const json = JSON.parse(raw);
        if (json && typeof json.sha === 'string' && json.sha.length >= 7) return json.sha;
      } catch {}
      return null;
    }

    function cdnUrls(relPath, ref) {
      const bust = ref === BRANCH ? `?t=${Date.now()}` : '';
      return [
        `https://fastly.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
        `https://gcore.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
        `https://testingcf.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
        `https://cdn.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
        `https://raw.githubusercontent.com/${REPO}/${ref}/${relPath}${bust}`,
      ];
    }

    async function fetchRemote(relPath, sha) {
      const { host } = BGS.env;
      if (sha) {
        return firstFulfilled(cdnUrls(relPath, sha).map((u) => fetchText(u, 6500)));
      }
      try {
        return await fetchText(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${relPath}?t=${Date.now()}`, 4500);
      } catch {
        host.fetch(`https://purge.jsdelivr.net/gh/${REPO}@${BRANCH}/${relPath}`).catch(() => {});
        return firstFulfilled(cdnUrls(relPath, BRANCH).slice(0, 4).map((u) => fetchText(u, 6500)));
      }
    }

    async function checkRemoteVersion() {
      const sha = await resolveSha();
      const verRaw = await fetchRemote(VERSION_PATH, sha);
      const ver = JSON.parse(verRaw);
      return { sha, ver };
    }

    async function reloadNow(options = {}) {
      const { silentIfLatest = false, force = false } = options;
      if (reloadInFlight) return { status: 'busy' };
      reloadInFlight = true;
      const { host, notify, kvDb, cleanup, HOTSTATE_SYM } = BGS.env;

      try {
        const { sha, ver } = await checkRemoteVersion();
        const remoteHash = String(ver?.buildHash || '');
        const remoteVersion = String(ver?.version || '');

        if (!force && remoteHash && remoteHash === BGS.BUILD_HASH) {
          if (!silentIfLatest) {
            notify('info', `已是最新版本 v${BGS.VERSION} (${BGS.BUILD_HASH.slice(0, 7)})`);
          }
          return { status: 'latest', version: BGS.VERSION, hash: BGS.BUILD_HASH };
        }

        const code = await fetchRemote(BUNDLE_PATH, sha);
        if (!code || code.length < 200 || !code.includes('ST BGStudio')) {
          throw new Error('远端脚本内容校验失败');
        }

        const finalHash = remoteHash || (code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i)?.[1] || '');
        await kvDb.set(KEY_CODE, code);
        if (finalHash) {
          await kvDb.set(KEY_HASH, finalHash);
          try { host.localStorage?.setItem(LS_HASH_KEY, finalHash); } catch {}
        }

        // Preserve UI open state across hot-swap
        const wasSettingsOpen = Boolean(BGS.studioUi?.isSettingsOpen?.());
        host[HOTSTATE_SYM] = {
          wasSettingsOpen,
          prevHash: BGS.BUILD_HASH,
          prevVersion: BGS.VERSION,
          upgradedTo: remoteVersion || BGS.VERSION,
          upgradedHash: finalHash,
        };

        cleanup();
        const fn = new Function(code);
        fn();
        return { status: 'reloaded', version: remoteVersion, hash: finalHash };
      } catch (err) {
        console.error('[BGStudio] Hot reload failed:', err);
        if (!silentIfLatest) {
          notify('error', `热更新失败：${err?.message || err}`);
        }
        return { status: 'error', error: err };
      } finally {
        reloadInFlight = false;
      }
    }

    BGS.hotReload = {
      checkRemoteVersion,
      reloadNow,
      isBusy: () => reloadInFlight,
    };
  }

  // === MODULE: core/theme-manager-bridge.js ===
  {
    // Deep compatibility bridge for 美化管理 (bgBinding.ts + window.themeManager) & #bg1 MutationObserver highlight sync
    const bgToThemes = new Map(); // normalizedKey -> string[] (theme names)
    const changeListeners = new Set();
    let connected = false;
    let currentThemeName = '';
    let activeBgKey = '';

    function rebuildThemeMap(tm) {
      bgToThemes.clear();
      if (!tm || typeof tm.getThemeList !== 'function') return;
      try {
        const list = tm.getThemeList() || [];
        for (const t of list) {
          if (!t || !t.background) continue;
          const key = BGS.env.normalizeBgKey(t.background);
          if (!key) continue;
          const arr = bgToThemes.get(key) || [];
          if (!arr.includes(t.name)) arr.push(t.name);
          bgToThemes.set(key, arr);
        }
      } catch (err) {
        console.warn('[BGStudio] Failed reading themeManager.getThemeList():', err);
      }
    }

    function getThemesForBg(bgfile) {
      const key = BGS.env.normalizeBgKey(bgfile);
      if (!key) return [];
      return bgToThemes.get(key) || [];
    }

    function emitBridgeUpdate(reason) {
      for (const fn of changeListeners) {
        try { fn(reason); } catch (err) {
          console.warn('[BGStudio] Bridge listener error:', err);
        }
      }
    }

    /**
     * Sync .selected-background across #bg_menu_content & #bg_custom_content
     * whenever #bg1's inline background-image changes (ST native OR 美化管理 st-api.ts direct write).
     */
    function syncHighlightFromBg1() {
      const { doc, extractBgFileFromCssUrl, normalizeBgKey } = BGS.env;
      const bg1 = doc.getElementById('bg1');
      if (!bg1) return;

      const rawCss = bg1.style.backgroundImage || '';
      const key = extractBgFileFromCssUrl(rawCss);
      if (!key) return;
      activeBgKey = key;

      const containers = [
        doc.getElementById('bg_menu_content'),
        doc.getElementById('bg_custom_content'),
      ].filter(Boolean);

      for (const container of containers) {
        const cards = container.querySelectorAll('.bg_example');
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const bgfile = card.getAttribute('bgfile') || card.getAttribute('data-bgfile') || '';
          const cardKey = normalizeBgKey(bgfile);
          const isMatch = Boolean(cardKey && cardKey === key);
          if (isMatch && !card.classList.contains('selected-background')) {
            card.classList.add('selected-background');
          } else if (!isMatch && card.classList.contains('selected-background')) {
            card.classList.remove('selected-background');
          }
        }
      }
    }

    function initBg1Observer() {
      const { doc, onCleanup } = BGS.env;
      const bg1 = doc.getElementById('bg1');
      if (!bg1) return;

      const mo = new MutationObserver(() => {
        syncHighlightFromBg1();
        emitBridgeUpdate('bg1-changed');
      });
      mo.observe(bg1, { attributes: true, attributeFilter: ['style'] });
      onCleanup(() => mo.disconnect());

      // Initial sync
      syncHighlightFromBg1();
    }

    function initThemeManagerHook() {
      const { host, doc, signal, onCleanup } = BGS.env;

      function attach(tm) {
        if (!tm) return;
        connected = true;
        rebuildThemeMap(tm);
        try {
          if (typeof tm.getCurrentTheme === 'function') {
            currentThemeName = String(tm.getCurrentTheme() || '');
          }
        } catch {}
        emitBridgeUpdate('tm-ready');

        if (typeof tm.onThemeChanged === 'function') {
          const off = tm.onThemeChanged((themeName) => {
            currentThemeName = String(themeName || '');
            rebuildThemeMap(tm);
            // Defer one microtask so st-api.ts finishes updating #bg1
            host.setTimeout(() => {
              syncHighlightFromBg1();
              emitBridgeUpdate('tm-changed');
            }, 60);
          });
          if (typeof off === 'function') {
            onCleanup(() => {
              try { off(); } catch {}
            });
          }
        }
      }

      if (host.themeManager && typeof host.themeManager.isReady === 'function' && host.themeManager.isReady()) {
        attach(host.themeManager);
      } else {
        doc.addEventListener(
          'themeManager:ready',
          () => {
            if (host.themeManager) attach(host.themeManager);
          },
          { once: true, signal }
        );
      }
    }

    function init() {
      initBg1Observer();
      initThemeManagerHook();
    }

    BGS.env.onCleanup(() => {
      changeListeners.clear();
      bgToThemes.clear();
    });

    BGS.tmBridge = {
      init,
      getThemesForBg,
      syncHighlightFromBg1,
      refreshBindings: () => {
        const tm = BGS.env.host.themeManager;
        if (tm) {
          rebuildThemeMap(tm);
          emitBridgeUpdate('tm-refresh');
        }
      },
      isConnected: () => connected,
      getBoundCount: () => bgToThemes.size,
      getCurrentThemeName: () => currentThemeName,
      getActiveBgKey: () => activeBgKey,
      subscribe: (fn) => {
        if (typeof fn === 'function') changeListeners.add(fn);
        return () => changeListeners.delete(fn);
      },
    };
  }

  // === MODULE: core/perf-engine.js ===
  {
    // Independent Performance Engine: HD Crisp IndexedDB Thumbnails + GPU Containment + Zero-Jank Lazy Queue
    // Works even when Appearance (uiEnabled) is OFF!

    const MAX_CONCURRENCY = 4;
    const ANIMATED_EXTS = new Set(['gif', 'webp', 'apng', 'mp4', 'webm']);

    const memBlobUrls = new Map(); // cacheKey -> objectURL
    const inFlightTasks = new Map(); // cacheKey -> Promise<string|null>
    const pendingQueue = [];
    let activeCount = 0;

    let cardIO = null;
    let folderIO = null;
    let contentMO = null;
    let folderMO = null;
    let initialized = false;

    function isAnimatedFile(filename) {
      const ext = String(filename || '').split('.').pop().toLowerCase();
      return ANIMATED_EXTS.has(ext);
    }

    function isStAnimationEnabled() {
      const cb = BGS.env.doc.getElementById('background_thumbnails_animation');
      return Boolean(cb && cb.checked);
    }

    function getFullBgUrl(bgfile, isCustom) {
      if (!bgfile) return '';
      if (isCustom) return encodeURI(bgfile);
      return `backgrounds/${encodeURIComponent(bgfile)}`;
    }

    function makeThumbCacheKey(bgfile, isCustom, maxEdge) {
      return `${isCustom ? 'c' : 's'}:${maxEdge}:${bgfile}`;
    }

    function runQueue() {
      while (activeCount < MAX_CONCURRENCY && pendingQueue.length > 0) {
        const job = pendingQueue.shift();
        if (!job || job.cancelled) continue;
        activeCount++;
        job.run()
          .catch(() => {})
          .finally(() => {
            activeCount--;
            runQueue();
          });
      }
    }

    async function decodeAndCompressToWebp(blob, maxEdge) {
      const { host, doc } = BGS.env;
      let bmp = null;
      let width = 0;
      let height = 0;

      if (typeof host.createImageBitmap === 'function') {
        bmp = await host.createImageBitmap(blob);
        width = bmp.width;
        height = bmp.height;
      } else {
        const tempUrl = (host.URL || URL).createObjectURL(blob);
        try {
          const img = new host.Image();
          img.decoding = 'async';
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = tempUrl;
          });
          bmp = img;
          width = img.naturalWidth || img.width;
          height = img.naturalHeight || img.height;
        } finally {
          (host.URL || URL).revokeObjectURL(tempUrl);
        }
      }

      try {
        if (!width || !height) return blob;
        const scale = Math.min(1, maxEdge / Math.max(width, height));
        const tw = Math.max(1, Math.round(width * scale));
        const th = Math.max(1, Math.round(height * scale));

        if (typeof host.OffscreenCanvas === 'function') {
          const oc = new host.OffscreenCanvas(tw, th);
          const ctx = oc.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(bmp, 0, 0, tw, th);
          const out = await oc.convertToBlob({ type: 'image/webp', quality: 0.86 });
          return out || blob;
        }

        const canvas = doc.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bmp, 0, 0, tw, th);
        return await new Promise((resolve) => {
          canvas.toBlob((out) => resolve(out || blob), 'image/webp', 0.86);
        });
      } finally {
        if (bmp && typeof bmp.close === 'function') {
          try { bmp.close(); } catch {}
        }
      }
    }

    async function resolveHdThumbUrl(bgfile, isCustom, isAnimated) {
      const prefs = BGS.store.get();
      const fullUrl = getFullBgUrl(bgfile, isCustom);
      if (!fullUrl) return null;

      // Original direct mode OR animated file when ST animation is ON -> use full URL directly
      const maxEdge = Number(prefs.hdMaxEdge || 0);
      if (maxEdge <= 0 || (isAnimated && isStAnimationEnabled())) {
        return fullUrl;
      }

      const cacheKey = makeThumbCacheKey(bgfile, isCustom, maxEdge);
      if (memBlobUrls.has(cacheKey)) {
        return memBlobUrls.get(cacheKey);
      }
      if (inFlightTasks.has(cacheKey)) {
        return inFlightTasks.get(cacheKey);
      }

      const task = (async () => {
        const { host, thumbDb } = BGS.env;
        // 1. Check IndexedDB cache first
        const cachedBlob = await thumbDb.get(cacheKey);
        if (cachedBlob instanceof Blob && cachedBlob.size > 0) {
          const objUrl = (host.URL || URL).createObjectURL(cachedBlob);
          memBlobUrls.set(cacheKey, objUrl);
          return objUrl;
        }

        // 2. Fetch full image & generate crisp HiDPI WebP thumbnail
        const res = await host.fetch(fullUrl, { cache: 'force-cache' });
        if (!res.ok) return null;
        const srcBlob = await res.blob();
        if (!srcBlob || srcBlob.size === 0) return null;

        // Small images (<= 160KB) or SVG: cache as-is without re-encoding
        let finalBlob = srcBlob;
        if (srcBlob.size > 160 * 1024 && srcBlob.type.startsWith('image/') && !srcBlob.type.includes('svg')) {
          try {
            finalBlob = await decodeAndCompressToWebp(srcBlob, maxEdge);
          } catch {
            finalBlob = srcBlob;
          }
        }

        thumbDb.set(cacheKey, finalBlob).catch(() => {});
        const objUrl = (host.URL || URL).createObjectURL(finalBlob);
        memBlobUrls.set(cacheKey, objUrl);
        return objUrl;
      })();

      inFlightTasks.set(cacheKey, task);
      try {
        return await task;
      } finally {
        inFlightTasks.delete(cacheKey);
      }
    }

    function upgradeCardThumbnail(card) {
      if (!card || !card.isConnected) return;
      const prefs = BGS.store.get();
      if (!prefs.perfEnabled || !prefs.hdThumbnails) return;

      const bgfile = card.getAttribute('bgfile');
      if (!bgfile) return;
      const isCustom = card.getAttribute('custom') === 'true';
      const isAnimated = card.getAttribute('animated') === 'true' || isAnimatedFile(bgfile);
      const maxEdge = Number(prefs.hdMaxEdge || 0);
      const stamp = `${maxEdge}:${isStAnimationEnabled() ? 1 : 0}`;
      if (card.dataset.bgsHdStamp === stamp) return;

      const clipper = card.querySelector('.thumbnail-clipper');
      if (!clipper) return;

      // Instant hit from memory cache -> zero queue delay
      const cacheKey = makeThumbCacheKey(bgfile, isCustom, maxEdge);
      if (maxEdge > 0 && memBlobUrls.has(cacheKey)) {
        clipper.style.backgroundImage = `url("${memBlobUrls.get(cacheKey)}")`;
        clipper.classList.remove('lazy-load-background');
        card.dataset.bgsHdStamp = stamp;
        return;
      }

      pendingQueue.push({
        cancelled: false,
        run: async () => {
          if (!card.isConnected) return;
          const url = await resolveHdThumbUrl(bgfile, isCustom, isAnimated);
          if (url && card.isConnected) {
            clipper.style.backgroundImage = `url("${url}")`;
            clipper.classList.remove('lazy-load-background');
            card.dataset.bgsHdStamp = stamp;
          }
        },
      });
      runQueue();
    }

    function upgradeFolderCover(tile) {
      if (!tile || !tile.isConnected) return;
      const prefs = BGS.store.get();
      if (!prefs.perfEnabled || !prefs.hdThumbnails) return;
      const cover = tile.querySelector('.bg_folder_tile_cover');
      if (!cover) return;

      const bgImg = cover.style.backgroundImage || '';
      // Upgrade ST's /thumbnail?type=bg&file=... URL to HD cached thumbnail
      const m = bgImg.match(/\/thumbnail\?[^"']*file=([^&"')]+)/i);
      if (!m) return;
      const bgfile = BGS.env.safeDecode(m[1]);
      if (!bgfile) return;

      const maxEdge = Number(prefs.hdMaxEdge || 0);
      const stamp = `f:${maxEdge}:${bgfile}`;
      if (tile.dataset.bgsHdStamp === stamp) return;

      pendingQueue.push({
        cancelled: false,
        run: async () => {
          if (!tile.isConnected) return;
          const url = await resolveHdThumbUrl(bgfile, false, isAnimatedFile(bgfile));
          if (url && tile.isConnected) {
            cover.style.backgroundImage = `url("${url}")`;
            tile.dataset.bgsHdStamp = stamp;
          }
        },
      });
      runQueue();
    }

    function decorateCardMetadata(card) {
      if (!card || !card.classList || !card.classList.contains('bg_example')) return;
      const bgfile = card.getAttribute('bgfile');
      if (!bgfile) return;

      // Rule 1 compatibility: keep .bg_example + bgfile + mirror data-bgfile
      if (card.getAttribute('data-bgfile') !== bgfile) {
        card.setAttribute('data-bgfile', bgfile);
      }

      // Bound theme badge (from window.themeManager)
      const prefs = BGS.store.get();
      const themes = BGS.tmBridge.getThemesForBg(bgfile);
      const showBadge = prefs.showBoundBadges && themes.length > 0;
      let badge = card.querySelector('.bgs-bound-badge');
      if (showBadge) {
        if (!badge) {
          badge = BGS.env.doc.createElement('span');
          badge.className = 'bgs-bound-badge';
          card.appendChild(badge);
        }
        const label = themes.length === 1 ? themes[0] : `${themes[0]} +${themes.length - 1}`;
        badge.textContent = label;
        badge.title = `已绑定美化：${themes.join('、')}`;
        card.setAttribute('data-bgs-bound', '1');
      } else {
        if (badge) badge.remove();
        card.removeAttribute('data-bgs-bound');
      }

      // Filter bound-only visibility
      if (prefs.filterBoundOnly) {
        card.classList.toggle('bgs-filter-hidden', themes.length === 0);
      } else {
        card.classList.remove('bgs-filter-hidden');
      }

      // Quick HD Preview action joins ST's own .jg-menu row (no extra floating chrome)
      let previewBtn = card.querySelector('.bgs-preview-btn');
      if (prefs.perfEnabled || prefs.uiEnabled) {
        const menu = card.querySelector('.jg-menu');
        if (!previewBtn) {
          previewBtn = BGS.env.doc.createElement('div');
          previewBtn.className = 'jg-button bgs-preview-btn fa-solid fa-expand';
          previewBtn.setAttribute('data-action', 'bgs-preview');
          previewBtn.setAttribute('role', 'button');
          previewBtn.title = '高清大图预览';
          previewBtn.setAttribute('aria-label', '高清大图预览');
        }
        const mount = menu || card;
        if (previewBtn.parentElement !== mount) mount.appendChild(previewBtn);
      } else if (previewBtn) {
        previewBtn.remove();
      }

      // Structural theme layout (caption-below-image vs overlay title)
      BGS.themeEngine?.layoutCard?.(card);
    }

    function scanAllCards() {
      const { doc } = BGS.env;
      const containers = [
        doc.getElementById('bg_menu_content'),
        doc.getElementById('bg_custom_content'),
      ].filter(Boolean);

      for (const container of containers) {
        const cards = container.querySelectorAll('.bg_example');
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          decorateCardMetadata(card);
          if (cardIO) cardIO.observe(card);
        }
      }

      const folderGrid = doc.getElementById('bg_folder_grid');
      if (folderGrid) {
        const tiles = folderGrid.querySelectorAll('.bg_folder_tile:not(.bg_new_folder_tile)');
        for (let i = 0; i < tiles.length; i++) {
          if (folderIO) folderIO.observe(tiles[i]);
        }
      }

      BGS.tmBridge.syncHighlightFromBg1();
    }

    function setupObservers() {
      const { doc } = BGS.env;
      if (cardIO) cardIO.disconnect();
      if (folderIO) folderIO.disconnect();
      if (contentMO) contentMO.disconnect();
      if (folderMO) folderMO.disconnect();

      cardIO = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              upgradeCardThumbnail(entry.target);
            }
          }
        },
        { root: null, rootMargin: '360px 0px', threshold: 0.01 }
      );

      folderIO = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              upgradeFolderCover(entry.target);
            }
          }
        },
        { root: null, rootMargin: '240px 0px', threshold: 0.01 }
      );

      const observeContainer = (el) => {
        if (!el) return;
        if (!contentMO) {
          contentMO = new MutationObserver((mutations) => {
            let addedAny = false;
            for (const m of mutations) {
              for (const node of m.addedNodes) {
                if (node.nodeType === 1 && node.classList?.contains('bg_example')) {
                  decorateCardMetadata(node);
                  if (cardIO) cardIO.observe(node);
                  addedAny = true;
                }
              }
            }
            if (addedAny) BGS.tmBridge.syncHighlightFromBg1();
          });
        }
        contentMO.observe(el, { childList: true });
      };

      observeContainer(doc.getElementById('bg_menu_content'));
      observeContainer(doc.getElementById('bg_custom_content'));

      const folderGrid = doc.getElementById('bg_folder_grid');
      if (folderGrid) {
        folderMO = new MutationObserver((mutations) => {
          for (const m of mutations) {
            if (m.type === 'childList') {
              for (const node of m.addedNodes) {
                if (node.nodeType === 1 && node.classList?.contains('bg_folder_tile')) {
                  if (folderIO) folderIO.observe(node);
                }
              }
            } else if (m.type === 'attributes' && m.target.classList?.contains('bg_folder_tile_cover')) {
              const tile = m.target.closest('.bg_folder_tile');
              if (tile && folderIO) folderIO.observe(tile);
            }
          }
        });
        folderMO.observe(folderGrid, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
      }
    }

    function applyPerfAttributes() {
      const { doc } = BGS.env;
      const drawer = doc.getElementById('Backgrounds');
      if (!drawer) return;
      const prefs = BGS.store.get();

      if (prefs.perfEnabled) {
        drawer.setAttribute('data-bgs-perf', 'on');
        drawer.setAttribute('data-bgs-smooth', prefs.smoothRender ? 'on' : 'off');
        drawer.setAttribute('data-bgs-crisp-title', prefs.crispNativeTitle ? 'on' : 'off');
      } else {
        drawer.removeAttribute('data-bgs-perf');
        drawer.removeAttribute('data-bgs-smooth');
        drawer.removeAttribute('data-bgs-crisp-title');
      }
    }

    async function clearThumbCache() {
      const { host, thumbDb, doc } = BGS.env;
      for (const url of memBlobUrls.values()) {
        try { (host.URL || URL).revokeObjectURL(url); } catch {}
      }
      memBlobUrls.clear();
      await thumbDb.clear();
      doc.querySelectorAll('#Backgrounds [data-bgs-hd-stamp]').forEach((el) => {
        el.removeAttribute('data-bgs-hd-stamp');
      });
      scanAllCards();
    }

    function evictThumbCache(bgfile, isCustom) {
      const { host, thumbDb } = BGS.env;
      for (const edge of [0, 480, 560, 720]) {
        const key = makeThumbCacheKey(bgfile, isCustom, edge);
        if (memBlobUrls.has(key)) {
          try { (host.URL || URL).revokeObjectURL(memBlobUrls.get(key)); } catch {}
          memBlobUrls.delete(key);
        }
        thumbDb.del(key).catch(() => {});
      }
    }

    // Zero-reflow instant search filter (replaces ST's jQuery .toggle() layout thrash)
    function applyFastSearch(rawQuery) {
      const { doc } = BGS.env;
      const q = String(rawQuery || '').trim().toLowerCase();
      const containers = [
        doc.getElementById('bg_menu_content'),
        doc.getElementById('bg_custom_content'),
      ].filter(Boolean);

      for (const container of containers) {
        const cards = container.querySelectorAll('.bg_example');
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          if (!q) {
            card.classList.remove('bgs-search-hidden');
            continue;
          }
          let hay = card.dataset.bgsSearchKey;
          if (!hay) {
            hay = `${card.getAttribute('title') || ''} ${card.getAttribute('bgfile') || ''}`.toLowerCase();
            card.dataset.bgsSearchKey = hay;
          }
          card.classList.toggle('bgs-search-hidden', !hay.includes(q));
        }
      }

      const folderGrid = doc.getElementById('bg_folder_grid');
      if (folderGrid) {
        const tiles = folderGrid.querySelectorAll('.bg_folder_tile:not(.bg_new_folder_tile)');
        for (let i = 0; i < tiles.length; i++) {
          const tile = tiles[i];
          if (!q) {
            tile.classList.remove('bgs-search-hidden');
            continue;
          }
          const name = (tile.querySelector('.bg_folder_tile_name')?.textContent || '').toLowerCase();
          tile.classList.toggle('bgs-search-hidden', !name.includes(q));
        }
      }
    }

    function initFastSearch() {
      const { doc, signal, onCleanup } = BGS.env;
      const input = doc.getElementById('bg-filter');
      if (!input) return;

      input.addEventListener(
        'input',
        (e) => {
          const prefs = BGS.store.get();
          if (!prefs.perfEnabled || !prefs.fastSearch) return;
          e.stopImmediatePropagation();
          applyFastSearch(input.value);
        },
        { capture: true, signal }
      );

      onCleanup(() => {
        doc.querySelectorAll('#Backgrounds .bgs-search-hidden').forEach((el) => {
          el.classList.remove('bgs-search-hidden');
        });
      });
    }

    async function getCacheCount() {
      return BGS.env.thumbDb.count();
    }

    function init() {
      if (initialized) return;
      initialized = true;

      applyPerfAttributes();
      setupObservers();
      initFastSearch();
      scanAllCards();

      // Re-scan when #Backgrounds drawer opens
      const drawer = BGS.env.doc.getElementById('Backgrounds');
      if (drawer) {
        const drawerMO = new MutationObserver(() => {
          if (drawer.classList.contains('openDrawer')) {
            scanAllCards();
          }
        });
        drawerMO.observe(drawer, { attributes: true, attributeFilter: ['class'] });
        BGS.env.onCleanup(() => drawerMO.disconnect());
      }

      BGS.store.subscribe((_state, changed) => {
        applyPerfAttributes();
        if (changed.some((k) => ['perfEnabled', 'hdThumbnails', 'hdMaxEdge', 'showBoundBadges', 'filterBoundOnly', 'uiEnabled'].includes(k))) {
          scanAllCards();
        }
      });

      BGS.tmBridge.subscribe(() => {
        scanAllCards();
      });

      BGS.env.onCleanup(() => {
        if (cardIO) cardIO.disconnect();
        if (folderIO) folderIO.disconnect();
        if (contentMO) contentMO.disconnect();
        if (folderMO) folderMO.disconnect();
        pendingQueue.forEach((j) => { j.cancelled = true; });
        pendingQueue.length = 0;

        const { host, doc } = BGS.env;
        for (const url of memBlobUrls.values()) {
          try { (host.URL || URL).revokeObjectURL(url); } catch {}
        }
        memBlobUrls.clear();
        inFlightTasks.clear();

        const d = doc.getElementById('Backgrounds');
        if (d) {
          d.removeAttribute('data-bgs-perf');
          d.removeAttribute('data-bgs-smooth');
          d.removeAttribute('data-bgs-crisp-title');
          d.querySelectorAll('.bgs-bound-badge, .bgs-preview-btn').forEach((el) => el.remove());
          d.querySelectorAll('.bgs-filter-hidden').forEach((el) => el.classList.remove('bgs-filter-hidden'));
        }
      });
    }

    BGS.perf = {
      init,
      scanAllCards,
      clearThumbCache,
      evictThumbCache,
      getCacheCount,
      getFullBgUrl,
    };
  }

  // === MODULE: core/batch-delete.js ===
  {
    // Batch Delete Engine for Global & Chat Backgrounds (4-concurrency safe API + built-in confirm modal)
    const BATCH_BAR_ID = 'bgs-batch-bar';
    const CONFIRM_ID = 'st-bgs-confirm-overlay';

    let batchActive = false;
    const selectedFiles = new Set(); // key: `${isCustom ? 'c' : 'g'}::${bgfile}`
    let deleting = false;

    function makeKey(bgfile, isCustom) {
      return `${isCustom ? 'c' : 'g'}::${bgfile}`;
    }

    function parseKey(key) {
      const idx = key.indexOf('::');
      return {
        isCustom: key.slice(0, idx) === 'c',
        bgfile: key.slice(idx + 2),
      };
    }

    function getActiveContainer() {
      const { doc } = BGS.env;
      const chatTab = doc.getElementById('bg_chat_tab');
      const isChatVisible = chatTab && chatTab.style.display !== 'none' && chatTab.offsetParent !== null;
      return isChatVisible ? doc.getElementById('bg_custom_content') : doc.getElementById('bg_menu_content');
    }

    function getRequestHeadersSafe() {
      const { host } = BGS.env;
      try {
        const ctx = host.SillyTavern?.getContext?.();
        if (ctx && typeof ctx.getRequestHeaders === 'function') {
          return ctx.getRequestHeaders();
        }
      } catch {}
      return { 'Content-Type': 'application/json' };
    }

    function syncBatchUi() {
      const { doc } = BGS.env;
      const drawer = doc.getElementById('Backgrounds');
      if (drawer) {
        drawer.classList.toggle('bgs-batch-mode', batchActive);
      }

      const bar = doc.getElementById(BATCH_BAR_ID);
      if (bar) {
        bar.classList.toggle('is-visible', batchActive);
        const countEl = bar.querySelector('[data-bgs-batch="count"]');
        if (countEl) countEl.textContent = `已选 ${selectedFiles.size} 张`;
        const delBtn = bar.querySelector('[data-bgs-batch-act="delete"]');
        if (delBtn) {
          delBtn.disabled = deleting || selectedFiles.size === 0;
          delBtn.innerHTML = deleting
            ? '<i class="fa-solid fa-spinner fa-spin"></i> 删除中'
            : `<i class="fa-solid fa-trash-can"></i> 删除 (${selectedFiles.size})`;
        }
      }

      // Sync card selection visual state in-place
      doc.querySelectorAll('#bg_menu_content .bg_example, #bg_custom_content .bg_example').forEach((card) => {
        const bgfile = card.getAttribute('bgfile') || '';
        const isCustom = card.getAttribute('custom') === 'true';
        const isSel = batchActive && selectedFiles.has(makeKey(bgfile, isCustom));
        card.classList.toggle('bgs-batch-selected', isSel);
      });

      // Sync toolbar toggle button state
      doc.querySelectorAll('[data-bgs-act="toggle-batch"], #bgs-native-batch-btn').forEach((btn) => {
        btn.classList.toggle('is-active', batchActive);
      });
    }

    function enterBatchMode() {
      batchActive = true;
      selectedFiles.clear();
      syncBatchUi();
    }

    function exitBatchMode() {
      batchActive = false;
      selectedFiles.clear();
      syncBatchUi();
    }

    function toggleBatchMode() {
      if (batchActive) exitBatchMode();
      else enterBatchMode();
    }

    function selectAllVisible() {
      const container = getActiveContainer();
      if (!container) return;
      const cards = container.querySelectorAll('.bg_example');
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (card.classList.contains('bgs-filter-hidden') || card.classList.contains('bgs-search-hidden')) continue;
        if (card.style.display === 'none') continue;
        const bgfile = card.getAttribute('bgfile');
        if (!bgfile) continue;
        const isCustom = card.getAttribute('custom') === 'true';
        selectedFiles.add(makeKey(bgfile, isCustom));
      }
      syncBatchUi();
    }

    function clearSelection() {
      selectedFiles.clear();
      syncBatchUi();
    }

    function openConfirmModal(title, message, confirmLabel = '确认删除') {
      const { doc, signal } = BGS.env;
      return new Promise((resolve) => {
        let overlay = doc.getElementById(CONFIRM_ID);
        if (overlay) overlay.remove();

        overlay = doc.createElement('div');
        overlay.id = CONFIRM_ID;
        overlay.innerHTML = `
          <div class="bgs-confirm-box" role="alertdialog" aria-modal="true">
            <div class="bgs-confirm-title">${BGS.env.escapeHtml(title)}</div>
            <div class="bgs-confirm-msg">${BGS.env.escapeHtml(message)}</div>
            <div class="bgs-confirm-actions">
              <button type="button" class="bgs-action-btn" data-bgs-cfm="cancel">取消</button>
              <button type="button" class="bgs-action-btn is-danger" data-bgs-cfm="ok">${BGS.env.escapeHtml(confirmLabel)}</button>
            </div>
          </div>
        `;
        doc.body.appendChild(overlay);

        const stopEv = (e) => e.stopPropagation();
        for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) {
          overlay.addEventListener(ev, stopEv, { signal });
        }

        const done = (val) => {
          overlay.remove();
          resolve(val);
        };

        overlay.addEventListener(
          'click',
          (e) => {
            if (e.target === overlay || e.target.closest('[data-bgs-cfm="cancel"]')) {
              done(false);
            } else if (e.target.closest('[data-bgs-cfm="ok"]')) {
              done(true);
            }
          },
          { signal }
        );

        const onKey = (e) => {
          if (e.key === 'Escape') {
            doc.removeEventListener('keydown', onKey);
            done(false);
          }
        };
        doc.addEventListener('keydown', onKey, { signal });

        void overlay.offsetWidth;
        overlay.classList.add('is-open');
      });
    }

    async function runBatchDelete() {
      if (deleting || selectedFiles.size === 0) return;
      const items = Array.from(selectedFiles).map(parseKey);
      const boundHits = items.filter((it) => BGS.tmBridge.getThemesForBg(it.bgfile).length > 0);

      let msg = `确定删除已选的 ${items.length} 张背景图？此操作不可撤销。`;
      if (boundHits.length > 0) {
        msg += ` 其中 ${boundHits.length} 张已绑定美化主题。`;
      }

      const confirmed = await openConfirmModal('批量删除背景', msg, `删除 ${items.length} 张`);
      if (!confirmed) return;

      deleting = true;
      syncBatchUi();

      const { host, doc, notify } = BGS.env;
      const headers = getRequestHeadersSafe();
      const globalItems = items.filter((it) => !it.isCustom);
      const customItems = items.filter((it) => it.isCustom);

      let okCount = 0;
      let failCount = 0;

      // 1. Delete global backgrounds with 4-concurrency pool
      const queue = [...globalItems];
      const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
        while (queue.length > 0) {
          const it = queue.shift();
          try {
            const res = await host.fetch('/api/backgrounds/delete', {
              method: 'POST',
              headers,
              body: JSON.stringify({ bg: it.bgfile }),
            });
            if (res.ok) {
              okCount++;
              removeDeletedCardDom(it.bgfile, false);
              BGS.perf.evictThumbCache?.(it.bgfile, false);
            } else {
              failCount++;
            }
          } catch {
            failCount++;
          }
        }
      });
      await Promise.all(workers);

      // 2. Delete chat-specific custom backgrounds from chat_metadata
      if (customItems.length > 0) {
        try {
          const ctx = host.SillyTavern?.getContext?.();
          const list = ctx?.chatMetadata?.chat_backgrounds;
          if (Array.isArray(list)) {
            for (const it of customItems) {
              const idx = list.indexOf(it.bgfile);
              if (idx !== -1) list.splice(idx, 1);
              removeDeletedCardDom(it.bgfile, true);
              BGS.perf.evictThumbCache?.(it.bgfile, true);
              okCount++;
            }
            if (typeof ctx.saveMetadata === 'function') {
              await ctx.saveMetadata();
            }
          } else {
            failCount += customItems.length;
          }
        } catch {
          failCount += customItems.length;
        }
      }

      deleting = false;
      exitBatchMode();

      // Refresh chat hint if empty
      const customBox = doc.getElementById('bg_custom_content');
      const chatHint = doc.getElementById('bg_chat_hint');
      if (customBox && chatHint) {
        chatHint.style.display = customBox.children.length === 0 ? '' : 'none';
      }

      if (failCount === 0) {
        notify('success', `已删除 ${okCount} 张背景`);
      } else {
        notify('warning', `已删除 ${okCount} 张，失败 ${failCount} 张`);
      }
    }

    function removeDeletedCardDom(bgfile, isCustom) {
      const { doc } = BGS.env;
      const container = doc.getElementById(isCustom ? 'bg_custom_content' : 'bg_menu_content');
      if (!container) return;
      const cards = container.querySelectorAll('.bg_example');
      for (let i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute('bgfile') === bgfile) {
          cards[i].remove();
          break;
        }
      }
    }

    function mountBatchBar() {
      const { doc, signal, onCleanup } = BGS.env;
      const tabs = doc.getElementById('bg_tabs');
      if (!tabs) return;

      let bar = doc.getElementById(BATCH_BAR_ID);
      if (!bar) {
        bar = doc.createElement('div');
        bar.id = BATCH_BAR_ID;
        bar.innerHTML = `
          <span class="bgs-batch-count" data-bgs-batch="count">已选 0 张</span>
          <div class="bgs-batch-btns">
            <button type="button" class="bgs-batch-btn" data-bgs-batch-act="all">全选</button>
            <button type="button" class="bgs-batch-btn" data-bgs-batch-act="none">清空</button>
            <button type="button" class="bgs-batch-btn is-danger" data-bgs-batch-act="delete" disabled>
              <i class="fa-solid fa-trash-can"></i> 删除 (0)
            </button>
            <button type="button" class="bgs-batch-btn" data-bgs-batch-act="exit">完成</button>
          </div>
        `;
        const list = tabs.querySelector('.bg_tabs_list');
        if (list && list.nextSibling) {
          tabs.insertBefore(bar, list.nextSibling);
        } else {
          tabs.appendChild(bar);
        }
      }

      bar.addEventListener(
        'click',
        (e) => {
          const btn = e.target.closest('[data-bgs-batch-act]');
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          const act = btn.getAttribute('data-bgs-batch-act');
          if (act === 'all') selectAllVisible();
          else if (act === 'none') clearSelection();
          else if (act === 'delete') runBatchDelete();
          else if (act === 'exit') exitBatchMode();
        },
        { signal }
      );

      // Intercept card clicks in capture phase when batchActive === true (prevents ST & bgBinding from switching bg)
      const drawer = doc.getElementById('Backgrounds');
      if (drawer) {
        drawer.addEventListener(
          'click',
          (e) => {
            if (!batchActive) return;
            const card = e.target.closest('.bg_example');
            if (!card) return;
            if (e.target.closest('.bgs-preview-btn')) return;
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            const bgfile = card.getAttribute('bgfile');
            if (!bgfile) return;
            const isCustom = card.getAttribute('custom') === 'true';
            const key = makeKey(bgfile, isCustom);
            if (selectedFiles.has(key)) selectedFiles.delete(key);
            else selectedFiles.add(key);
            syncBatchUi();
          },
          { capture: true, signal }
        );
      }

      onCleanup(() => {
        const el = doc.getElementById(BATCH_BAR_ID);
        if (el) el.remove();
        const cfm = doc.getElementById(CONFIRM_ID);
        if (cfm) cfm.remove();
        const d = doc.getElementById('Backgrounds');
        if (d) {
          d.classList.remove('bgs-batch-mode');
          d.querySelectorAll('.bgs-batch-selected').forEach((n) => n.classList.remove('bgs-batch-selected'));
        }
      });
    }

    function init() {
      mountBatchBar();
    }

    BGS.batchDelete = {
      init,
      toggle: toggleBatchMode,
      enter: enterBatchMode,
      exit: exitBatchMode,
      isActive: () => batchActive,
      syncUi: syncBatchUi,
    };
  }

  // === MODULE: ui/perf-styles.js ===
  {
    // Pure Performance CSS (works independently even when Appearance uiEnabled === false)
    const PERF_STYLE_ID = 'st-bgs-perf-style';

    const PERF_CSS = `
    /* === ST BGStudio: Pure Performance & Crisp Preview Layer === */
    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_tabs .bg_tab_panel {
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      will-change: scroll-position;
    }

    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_menu_content,
    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_custom_content,
    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] #bg_folder_grid {
      contain: layout style;
    }

    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_example,
    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_folder_tile {
      contain: layout style paint;
      content-visibility: auto;
      contain-intrinsic-size: auto 150px;
      box-shadow: none;
      transform: translateZ(0);
    }

    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_example .jg-menu,
    #Backgrounds[data-bgs-perf="on"][data-bgs-smooth="on"] .bg_folder_tile .bg_folder_tile_menu {
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      background-color: rgba(16, 16, 20, 0.82);
      transition: opacity 0.12s ease-out, transform 0.12s ease-out;
    }

    #Backgrounds[data-bgs-perf="on"] .thumbnail-clipper,
    #Backgrounds[data-bgs-perf="on"] .bg_folder_tile_cover {
      image-rendering: auto;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }

    /* Crisp readable title in native mode when enabled */
    #Backgrounds[data-bgs-perf="on"][data-bgs-crisp-title="on"]:not([data-bgs-ui="on"]) .bg_example .BGSampleTitle {
      font-size: 12px;
      font-weight: 500;
      line-height: 1.35;
      padding: 14px 8px 5px;
      background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.78) 100%);
      color: #f5f5f5;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.75);
      opacity: 0.92;
      letter-spacing: 0.01em;
    }

    /* Filter & Fast-Search hidden */
    #Backgrounds .bg_example.bgs-filter-hidden,
    #Backgrounds .bg_example.bgs-search-hidden,
    #Backgrounds .bg_folder_tile.bgs-search-hidden {
      display: none !important;
    }

    /* Batch Delete Mode (works both with Appearance ON and OFF) */
    #bgs-batch-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 12px;
      background: rgb(from var(--SmartThemeChatTintColor, #1a1a20) r g b / 0.96);
      border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    #bgs-batch-bar.is-visible {
      display: flex;
    }

    .bgs-batch-count {
      font-size: 12.5px;
      font-weight: 700;
    }

    .bgs-batch-btns {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .bgs-batch-btn {
      padding: 4px 10px;
      border-radius: 7px;
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.18));
      background: rgba(128, 128, 128, 0.16);
      color: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }

    .bgs-batch-btn:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }

    .bgs-batch-btn.is-danger {
      background: #dc2626;
      border-color: transparent;
      color: #ffffff;
    }

    #Backgrounds.bgs-batch-mode .bg_example .jg-menu {
      display: none !important;
    }

    #Backgrounds.bgs-batch-mode .bg_example {
      cursor: pointer;
    }

    #Backgrounds.bgs-batch-mode .bg_example.bgs-batch-selected {
      outline: 2.5px solid #ef4444 !important;
      outline-offset: -1px;
    }

    #Backgrounds.bgs-batch-mode .bg_example.bgs-batch-selected::after {
      content: "\\f00c";
      font-family: "Font Awesome 6 Free";
      font-weight: 900;
      position: absolute;
      top: 6px;
      right: 6px;
      z-index: 6;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #ef4444;
      color: #ffffff;
      font-size: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
    }

    /* Bound theme badge (美化管理 window.themeManager integration) */
    #Backgrounds .bgs-bound-badge {
      position: absolute;
      top: 5px;
      left: 5px;
      z-index: 4;
      max-width: calc(100% - 42px);
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 600;
      line-height: 1.35;
      color: #ffffff;
      background: rgba(18, 18, 24, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.22);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      pointer-events: none;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    }

    #Backgrounds .bg_example.selected-background .bgs-bound-badge {
      left: 26px;
      max-width: calc(100% - 64px);
    }

    /* Quick HD Lightbox action (lives inside ST's own card menu row) */
    #Backgrounds .bgs-preview-btn {
      cursor: pointer;
      color: #ffffff;
      width: 24px;
      height: 24px;
      font-size: 1.05em;
      border-radius: 5px;
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0.85;
      transition: background-color 0.12s ease, opacity 0.12s ease;
    }

    #Backgrounds .bgs-preview-btn:hover {
      background-color: rgba(255, 255, 255, 0.2);
      opacity: 1;
    }

    @media (max-width: 720px), (hover: none) {
      #Backgrounds .bgs-preview-btn {
        opacity: 1;
      }
    }

    /* Compact icon-only studio buttons (visible whether appearance is ON or OFF) */
    #bgs-native-entry-btn,
    #bgs-native-batch-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    #bgs-native-batch-btn.is-active,
    #bgs-native-entry-btn.is-active {
      color: var(--golden, #eab308);
    }
    `;

    function injectPerfStyles() {
      const { doc, onCleanup } = BGS.env;
      let el = doc.getElementById(PERF_STYLE_ID);
      if (!el) {
        el = doc.createElement('style');
        el.id = PERF_STYLE_ID;
        doc.head.appendChild(el);
      }
      el.textContent = PERF_CSS;
      onCleanup(() => {
        const node = doc.getElementById(PERF_STYLE_ID);
        if (node) node.remove();
      });
    }

    BGS.perfStyles = {
      inject: injectPerfStyles,
    };
  }

  // === MODULE: ui/base-styles.js ===
  {
    // Base appearance layer: shell / header / tabs / grid / card / title + settings & lightbox UI.
    // Everything is scoped to #Backgrounds[data-bgs-ui="on"] so the native look returns 100% when Appearance is OFF.
    const BASE_STYLE_ID = 'st-bgs-base-style';

    const BASE_CSS = `
    /* === Font Awesome 6 Free regular safeguard === */
    #Backgrounds i.fa-regular,
    #st-bgs-settings-overlay i.fa-regular,
    #st-bgs-lightbox-overlay i.fa-regular {
      font-family: "Font Awesome 6 Free" !important;
      font-weight: 400 !important;
    }

    /* ============================================================
       Shell
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] {
      --bgs-radius-card: 8px;
      --bgs-radius-ctrl: 6px;
      --bgs-gap: 6px;
      --bgs-ink: var(--SmartThemeBodyColor);
      --bgs-muted: var(--SmartThemeEmColor, var(--SmartThemeBodyColor));
      --bgs-accent: var(--SmartThemeQuoteColor);
      --bgs-solid-ink: #ffffff;
      --bgs-line: var(--SmartThemeBorderColor);
      --bgs-line-strong: var(--SmartThemeBorderColor);
      --bgs-surface: var(--SmartThemeBlurTintColor);
      --bgs-header: var(--SmartThemeBlurTintColor);
      --bgs-card: transparent;
      --bgs-recessed: rgba(128, 128, 128, 0.14);
      --bgs-pill: rgba(128, 128, 128, 0.14);
      --bgs-pill-hover: rgba(128, 128, 128, 0.26);
      --bgs-title-h: 0px;
      color: var(--bgs-ink);
      background-color: var(--bgs-surface) !important;
    }

    /* ============================================================
       Header: keep the native single-action-row but never let it overflow
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] #bg-header-fixed {
      background-color: var(--bgs-header);
      border-bottom: 1px solid var(--bgs-line);
      padding: 6px 8px 7px;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-1,
    #Backgrounds[data-bgs-ui="on"] .bg-header-row-2 {
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      row-gap: 6px;
      width: 100%;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-2 {
      flex-wrap: nowrap;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-1 h3 {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: -0.01em;
      margin: 0;
      white-space: nowrap;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-1 .menu_button {
      margin: 0;
      min-height: 28px;
      border-radius: var(--bgs-radius-ctrl);
    }

    #Backgrounds[data-bgs-ui="on"] #bg-filter,
    #Backgrounds[data-bgs-ui="on"] #bg-sort,
    #Backgrounds[data-bgs-ui="on"] #background_fitting {
      background-color: var(--bgs-recessed);
      color: var(--bgs-ink);
      border: 1px solid var(--bgs-line);
      border-radius: var(--bgs-radius-ctrl);
      height: 28px;
      min-height: 28px;
      padding: 2px 8px;
      font-size: 12.5px;
      box-sizing: border-box;
      margin: 0;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-filter {
      flex: 1 1 0;
      width: auto;
      min-width: 80px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-sort {
      flex: 0 0 auto;
      width: auto;
      max-width: 6.5em;
    }

    /* Our two icon buttons live at the end of row 1 and must look native */
    #Backgrounds[data-bgs-ui="on"] #bgs-native-batch-btn,
    #Backgrounds[data-bgs-ui="on"] #bgs-native-entry-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      min-width: 30px;
      height: 28px;
      padding: 0;
      margin: 0;
      flex-shrink: 0;
      font-size: 12.5px;
      line-height: 1;
    }

    /* ============================================================
       Tabs
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] #bg_tabs {
      background: transparent;
      padding: 0;
      gap: 0;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list {
      margin: 0;
      padding: 7px 8px;
      border-bottom: 1px solid var(--bgs-line);
      align-items: center;
      gap: 6px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button {
      min-width: 76px;
      border-radius: 999px;
      background: var(--bgs-pill);
      border: 1px solid var(--bgs-line);
      opacity: 1;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button:hover {
      background: var(--bgs-pill-hover);
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button a {
      color: var(--bgs-muted);
      font-size: 12.5px;
      font-weight: 600;
      padding: 4px 12px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
      border-color: transparent;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: var(--bgs-solid-ink);
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls {
      right: 8px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls .menu_button {
      margin: 0;
      height: 26px;
      min-height: 26px;
      border-radius: var(--bgs-radius-ctrl);
      background: var(--bgs-pill);
      border: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
      padding: 8px;
    }

    /* ============================================================
       Grid
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"] #bg_custom_content {
      gap: var(--bgs-gap);
    }

    #Backgrounds[data-bgs-ui="on"] .bg_folder_grid.bg_list {
      gap: var(--bgs-gap);
      margin-bottom: 10px;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_folder_breadcrumb {
      padding: 2px 0 6px;
    }

    /* ============================================================
       Card
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] .bg_example,
    #Backgrounds[data-bgs-ui="on"] .bg_folder_tile {
      border-radius: var(--bgs-radius-card);
      outline: 1px solid var(--bgs-line);
      outline-offset: -1px;
      background-color: var(--bgs-card);
      box-shadow: none;
      transition: outline-color 0.14s ease, transform 0.14s ease;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example:hover {
      outline-color: var(--bgs-line-strong);
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
      outline-offset: -1px;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example.locked-background {
      outline: 2px solid #eab308;
      outline-offset: -1px;
    }

    /* Native check mark on the selected card -> small badge instead of a bare glyph */
    #Backgrounds[data-bgs-ui="on"] .bg_example.selected-background::before {
      content: "\\f00c";
      font-family: "Font Awesome 6 Free";
      font-weight: 900;
      position: absolute;
      left: 5px;
      top: 5px;
      z-index: 5;
      width: 17px;
      height: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 9px;
      border-radius: 50%;
      color: var(--bgs-solid-ink);
      background: var(--bgs-accent);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
      pointer-events: none;
    }

    /* Folder tile */
    #Backgrounds[data-bgs-ui="on"] .bg_folder_tile_overlay {
      border-radius: 0 0 var(--bgs-radius-card) var(--bgs-radius-card);
      font-size: 11.5px;
    }

    /* ============================================================
       Card ratio presets
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="16/9"] .bg_example { aspect-ratio: 16 / 9 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="4/3"] .bg_example { aspect-ratio: 4 / 3 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="1/1"] .bg_example { aspect-ratio: 1 / 1 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="3/4"] .bg_example { aspect-ratio: 3 / 4 !important; }

    /* ============================================================
       Title (overlay mode: the ST default structure, title lives inside .thumbnail-clipper)
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"] .bg_example .BGSampleTitle {
      font-size: 11.5px;
      font-weight: 500;
      line-height: 1.3;
      letter-spacing: 0.01em;
      padding: 14px 8px 5px;
      background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.72) 60%);
      color: #f7f7f7;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
      text-align: left;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      border-radius: 0 0 var(--bgs-radius-card) var(--bgs-radius-card);
      transition: opacity 0.14s ease;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-titles="always"] .bg_example .BGSampleTitle {
      opacity: 0.96;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example .BGSampleTitle {
      opacity: 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example:hover .BGSampleTitle,
    #Backgrounds[data-bgs-ui="on"][data-bgs-titles="hover"] .bg_example:focus-within .BGSampleTitle {
      opacity: 1;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-titles="clean"] .bg_example .BGSampleTitle {
      opacity: 0 !important;
      pointer-events: none;
    }

    /* ============================================================
       Caption layout  (data-bgs-layout="caption")
       The engine moves .BGSampleTitle out of .thumbnail-clipper so the title
       becomes a real caption block under the image instead of an overlay.
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example {
      --bgs-title-h: 34px;
      aspect-ratio: auto !important;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      background-color: var(--bgs-card-solid, var(--bgs-card));
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example .thumbnail-clipper {
      position: relative;
      inset: auto;
      top: auto;
      left: auto;
      right: auto;
      bottom: auto;
      width: 100%;
      flex: 1 1 auto;
      min-height: 0;
      aspect-ratio: var(--bgs-thumb-ratio, 4 / 3);
      border-radius: var(--bgs-radius-card) var(--bgs-radius-card) 0 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example .BGSampleTitle {
      position: static;
      opacity: 1 !important;
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      min-height: var(--bgs-title-h);
      padding: 6px 9px 7px;
      background: none;
      color: var(--bgs-ink);
      text-shadow: none;
      text-align: left;
      font-size: 11.5px;
      font-weight: 600;
      line-height: 1.35;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      border-radius: 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"][data-bgs-titles="clean"] .bg_example .BGSampleTitle {
      display: none;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-layout="caption"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
    }

    /* The floating preview button is merged into the native .jg-menu row instead of
       floating over the artwork, so no extra chrome is needed here. */
    #Backgrounds[data-bgs-ui="on"] .bgs-preview-btn {
      width: 24px;
      height: 24px;
      padding: 5px;
      font-size: 1.05em;
      border-radius: 5px;
      color: #fff;
      cursor: pointer;
      opacity: 0.9;
    }

    #Backgrounds[data-bgs-ui="on"] .bgs-preview-btn:hover {
      background-color: rgba(255, 255, 255, 0.2);
    }

    /* ============================================================
       Optional hidden scrollbar
       ============================================================ */
    #Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel,
    #st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body {
      scrollbar-width: none !important;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel::-webkit-scrollbar,
    #st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body::-webkit-scrollbar {
      display: none !important;
    }

    /* ============================================================
       Settings slide-over
       ============================================================ */
    #st-bgs-settings-overlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100dvh !important;
      z-index: 99980 !important;
      display: flex;
      justify-content: flex-end;
      background: rgba(0, 0, 0, 0.45);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s ease;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    }

    #st-bgs-settings-overlay.is-open {
      opacity: 1;
      pointer-events: auto;
    }

    .bgs-drawer-panel {
      width: min(400px, 92vw);
      height: 100dvh !important;
      background: rgb(from var(--SmartThemeChatTintColor, #17171c) r g b / 0.99);
      color: var(--SmartThemeBodyColor, #f1f1f1);
      border-left: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
      box-shadow: -12px 0 36px rgba(0, 0, 0, 0.4);
      display: flex;
      flex-direction: column;
      transform: translate3d(100%, 0, 0);
      transition: transform 0.2s cubic-bezier(0.2, 0.85, 0.25, 1);
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      box-sizing: border-box;
    }

    #st-bgs-settings-overlay.is-open .bgs-drawer-panel {
      transform: translate3d(0, 0, 0);
    }

    .bgs-drawer-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.12));
      flex-shrink: 0;
    }

    .bgs-drawer-head h4 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    /* Square icon button used by the settings header */
    .bgs-icon-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      margin: 0;
      border-radius: 8px;
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
      background: rgba(128, 128, 128, 0.14);
      color: inherit;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }

    .bgs-icon-btn:hover {
      background: rgba(128, 128, 128, 0.26);
    }

    .bgs-drawer-body {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 14px 16px 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .bgs-section {
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.12));
      border-radius: 12px;
      padding: 12px;
      background: rgba(128, 128, 128, 0.07);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .bgs-section-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      opacity: 0.78;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .bgs-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
    }

    .bgs-row-label {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .bgs-row-sub {
      font-size: 11px;
      opacity: 0.65;
      line-height: 1.35;
    }

    .bgs-switch {
      position: relative;
      display: inline-flex;
      align-items: center;
      width: 42px;
      height: 24px;
      padding: 0;
      margin: 0;
      border: none;
      border-radius: 999px;
      background: rgba(128, 128, 128, 0.36);
      flex-shrink: 0;
      cursor: pointer;
      transition: background-color 0.16s ease;
      -webkit-tap-highlight-color: transparent;
    }

    .bgs-switch::after {
      content: "";
      position: absolute;
      top: 3px;
      left: 3px;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
      transition: transform 0.16s cubic-bezier(0.2, 0.85, 0.3, 1);
      pointer-events: none;
    }

    .bgs-switch.is-on {
      background: #3b82f6;
    }

    .bgs-switch.is-on::after {
      transform: translate3d(18px, 0, 0);
    }

    /* Confirm dialog */
    #st-bgs-confirm-overlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100dvh !important;
      z-index: 99995 !important;
      background: rgba(0, 0, 0, 0.56);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      box-sizing: border-box;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.14s ease;
    }

    #st-bgs-confirm-overlay.is-open {
      opacity: 1;
      pointer-events: auto;
    }

    .bgs-confirm-box {
      width: min(360px, 92vw);
      padding: 18px;
      border-radius: 14px;
      background: rgb(from var(--SmartThemeChatTintColor, #1a1a20) r g b / 0.99);
      color: var(--SmartThemeBodyColor, #f1f1f1);
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.5);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .bgs-confirm-title {
      font-size: 15px;
      font-weight: 700;
    }

    .bgs-confirm-msg {
      font-size: 13px;
      line-height: 1.5;
      opacity: 0.85;
    }

    .bgs-confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 6px;
    }

    .bgs-action-btn.is-danger {
      background: #dc2626;
      border-color: transparent;
      color: #ffffff;
    }

    .bgs-action-btn.is-danger:hover {
      background: #b91c1c;
    }

    /* Segmented pills */
    .bgs-seg {
      display: inline-flex;
      gap: 4px;
      padding: 3px;
      border-radius: 9px;
      background: rgba(128, 128, 128, 0.14);
      flex-wrap: wrap;
    }

    .bgs-seg-btn {
      border: none;
      background: transparent;
      color: inherit;
      font-size: 11.5px;
      font-weight: 600;
      padding: 5px 9px;
      border-radius: 6px;
      cursor: pointer;
      opacity: 0.78;
      transition: background-color 0.14s ease, opacity 0.14s ease;
    }

    .bgs-seg-btn:hover {
      opacity: 1;
    }

    .bgs-seg-btn.is-active {
      background: var(--SmartThemeQuoteColor, #4f8ef7);
      color: #ffffff;
      opacity: 1;
    }

    /* Theme picker */
    .bgs-theme-group-label {
      font-size: 11px;
      font-weight: 700;
      opacity: 0.65;
      margin-top: 2px;
    }

    .bgs-theme-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }

    .bgs-theme-card {
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 9px 10px;
      border-radius: 10px;
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.14));
      background: rgba(128, 128, 128, 0.08);
      color: inherit;
      text-align: left;
      cursor: pointer;
      transition: border-color 0.14s ease, background-color 0.14s ease;
    }

    .bgs-theme-card:hover {
      background: rgba(128, 128, 128, 0.15);
    }

    .bgs-theme-card.is-active {
      border-color: var(--SmartThemeQuoteColor, #4f8ef7);
      box-shadow: inset 0 0 0 1px var(--SmartThemeQuoteColor, #4f8ef7);
    }

    .bgs-theme-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .bgs-theme-name {
      font-size: 12.5px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bgs-swatches {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      flex-shrink: 0;
    }

    .bgs-swatch-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      border: 1px solid rgba(128, 128, 128, 0.35);
    }

    .bgs-theme-desc {
      font-size: 10.5px;
      opacity: 0.68;
      line-height: 1.3;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .bgs-theme-kind {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(128, 128, 128, 0.2);
      opacity: 0.8;
      align-self: flex-start;
    }

    .bgs-action-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 12px;
      border-radius: 8px;
      border: 1px solid var(--SmartThemeBorderColor, rgba(255, 255, 255, 0.16));
      background: rgba(128, 128, 128, 0.14);
      color: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 0.14s ease;
    }

    .bgs-action-btn:hover {
      background: rgba(128, 128, 128, 0.24);
    }

    .bgs-status-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      background: rgba(128, 128, 128, 0.16);
    }

    .bgs-status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #9ca3af;
    }

    .bgs-status-dot.is-ok {
      background: #22c55e;
    }

    .bgs-section.is-muted-section {
      opacity: 0.52;
    }

    /* ============================================================
       HD Lightbox
       ============================================================ */
    #st-bgs-lightbox-overlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100dvh !important;
      z-index: 99990 !important;
      background: rgba(8, 8, 12, 0.88);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: max(16px, env(safe-area-inset-top, 16px)) 16px max(16px, env(safe-area-inset-bottom, 16px));
      box-sizing: border-box;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.16s ease;
    }

    #st-bgs-lightbox-overlay.is-open {
      opacity: 1;
      pointer-events: auto;
    }

    .bgs-lb-frame {
      max-width: min(92vw, 1100px);
      max-height: 76dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
    }

    .bgs-lb-img {
      max-width: 100%;
      max-height: 76dvh;
      object-fit: contain;
      border-radius: 10px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.65);
      background: #111;
    }

    .bgs-lb-bar {
      margin-top: 14px;
      width: min(92vw, 720px);
      padding: 10px 14px;
      border-radius: 12px;
      background: rgba(24, 24, 30, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #f4f4f5;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }

    .bgs-lb-meta {
      display: flex;
      flex-direction: column;
      gap: 3px;
      min-width: 0;
      flex: 1 1 200px;
    }

    .bgs-lb-name {
      font-size: 13.5px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bgs-lb-sub {
      font-size: 11.5px;
      color: rgba(244, 244, 245, 0.68);
    }

    .bgs-lb-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .bgs-lb-btn {
      padding: 6px 12px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.1);
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .bgs-lb-btn.is-primary {
      background: var(--SmartThemeQuoteColor, #4f8ef7);
      border-color: transparent;
    }

    @media (max-width: 720px) {
      #Backgrounds[data-bgs-ui="on"] #bg-header-fixed {
        padding: 5px 6px 6px;
      }
      #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
        padding: 6px;
      }
      .bgs-theme-grid {
        grid-template-columns: 1fr;
      }
    }
    `;

    function injectBaseStyles() {
      const { doc, onCleanup } = BGS.env;
      let el = doc.getElementById(BASE_STYLE_ID);
      if (!el) {
        el = doc.createElement('style');
        el.id = BASE_STYLE_ID;
        doc.head.appendChild(el);
      }
      el.textContent = BASE_CSS;
      onCleanup(() => {
        const node = doc.getElementById(BASE_STYLE_ID);
        if (node) node.remove();
      });
    }

    BGS.baseStyles = {
      inject: injectBaseStyles,
    };
  }

  // === MODULE: ui/theme-engine.js ===
  {
    // Extensible Theme Engine: Auto/Light/Dark SmartTheme detection, structural layouts & instant appearance toggle.
    const THEME_STYLE_ID = 'st-bgs-theme-style';
    const registry = new Map();

    function register(theme) {
      if (!theme || !theme.id) return;
      registry.set(theme.id, theme);
    }

    function list() {
      return Array.from(registry.values());
    }

    function get(id) {
      return registry.get(id) || registry.get('native-polish') || null;
    }

    function parseColorLum(color) {
      if (!color || typeof color !== 'string') return null;
      const s = color.trim();
      const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
      if (hex) {
        let h = hex[1];
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        const r = parseInt(h.slice(0, 2), 16);
        const g = parseInt(h.slice(2, 4), 16);
        const b = parseInt(h.slice(4, 6), 16);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      }
      const rgb = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (rgb) {
        return (0.299 * Number(rgb[1]) + 0.587 * Number(rgb[2]) + 0.114 * Number(rgb[3])) / 255;
      }
      return null;
    }

    function detectHostDark() {
      const { host, doc } = BGS.env;
      try {
        const temp = doc.createElement('div');
        temp.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;color:var(--SmartThemeBodyColor,#ffffff);';
        doc.body.appendChild(temp);
        const rgb = host.getComputedStyle(temp).color;
        temp.remove();
        const lum = parseColorLum(rgb);
        if (lum !== null) return lum > 0.55;
      } catch {}
      try {
        return Boolean(host.matchMedia && host.matchMedia('(prefers-color-scheme: dark)').matches);
      } catch {
        return true;
      }
    }

    function resolveMode(colorMode) {
      if (colorMode === 'light' || colorMode === 'dark') return colorMode;
      return detectHostDark() ? 'dark' : 'light';
    }

    /* ------------------------------------------------------------------
     * Structural layout: ST always nests .BGSampleTitle inside
     * .thumbnail-clipper. Themes that want a real caption block below the
     * artwork need the node moved out; overlay themes need it back in.
     * ------------------------------------------------------------------ */
    function layoutCard(card, theme) {
      if (!card || !card.classList || !card.classList.contains('bg_example')) return;
      const title = card.querySelector('.BGSampleTitle');
      const clipper = card.querySelector('.thumbnail-clipper');
      if (!title || !clipper) return;

      const caption = (theme || get(BGS.store.get('themeId')))?.layout === 'caption';
      const inClipper = title.parentElement === clipper;

      if (caption && inClipper) {
        card.appendChild(title);
      } else if (!caption && !inClipper) {
        clipper.appendChild(title);
      }
    }

    function layoutAll(theme) {
      const { doc } = BGS.env;
      const containers = [doc.getElementById('bg_menu_content'), doc.getElementById('bg_custom_content')].filter(Boolean);
      for (const container of containers) {
        const cards = container.querySelectorAll('.bg_example');
        for (let i = 0; i < cards.length; i++) layoutCard(cards[i], theme);
      }
    }

    function clearAppearance() {
      const { doc } = BGS.env;
      const drawer = doc.getElementById('Backgrounds');
      if (drawer) {
        for (const attr of [
          'data-bgs-ui',
          'data-bgs-theme',
          'data-bgs-mode',
          'data-bgs-titles',
          'data-bgs-ratio',
          'data-bgs-layout',
          'data-bgs-scrollbar',
        ]) {
          drawer.removeAttribute(attr);
        }
      }
      const styleEl = doc.getElementById(THEME_STYLE_ID);
      if (styleEl) styleEl.textContent = '';
    }

    function applyTheme() {
      const { doc } = BGS.env;
      const drawer = doc.getElementById('Backgrounds');
      if (!drawer) return;

      const prefs = BGS.store.get();

      // Appearance OFF -> strip every attribute & theme CSS so ST's native UI is 100% restored
      if (!prefs.uiEnabled) {
        clearAppearance();
        layoutAll({ layout: 'overlay' });
        return;
      }

      const theme = get(prefs.themeId);
      const mode = resolveMode(prefs.colorMode);
      const layout = theme?.layout === 'caption' ? 'caption' : 'overlay';

      drawer.setAttribute('data-bgs-ui', 'on');
      drawer.setAttribute('data-bgs-theme', theme ? theme.id : 'native-polish');
      drawer.setAttribute('data-bgs-mode', mode);
      drawer.setAttribute('data-bgs-titles', prefs.showTitles || 'always');
      drawer.setAttribute('data-bgs-ratio', prefs.cardRatio || 'auto');
      drawer.setAttribute('data-bgs-layout', layout);
      drawer.setAttribute('data-bgs-scrollbar', prefs.hideScrollbar ? 'hidden' : 'visible');

      let styleEl = doc.getElementById(THEME_STYLE_ID);
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = THEME_STYLE_ID;
        doc.head.appendChild(styleEl);
      }
      const nextCss = theme?.css || '';
      if (styleEl.textContent !== nextCss) styleEl.textContent = nextCss;

      layoutAll(theme);
    }

    function init() {
      applyTheme();
      BGS.store.subscribe(() => applyTheme());
      BGS.tmBridge.subscribe((reason) => {
        if (reason === 'tm-changed' || reason === 'tm-ready') applyTheme();
      });
      BGS.env.onCleanup(() => {
        const { doc } = BGS.env;
        const styleEl = doc.getElementById(THEME_STYLE_ID);
        if (styleEl) styleEl.remove();
        clearAppearance();
      });
    }

    BGS.themeEngine = {
      register,
      list,
      get,
      resolveMode,
      applyTheme,
      layoutCard,
      layoutAll,
      init,
    };
  }

  // === MODULE: themes/native-polish.js ===
  {
    // Tier A: 原生微调 — Maximum respect for SillyTavern's native SmartTheme. Almost nothing changes.
    BGS.themeEngine.register({
      id: 'native-polish',
      name: '原生微调',
      tier: 'native',
      layout: 'overlay',
      kind: '原生',
      description: '完全继承酒馆原生配色与布局，只把标题、悬停和选中做得更清晰一点',
      swatch: ['#64748b', '#cbd5e1'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] {
      --bgs-radius-card: 8px;
      --bgs-radius-ctrl: 6px;
      --bgs-gap: 5px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example:hover {
      transform: translateY(-1px);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example .BGSampleTitle {
      font-weight: 600;
      padding-bottom: 4px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bg_tabs .bg_tabs_list .bg_tab_button {
      background: var(--SmartThemeBlurTintColor);
    }
    `,
    });
  }

  // === MODULE: themes/veil-atelier.js ===
  {
    // Tier B: Veil Atelier — editorial gallery. Serif + mono, hairline architectural frames,
    // letterboxed artwork with an inner keyline. Structure: overlay, small square-ish cards.
    BGS.themeEngine.register({
      id: 'veil-atelier',
      name: '画报美术馆',
      tier: 'makeover',
      layout: 'overlay',
      kind: '画册',
      description: '衬线标题 + 等宽小标 + 极细双框，像一本展厅画册',
      swatch: ['#141416', '#e8e6e1'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] {
      --bgs-radius-card: 3px;
      --bgs-radius-ctrl: 3px;
      --bgs-gap: 11px;
      font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="dark"] {
      --bgs-surface: #121214;
      --bgs-header: #17171a;
      --bgs-ink: #f0efec;
      --bgs-muted: rgba(240, 239, 236, 0.55);
      --bgs-accent: #e8e6e1;
      --bgs-solid-ink: #121214;
      --bgs-card: #191919;
      --bgs-card-solid: #1a1a1d;
      --bgs-recessed: rgba(255, 255, 255, 0.045);
      --bgs-pill: transparent;
      --bgs-pill-hover: rgba(255, 255, 255, 0.07);
      --bgs-line: rgba(255, 255, 255, 0.13);
      --bgs-line-strong: rgba(255, 255, 255, 0.3);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="light"] {
      --bgs-surface: #f4f2ee;
      --bgs-header: #faf8f4;
      --bgs-ink: #1a1917;
      --bgs-muted: rgba(26, 25, 23, 0.55);
      --bgs-accent: #1a1917;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #eae7e1;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: rgba(26, 25, 23, 0.05);
      --bgs-pill: transparent;
      --bgs-pill-hover: rgba(26, 25, 23, 0.06);
      --bgs-line: rgba(26, 25, 23, 0.16);
      --bgs-line-strong: rgba(26, 25, 23, 0.4);
    }

    /* Tab strip reads like gallery signage */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 2px;
      background: transparent;
      border: none;
      border-bottom: 1px solid transparent;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button a {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: transparent;
      border-bottom: 1px solid var(--bgs-ink);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: var(--bgs-ink);
    }

    /* Double frame: outer hairline + inner keyline */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example {
      padding: 0;
      outline: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example::after {
      content: "";
      position: absolute;
      inset: 5px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 1px;
      pointer-events: none;
      z-index: 2;
      mix-blend-mode: difference;
      opacity: 0.55;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example .BGSampleTitle {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9.5px;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 16px 8px 6px;
      background: linear-gradient(180deg, transparent 0%, rgba(10, 10, 12, 0.8) 100%);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-bound-badge {
      border-radius: 1px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 9px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    /* Folder tiles stay flat and quiet */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_folder_tile {
      border-radius: 2px;
      background: var(--bgs-card);
    }
    `,
    });
  }

  // === MODULE: themes/ins-lux.js ===
  {
    // Tier B: INS 画廊 — high-fashion photo feed. Structure: real caption block under the
    // artwork (not an overlay), generous 4:5 crops, almost no chrome.
    BGS.themeEngine.register({
      id: 'ins-lux',
      name: 'INS 画廊',
      tier: 'makeover',
      layout: 'caption',
      kind: '图文卡',
      description: '图片在上、标题在下，像刷一条纯白极简摄影主页',
      swatch: ['#0f0f10', '#f7f7f7'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] {
      --bgs-radius-card: 14px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 12px;
      --bgs-thumb-ratio: 4 / 5;
      --bgs-title-h: 30px;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="light"] {
      --bgs-surface: #fafafa;
      --bgs-header: #ffffff;
      --bgs-ink: #101010;
      --bgs-muted: #8a8a8a;
      --bgs-accent: #101010;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #f1f1f1;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #f2f2f2;
      --bgs-pill: #f2f2f2;
      --bgs-pill-hover: #e6e6e6;
      --bgs-line: #ececec;
      --bgs-line-strong: #d0d0d0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="dark"] {
      --bgs-surface: #0b0b0d;
      --bgs-header: #0f0f12;
      --bgs-ink: #f6f6f6;
      --bgs-muted: #8b8b93;
      --bgs-accent: #ffffff;
      --bgs-solid-ink: #0b0b0d;
      --bgs-card: #15151a;
      --bgs-card-solid: #15151a;
      --bgs-recessed: #1b1b21;
      --bgs-pill: #1b1b21;
      --bgs-pill-hover: #26262e;
      --bgs-line: rgba(255, 255, 255, 0.07);
      --bgs-line-strong: rgba(255, 255, 255, 0.22);
    }

    /* Wide, airy grid — the feed is the page */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(148px, 1fr)) !important;
      gap: 12px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example {
      outline: none;
      border: none;
      box-shadow: none;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .thumbnail-clipper {
      transition: transform 0.25s ease;
      border-radius: 14px 14px 0 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example:hover .thumbnail-clipper {
      transform: scale(1.015);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .BGSampleTitle {
      text-align: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.03em;
      color: var(--bgs-ink);
      padding: 7px 8px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
      outline-offset: 1px;
      border-radius: 15px;
    }

    /* Tabs become quiet capsule filters */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border: none;
      background: transparent;
      opacity: 0.5;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      opacity: 1;
      background: var(--bgs-pill);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: var(--bgs-ink);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_folder_tile {
      border-radius: 14px;
      outline: none;
    }
    `,
    });
  }

  // === MODULE: themes/xiaohongshu.js ===
  {
    // Tier B: 小红书 — visual note feed. Structure: caption card with a red keyword dot,
    // 3:4 poster crops and a soft rounded grid. Red is used as ink, not as a flood.
    BGS.themeEngine.register({
      id: 'xiaohongshu',
      name: '小红书',
      tier: 'makeover',
      layout: 'caption',
      kind: '笔记流',
      description: '3:4 竖版封面 + 标题下的红色圆点，标准小红书笔记流',
      swatch: ['#ff2442', '#ffffff'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] {
      --bgs-radius-card: 12px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 10px;
      --bgs-thumb-ratio: 3 / 4;
      --bgs-title-h: 32px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="light"] {
      --bgs-surface: #f5f5f5;
      --bgs-header: #ffffff;
      --bgs-ink: #2b2b2b;
      --bgs-muted: #7a7a7a;
      --bgs-accent: #ff2442;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #eeeeee;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #f2f2f2;
      --bgs-pill: #ffffff;
      --bgs-pill-hover: #f0f0f0;
      --bgs-line: #ececec;
      --bgs-line-strong: #d8d8d8;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="dark"] {
      --bgs-surface: #101010;
      --bgs-header: #171717;
      --bgs-ink: #ededed;
      --bgs-muted: #9b9b9b;
      --bgs-accent: #ff3b5c;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #1c1c1c;
      --bgs-card-solid: #1c1c1c;
      --bgs-recessed: #232323;
      --bgs-pill: #232323;
      --bgs-pill-hover: #2e2e2e;
      --bgs-line: #262626;
      --bgs-line-strong: #3d3d3d;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)) !important;
      gap: 10px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example {
      outline: none;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example .BGSampleTitle {
      font-size: 11.5px;
      font-weight: 600;
      color: var(--bgs-ink);
      padding: 7px 9px 9px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Red keyword dot before every note title */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example .BGSampleTitle::before {
      content: "";
      display: inline-block;
      width: 5px;
      height: 5px;
      margin-right: 5px;
      border-radius: 50%;
      background: var(--bgs-accent);
      vertical-align: 1.5px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
      outline-offset: 1px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-bound-badge {
      background: rgba(255, 36, 66, 0.92);
      border-color: transparent;
      border-radius: 6px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border: none;
      background: var(--bgs-pill);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_folder_tile {
      outline: none;
      border-radius: 12px;
    }
    `,
    });
  }

  // === MODULE: themes/paper-journal.js ===
  {
    // Tier B: 纸感手账 — warm paper + polaroid mounting. Structure: square print inside a
    // thick white frame with a bottom margin, washi tape on top, serif ink caption.
    BGS.themeEngine.register({
      id: 'paper-journal',
      name: '纸感手账',
      tier: 'makeover',
      layout: 'caption',
      kind: '拍立得',
      description: '方形相纸 + 白色卡纸包边 + 胶带贴角，米色手账纸张质感',
      swatch: ['#f3ede0', '#8b5e3c'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
      --bgs-radius-card: 2px;
      --bgs-radius-ctrl: 5px;
      --bgs-gap: 16px;
      --bgs-thumb-ratio: 1 / 1;
      --bgs-title-h: 30px;
      font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="light"] {
      --bgs-surface: #f2ebdc;
      --bgs-header: #f7f1e4;
      --bgs-ink: #2f261b;
      --bgs-muted: #7c6d5b;
      --bgs-accent: #8b5e3c;
      --bgs-solid-ink: #fdf8ee;
      --bgs-card: #fdf8ee;
      --bgs-card-solid: #fdf8ee;
      --bgs-recessed: rgba(47, 38, 27, 0.06);
      --bgs-pill: rgba(47, 38, 27, 0.07);
      --bgs-pill-hover: rgba(47, 38, 27, 0.14);
      --bgs-line: rgba(47, 38, 27, 0.16);
      --bgs-line-strong: rgba(47, 38, 27, 0.34);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="dark"] {
      --bgs-surface: #1b1713;
      --bgs-header: #211c17;
      --bgs-ink: #ece2d2;
      --bgs-muted: #a5967f;
      --bgs-accent: #c8935f;
      --bgs-solid-ink: #1b1713;
      --bgs-card: #2a241d;
      --bgs-card-solid: #2a241d;
      --bgs-recessed: rgba(236, 226, 210, 0.06);
      --bgs-pill: rgba(236, 226, 210, 0.08);
      --bgs-pill-hover: rgba(236, 226, 210, 0.16);
      --bgs-line: rgba(236, 226, 210, 0.16);
      --bgs-line-strong: rgba(236, 226, 210, 0.34);
    }

    /* Paper fibre texture on the shelf */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
      background-image: repeating-linear-gradient(
          0deg,
          rgba(120, 100, 70, 0.035) 0px,
          rgba(120, 100, 70, 0.035) 1px,
          transparent 1px,
          transparent 3px
        ),
        radial-gradient(120% 80% at 50% 0%, rgba(255, 255, 255, 0.28), transparent 70%);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(126px, 1fr)) !important;
      gap: 18px 14px;
      padding: 10px 4px 4px;
    }

    /* Polaroid: thick white mount all around, plus a deep chin under the caption */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example {
      outline: none;
      border: 7px solid var(--bgs-card);
      border-bottom-width: 0;
      padding: 0 0 20px;
      border-radius: 2px;
      box-shadow: 0 4px 12px rgba(47, 38, 27, 0.22), 0 1px 2px rgba(47, 38, 27, 0.14);
      background: var(--bgs-card);
      transform: rotate(-0.5deg);
      transition: transform 0.18s ease, box-shadow 0.18s ease;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example:nth-child(even) {
      transform: rotate(0.6deg);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example:hover {
      transform: rotate(0deg) translateY(-2px);
      box-shadow: 0 10px 22px rgba(47, 38, 27, 0.28);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example .thumbnail-clipper {
      border-radius: 1px;
      aspect-ratio: 1 / 1;
    }

    /* Washi tape tucked over the top edge of the print */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example::after {
      content: "";
      position: absolute;
      top: -9px;
      left: 50%;
      width: 42px;
      height: 14px;
      transform: translateX(-50%) rotate(-2.5deg);
      background: linear-gradient(180deg, rgba(214, 196, 160, 0.92), rgba(198, 178, 140, 0.85));
      border-left: 1px dashed rgba(255, 255, 255, 0.5);
      border-right: 1px dashed rgba(255, 255, 255, 0.5);
      box-shadow: 0 1px 3px rgba(47, 38, 27, 0.25);
      z-index: 4;
      pointer-events: none;
    }

    /* Handwritten-ish caption printed on the polaroid chin */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example .BGSampleTitle {
      display: block;
      min-height: 0;
      padding: 8px 2px 0;
      background: none;
      color: var(--bgs-ink);
      font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
      font-size: 10.5px;
      font-weight: 500;
      font-style: italic;
      text-align: center;
      line-height: 1.35;
      letter-spacing: 0.02em;
      border-radius: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
      outline-offset: 3px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
      left: 3px;
      top: 3px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bgs-bound-badge {
      background: var(--bgs-accent);
      color: var(--bgs-solid-ink);
      border-radius: 2px;
      font-family: inherit;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_folder_tile {
      outline: 1px solid var(--bgs-line);
      border-radius: 2px;
      box-shadow: 0 3px 9px rgba(47, 38, 27, 0.18);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 3px;
      border: 1px solid var(--bgs-line);
      background: var(--bgs-card);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
      border-color: transparent;
    }
    `,
    });
  }

  // === MODULE: themes/x-timeline.js ===
  {
    // Tier B: X 影像流 — dense media grid. Structure: tight overlay cards, hairline separators,
    // a single blue accent for interaction only.
    BGS.themeEngine.register({
      id: 'x-timeline',
      name: 'X 影像流',
      tier: 'makeover',
      layout: 'overlay',
      kind: '密排',
      description: '更密的网格、更细的分隔线，只用一种蓝色做交互色',
      swatch: ['#1d9bf0', '#0a0a0c'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] {
      --bgs-radius-card: 6px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 4px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="dark"] {
      --bgs-surface: #000000;
      --bgs-header: #000000;
      --bgs-ink: #e7e9ea;
      --bgs-muted: #71767b;
      --bgs-accent: #1d9bf0;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #16181c;
      --bgs-card-solid: #16181c;
      --bgs-recessed: #16181c;
      --bgs-pill: #16181c;
      --bgs-pill-hover: #202327;
      --bgs-line: #2f3336;
      --bgs-line-strong: #536471;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="light"] {
      --bgs-surface: #ffffff;
      --bgs-header: #ffffff;
      --bgs-ink: #0f1419;
      --bgs-muted: #536471;
      --bgs-accent: #1d9bf0;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #f7f9f9;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #eff3f4;
      --bgs-pill: #eff3f4;
      --bgs-pill-hover: #e1e8ed;
      --bgs-line: #eff3f4;
      --bgs-line-strong: #cfd9de;
    }

    /* Denser grid than the native default */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)) !important;
      gap: 4px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example {
      outline: 1px solid var(--bgs-line);
      border-radius: 6px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example:hover {
      outline-color: var(--bgs-line-strong);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
      color: #ffffff;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_example .BGSampleTitle {
      font-size: 10px;
      font-weight: 400;
      padding: 12px 6px 4px;
      background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.82) 100%);
      color: #f2f2f2;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bgs-bound-badge {
      background: rgba(29, 155, 240, 0.92);
      border-color: transparent;
      font-size: 9px;
      padding: 1px 6px;
    }

    /* Tabs: quiet segmented pills */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button {
      background: transparent;
      border-color: transparent;
      min-width: 72px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button a {
      color: var(--bgs-muted);
      font-weight: 700;
      white-space: nowrap;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-recessed);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: var(--bgs-ink);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active::after {
      content: "";
      display: block;
      height: 2px;
      margin: 0 auto;
      width: 60%;
      background: var(--bgs-accent);
      border-radius: 2px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_folder_tile {
      border-radius: 8px;
      outline: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bg_folder_tile_overlay {
      border-radius: 0 0 8px 8px;
    }
    `,
    });
  }

  // === MODULE: themes/natural-field-guide.js ===
  {
    // Tier B: 自然图鉴 — a botanical specimen catalogue. Structure: caption cards with a
    // ruled label band, a numbered index per card (CSS counter) and muted herbarium greens.
    BGS.themeEngine.register({
      id: 'natural-field-guide',
      name: '自然图鉴',
      tier: 'makeover',
      layout: 'caption',
      kind: '标本卡',
      description: '米白标本纸 + 细线标签栏，每张图自动编号，像植物志图版',
      swatch: ['#e9e4d3', '#4a5d3a'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] {
      --bgs-radius-card: 2px;
      --bgs-radius-ctrl: 4px;
      --bgs-gap: 10px;
      --bgs-thumb-ratio: 4 / 3;
      --bgs-title-h: 40px;
      font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"][data-bgs-mode="light"] {
      --bgs-surface: #ece7d8;
      --bgs-header: #f3efe2;
      --bgs-ink: #33402c;
      --bgs-muted: #77826a;
      --bgs-accent: #4a5d3a;
      --bgs-solid-ink: #f7f4ea;
      --bgs-card: #f6f3e8;
      --bgs-card-solid: #f8f5ec;
      --bgs-recessed: rgba(51, 64, 44, 0.07);
      --bgs-pill: rgba(51, 64, 44, 0.06);
      --bgs-pill-hover: rgba(51, 64, 44, 0.13);
      --bgs-line: rgba(51, 64, 44, 0.22);
      --bgs-line-strong: rgba(51, 64, 44, 0.45);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"][data-bgs-mode="dark"] {
      --bgs-surface: #191c16;
      --bgs-header: #1e221a;
      --bgs-ink: #e3e6d6;
      --bgs-muted: #97a184;
      --bgs-accent: #a8bb8c;
      --bgs-solid-ink: #191c16;
      --bgs-card: #23271d;
      --bgs-card-solid: #262a20;
      --bgs-recessed: rgba(227, 230, 214, 0.06);
      --bgs-pill: rgba(227, 230, 214, 0.07);
      --bgs-pill-hover: rgba(227, 230, 214, 0.14);
      --bgs-line: rgba(227, 230, 214, 0.2);
      --bgs-line-strong: rgba(227, 230, 214, 0.4);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)) !important;
      gap: 10px;
      counter-reset: bgs-specimen;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example {
      counter-increment: bgs-specimen;
      outline: 1px solid var(--bgs-line);
      background: var(--bgs-card-solid);
      border-radius: 2px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .thumbnail-clipper {
      border-radius: 1px 1px 0 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .BGSampleTitle {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      font-size: 11px;
      font-weight: 600;
      color: var(--bgs-ink);
      padding: 5px 8px 6px;
      border-top: 1px solid var(--bgs-line);
      border-radius: 0;
    }

    /* Specimen index appended to every label */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example .BGSampleTitle::after {
      content: "No. " counter(bgs-specimen, decimal-leading-zero);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 8.5px;
      letter-spacing: 0.08em;
      opacity: 0.55;
      font-weight: 400;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
      outline-offset: 1px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
      border-radius: 2px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bgs-bound-badge {
      background: var(--bgs-accent);
      color: var(--bgs-solid-ink);
      border-color: transparent;
      border-radius: 2px;
      font-family: inherit;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 2px;
      background: transparent;
      border: 1px solid var(--bgs-line);
      min-width: 68px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
      border-color: transparent;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_folder_tile {
      border-radius: 2px;
      background: var(--bgs-card);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="natural-field-guide"] .bg_folder_tile_overlay {
      border-radius: 0 0 2px 2px;
      font-family: inherit;
    }
    `,
    });
  }

  // === MODULE: themes/pika-gallery.js ===
  {
    // Tier B: 哔咔图库 — manga shelf. Structure: dark charcoal boards, magenta accent,
    // thick bottom title band with a corner ribbon so covers read like comic volumes.
    BGS.themeEngine.register({
      id: 'pika-gallery',
      name: '哔咔图库',
      tier: 'makeover',
      layout: 'overlay',
      kind: '封面墙',
      description: '炭黑书架 + 品红高亮，标题压成漫画封面书脊，选中角标像书签',
      swatch: ['#ff2e88', '#15161a'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] {
      --bgs-radius-card: 10px;
      --bgs-radius-ctrl: 8px;
      --bgs-gap: 8px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"][data-bgs-mode="dark"] {
      --bgs-surface: #101116;
      --bgs-header: #15161c;
      --bgs-ink: #f2f2f5;
      --bgs-muted: #9a9aa8;
      --bgs-accent: #ff2e88;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #1c1d25;
      --bgs-card-solid: #1c1d25;
      --bgs-recessed: #1e1f28;
      --bgs-pill: #22232d;
      --bgs-pill-hover: #2c2d3a;
      --bgs-line: rgba(255, 255, 255, 0.09);
      --bgs-line-strong: rgba(255, 46, 136, 0.6);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"][data-bgs-mode="light"] {
      --bgs-surface: #f4f4f6;
      --bgs-header: #ffffff;
      --bgs-ink: #1b1b22;
      --bgs-muted: #6f6f7e;
      --bgs-accent: #e5146f;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #e8e8ee;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #eeeef3;
      --bgs-pill: #ffffff;
      --bgs-pill-hover: #ececf1;
      --bgs-line: #e3e3ea;
      --bgs-line-strong: rgba(229, 20, 111, 0.55);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_custom_content {
      grid-template-columns: repeat(auto-fill, minmax(108px, 1fr)) !important;
      gap: 8px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example {
      outline: 1px solid var(--bgs-line);
      border-radius: 10px;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.28);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example:hover {
      outline-color: var(--bgs-accent);
      transform: translateY(-2px);
    }

    /* Chunky cover spine */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example .BGSampleTitle {
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.01em;
      padding: 18px 7px 6px;
      background: linear-gradient(180deg, transparent 0%, rgba(8, 8, 12, 0.92) 55%);
      border-radius: 0 0 10px 10px;
      border-bottom: 2px solid var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
      color: #ffffff;
      box-shadow: 0 0 0 3px rgba(255, 46, 136, 0.22);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bgs-bound-badge {
      background: rgba(255, 46, 136, 0.92);
      border-color: transparent;
      border-radius: 5px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 8px;
      background: var(--bgs-pill);
      border: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
      border-color: transparent;
      box-shadow: 0 2px 10px rgba(255, 46, 136, 0.3);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="pika-gallery"] .bg_folder_tile {
      border-radius: 10px;
      background: var(--bgs-card);
    }
    `,
    });
  }

  // === MODULE: themes/ao3-archive.js ===
  {
    // Tier B: AO3 归档 — the fanwork archive look. Structure: cream paper board, deep maroon
    // header rules, serif work titles with a hover underline, tag-chip bound badges.
    BGS.themeEngine.register({
      id: 'ao3-archive',
      name: 'AO3 归档',
      tier: 'makeover',
      layout: 'overlay',
      kind: '档案',
      description: '奶油纸面 + 深绯红标头，衬线标题悬停下划线，像一份作品归档清单',
      swatch: ['#900000', '#f7f4ec'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] {
      --bgs-radius-card: 3px;
      --bgs-radius-ctrl: 3px;
      --bgs-gap: 9px;
      font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="light"] {
      --bgs-surface: #f7f4ec;
      --bgs-header: #fdfbf6;
      --bgs-ink: #2a2a2a;
      --bgs-muted: #767676;
      --bgs-accent: #900000;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #efe9dc;
      --bgs-card-solid: #fdfbf6;
      --bgs-recessed: rgba(42, 42, 42, 0.05);
      --bgs-pill: rgba(144, 0, 0, 0.07);
      --bgs-pill-hover: rgba(144, 0, 0, 0.13);
      --bgs-line: rgba(42, 42, 42, 0.22);
      --bgs-line-strong: #900000;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"][data-bgs-mode="dark"] {
      --bgs-surface: #1b1817;
      --bgs-header: #211d1c;
      --bgs-ink: #e8e1d8;
      --bgs-muted: #9c9188;
      --bgs-accent: #e05a5a;
      --bgs-solid-ink: #1b1817;
      --bgs-card: #262120;
      --bgs-card-solid: #262120;
      --bgs-recessed: rgba(232, 225, 216, 0.06);
      --bgs-pill: rgba(224, 90, 90, 0.1);
      --bgs-pill-hover: rgba(224, 90, 90, 0.18);
      --bgs-line: rgba(232, 225, 216, 0.2);
      --bgs-line-strong: #e05a5a;
    }

    /* Maroon rule under the whole header, like the archive banner */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg-header-fixed {
      border-bottom: 2px solid var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg-header-row-1 h3 {
      color: var(--bgs-accent);
      letter-spacing: 0.01em;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example {
      outline: 1px solid var(--bgs-line);
      border-radius: 3px;
      background: var(--bgs-card-solid);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example:hover {
      outline-color: var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example .BGSampleTitle {
      font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
      font-size: 11px;
      font-weight: 700;
      padding: 16px 7px 5px;
      background: linear-gradient(180deg, transparent 0%, rgba(20, 8, 8, 0.85) 100%);
      text-align: left;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example:hover .BGSampleTitle {
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_example.selected-background::before {
      background: var(--bgs-accent);
      border-radius: 2px;
    }

    /* Bound badge as a tag chip */
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bgs-bound-badge {
      background: var(--bgs-card-solid);
      color: var(--bgs-accent);
      border: 1px solid var(--bgs-accent);
      border-radius: 2px;
      font-family: inherit;
      font-size: 9.5px;
      padding: 1px 6px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list {
      border-bottom: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 0;
      background: transparent;
      border: none;
      border-radius: 3px 3px 0 0;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button a {
      color: var(--bgs-muted);
      font-family: inherit;
      font-size: 12.5px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: #ffffff;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_folder_tile {
      border-radius: 3px;
      background: var(--bgs-card);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ao3-archive"] .bg_folder_tile_overlay {
      border-radius: 0 0 3px 3px;
      font-family: inherit;
    }
    `,
    });
  }

  // === MODULE: ui/studio-ui.js ===
  {
    // Studio Control Bar, Settings Drawer (in-place switch updates) & HD Lightbox Preview
    const NATIVE_ENTRY_ID = 'bgs-native-entry-btn';
    const NATIVE_BATCH_ID = 'bgs-native-batch-btn';
    const SETTINGS_ID = 'st-bgs-settings-overlay';
    const LIGHTBOX_ID = 'st-bgs-lightbox-overlay';

    let settingsOpen = false;
    let settingsRendered = false;
    let lightboxCard = null;

    function stopOverlayPropagation(overlay) {
      const { signal } = BGS.env;
      for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) {
        overlay.addEventListener(
          ev,
          (e) => {
            e.stopPropagation();
          },
          { signal }
        );
      }
    }

    function getModeIcon(mode) {
      if (mode === 'light') return 'fa-solid fa-sun';
      if (mode === 'dark') return 'fa-solid fa-moon';
      return 'fa-solid fa-circle-half-stroke';
    }

    function getModeLabel(mode) {
      if (mode === 'light') return '日间';
      if (mode === 'dark') return '夜间';
      return '自动';
    }

    function mountNativeButtons() {
      const { doc, signal, onCleanup } = BGS.env;
      const row1 = doc.querySelector('#Backgrounds .bg-header-row-1');
      if (!row1) return;

      // Icon-only batch delete button for native mode
      let batchBtn = doc.getElementById(NATIVE_BATCH_ID);
      if (!batchBtn) {
        batchBtn = doc.createElement('button');
        batchBtn.id = NATIVE_BATCH_ID;
        batchBtn.type = 'button';
        batchBtn.className = 'menu_button menu_button_icon';
        batchBtn.title = '批量删除';
        batchBtn.setAttribute('aria-label', '批量删除');
        batchBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
        row1.appendChild(batchBtn);
      }

      batchBtn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          BGS.batchDelete.toggle();
        },
        { signal }
      );

      // Icon-only settings button for native mode
      let btn = doc.getElementById(NATIVE_ENTRY_ID);
      if (!btn) {
        btn = doc.createElement('button');
        btn.id = NATIVE_ENTRY_ID;
        btn.type = 'button';
        btn.className = 'menu_button menu_button_icon';
        btn.title = '背景设置';
        btn.setAttribute('aria-label', '背景设置');
        btn.innerHTML = '<i class="fa-solid fa-sliders"></i>';
        row1.appendChild(btn);
      }

      btn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          openSettings();
        },
        { signal }
      );

      onCleanup(() => {
        const el1 = doc.getElementById(NATIVE_ENTRY_ID);
        if (el1) el1.remove();
        const el2 = doc.getElementById(NATIVE_BATCH_ID);
        if (el2) el2.remove();
      });
    }

    function renderSwitchBtn(key, isOn, label) {
      return `<button type="button" role="switch" aria-checked="${isOn ? 'true' : 'false'}" aria-label="${label}" class="bgs-switch ${isOn ? 'is-on' : ''}" data-bgs-toggle="${key}"></button>`;
    }

    function buildSettingsHtml() {
      const { escapeHtml } = BGS.env;
      const prefs = BGS.store.get();
      const themes = BGS.themeEngine.list();
      const nativeThemes = themes.filter((t) => t.tier === 'native');
      const makeoverThemes = themes.filter((t) => t.tier !== 'native');
      const tmConnected = BGS.tmBridge.isConnected();
      const boundCount = BGS.tmBridge.getBoundCount();

      const renderThemeCards = (items) =>
        items
          .map(
            (t) => `
          <button type="button" class="bgs-theme-card ${prefs.themeId === t.id ? 'is-active' : ''}" data-bgs-theme-pick="${escapeHtml(t.id)}">
            <div class="bgs-theme-card-top">
              <span class="bgs-theme-name">${escapeHtml(t.name)}</span>
              <span class="bgs-swatches">
                ${(t.swatch || []).map((c) => `<span class="bgs-swatch-dot" style="background:${escapeHtml(c)};"></span>`).join('')}
              </span>
            </div>
            <div class="bgs-theme-desc">${escapeHtml(t.description || '')}</div>
            ${t.kind ? `<span class="bgs-theme-kind">${escapeHtml(t.kind)}</span>` : ''}
          </button>
        `
          )
          .join('');

      return `
        <div class="bgs-drawer-panel" role="dialog" aria-label="背景设置">
          <div class="bgs-drawer-head">
            <h4><i class="fa-solid fa-panorama"></i> 背景设置</h4>
            <button type="button" class="bgs-icon-btn" data-bgs-set-act="close" title="关闭">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          <div class="bgs-drawer-body">

            <div class="bgs-section ${prefs.perfEnabled ? '' : 'is-muted-section'}" data-bgs-role="perf-section">
              <div class="bgs-section-title">
                <span>性能优化</span>
                ${renderSwitchBtn('perfEnabled', prefs.perfEnabled, '性能优化')}
              </div>
              <div class="bgs-row">
                <div class="bgs-row-label">
                  <span>高清缩略图</span>
                  <span class="bgs-row-sub">替换原生模糊预览并本地缓存</span>
                </div>
                ${renderSwitchBtn('hdThumbnails', prefs.hdThumbnails, '高清缩略图')}
              </div>
              <div class="bgs-row">
                <span>清晰度</span>
                <div class="bgs-seg">
                  ${[
                    { v: 480, l: '480px' },
                    { v: 560, l: '560px' },
                    { v: 720, l: '720px' },
                    { v: 0, l: '原图' },
                  ]
                    .map(
                      (o) =>
                        `<button type="button" class="bgs-seg-btn ${prefs.hdMaxEdge === o.v ? 'is-active' : ''}" data-bgs-pref="hdMaxEdge" data-bgs-val="${o.v}" data-bgs-type="num">${o.l}</button>`
                    )
                    .join('')}
                </div>
              </div>
              <div class="bgs-row">
                <div class="bgs-row-label">
                  <span>丝滑滚动</span>
                  <span class="bgs-row-sub">离屏裁剪与 GPU 隔离渲染</span>
                </div>
                ${renderSwitchBtn('smoothRender', prefs.smoothRender, '丝滑滚动')}
              </div>
              <div class="bgs-row">
                <div class="bgs-row-label">
                  <span>极速搜索</span>
                  <span class="bgs-row-sub">消除原生搜索卡顿与重排</span>
                </div>
                ${renderSwitchBtn('fastSearch', prefs.fastSearch, '极速搜索')}
              </div>
              <div class="bgs-row">
                <div class="bgs-row-label">
                  <span>原生清晰标题</span>
                  <span class="bgs-row-sub">关闭外观时仍保持清晰字号</span>
                </div>
                ${renderSwitchBtn('crispNativeTitle', prefs.crispNativeTitle, '原生清晰标题')}
              </div>
              <div class="bgs-row">
                <span class="bgs-row-sub" data-bgs-role="cache-stat">正在统计缓存...</span>
                <button type="button" class="bgs-action-btn" data-bgs-set-act="clear-cache">
                  <i class="fa-solid fa-broom"></i> 清空缓存
                </button>
              </div>
            </div>

            <div class="bgs-section ${prefs.uiEnabled ? '' : 'is-muted-section'}" data-bgs-role="ui-section">
              <div class="bgs-section-title">
                <span>外观美化</span>
                ${renderSwitchBtn('uiEnabled', prefs.uiEnabled, '外观美化')}
              </div>
              <div class="bgs-row-sub">关闭后恢复酒馆原生外观，性能优化独立保留。</div>

              <div class="bgs-row">
                <span>日夜配色</span>
                <div class="bgs-seg">
                  ${[
                    { v: 'auto', l: '自动' },
                    { v: 'light', l: '日间' },
                    { v: 'dark', l: '夜间' },
                  ]
                    .map(
                      (o) =>
                        `<button type="button" class="bgs-seg-btn ${prefs.colorMode === o.v ? 'is-active' : ''}" data-bgs-pref="colorMode" data-bgs-val="${o.v}">${o.l}</button>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="bgs-theme-group-label">尊重原生</div>
              <div class="bgs-theme-grid">${renderThemeCards(nativeThemes)}</div>

              <div class="bgs-theme-group-label">整体改造</div>
              <div class="bgs-theme-grid">${renderThemeCards(makeoverThemes)}</div>

              <div class="bgs-row">
                <span>卡片比例</span>
                <div class="bgs-seg">
                  ${[
                    { v: 'auto', l: '原比例' },
                    { v: '16/9', l: '16:9' },
                    { v: '4/3', l: '4:3' },
                    { v: '1/1', l: '1:1' },
                    { v: '3/4', l: '3:4' },
                  ]
                    .map(
                      (o) =>
                        `<button type="button" class="bgs-seg-btn ${prefs.cardRatio === o.v ? 'is-active' : ''}" data-bgs-pref="cardRatio" data-bgs-val="${o.v}">${o.l}</button>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="bgs-row">
                <span>标题显示</span>
                <div class="bgs-seg">
                  ${[
                    { v: 'always', l: '常驻' },
                    { v: 'hover', l: '悬停' },
                    { v: 'clean', l: '隐藏' },
                  ]
                    .map(
                      (o) =>
                        `<button type="button" class="bgs-seg-btn ${prefs.showTitles === o.v ? 'is-active' : ''}" data-bgs-pref="showTitles" data-bgs-val="${o.v}">${o.l}</button>`
                    )
                    .join('')}
                </div>
              </div>

              <div class="bgs-row">
                <span>绑定角标</span>
                ${renderSwitchBtn('showBoundBadges', prefs.showBoundBadges, '绑定角标')}
              </div>

              <div class="bgs-row">
                <div class="bgs-row-label">
                  <span>仅看已绑定</span>
                  <span class="bgs-row-sub">只显示已绑定美化主题的背景</span>
                </div>
                ${renderSwitchBtn('filterBoundOnly', prefs.filterBoundOnly, '仅看已绑定')}
              </div>

              <div class="bgs-row">
                <span>隐藏滚动条</span>
                ${renderSwitchBtn('hideScrollbar', prefs.hideScrollbar, '隐藏滚动条')}
              </div>
            </div>

            <div class="bgs-section">
              <div class="bgs-section-title">
                <span>联动与更新</span>
                <span class="bgs-status-pill" data-bgs-role="tm-status">
                  <span class="bgs-status-dot ${tmConnected ? 'is-ok' : ''}"></span>
                  ${tmConnected ? `已联动 · ${boundCount} 张` : '未检测到美化管理'}
                </span>
              </div>
              <div class="bgs-row">
                <span class="bgs-row-sub">v${escapeHtml(BGS.VERSION)} · ${escapeHtml(BGS.BUILD_HASH.slice(0, 7))}</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="bgs-action-btn" data-bgs-set-act="hot-reload">
                    <i class="fa-solid fa-arrows-rotate"></i> 热更新
                  </button>
                  <button type="button" class="bgs-action-btn" data-bgs-set-act="reset-prefs">
                    <i class="fa-solid fa-rotate-left"></i> 重置
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      `;
    }

    // In-place sync of all controls without rebuilding innerHTML (zero flicker, zero scroll jump)
    function syncSettingsControls() {
      const { doc } = BGS.env;
      const overlay = doc.getElementById(SETTINGS_ID);
      if (!overlay || !settingsRendered) return;

      const prefs = BGS.store.get();
      overlay.setAttribute('data-bgs-scrollbar', prefs.hideScrollbar ? 'hidden' : 'visible');

      overlay.querySelectorAll('[data-bgs-toggle]').forEach((btn) => {
        const key = btn.getAttribute('data-bgs-toggle');
        const on = Boolean(prefs[key]);
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-checked', String(on));
      });

      overlay.querySelectorAll('[data-bgs-pref]').forEach((btn) => {
        const key = btn.getAttribute('data-bgs-pref');
        const rawVal = btn.getAttribute('data-bgs-val');
        const val = btn.getAttribute('data-bgs-type') === 'num' ? Number(rawVal) : rawVal;
        btn.classList.toggle('is-active', prefs[key] === val);
      });

      overlay.querySelectorAll('[data-bgs-theme-pick]').forEach((card) => {
        const id = card.getAttribute('data-bgs-theme-pick');
        card.classList.toggle('is-active', prefs.themeId === id);
      });

      const perfSec = overlay.querySelector('[data-bgs-role="perf-section"]');
      if (perfSec) perfSec.classList.toggle('is-muted-section', !prefs.perfEnabled);

      const uiSec = overlay.querySelector('[data-bgs-role="ui-section"]');
      if (uiSec) uiSec.classList.toggle('is-muted-section', !prefs.uiEnabled);

      const tmEl = overlay.querySelector('[data-bgs-role="tm-status"]');
      if (tmEl) {
        const ok = BGS.tmBridge.isConnected();
        const count = BGS.tmBridge.getBoundCount();
        tmEl.innerHTML = `<span class="bgs-status-dot ${ok ? 'is-ok' : ''}"></span>${ok ? `已联动 · ${count} 张` : '未检测到美化管理'}`;
      }
    }

    function mountSettingsOverlay() {
      const { doc, signal, onCleanup } = BGS.env;
      let overlay = doc.getElementById(SETTINGS_ID);
      if (!overlay) {
        overlay = doc.createElement('div');
        overlay.id = SETTINGS_ID;
        doc.body.appendChild(overlay);
      }
      stopOverlayPropagation(overlay);

      overlay.addEventListener(
        'click',
        async (e) => {
          if (e.target === overlay) {
            closeSettings();
            return;
          }

          // 1. Switch button toggle
          const toggleBtn = e.target.closest('[data-bgs-toggle]');
          if (toggleBtn) {
            e.preventDefault();
            const key = toggleBtn.getAttribute('data-bgs-toggle');
            if (key) {
              const next = !BGS.store.get(key);
              BGS.store.update({ [key]: next });
            }
            return;
          }

          // 2. Action buttons
          const actBtn = e.target.closest('[data-bgs-set-act]');
          if (actBtn) {
            e.preventDefault();
            const act = actBtn.getAttribute('data-bgs-set-act');
            if (act === 'close') {
              closeSettings();
            } else if (act === 'clear-cache') {
              await BGS.perf.clearThumbCache();
              BGS.env.notify('success', '已清空缩略图缓存');
              updateCacheStat();
            } else if (act === 'hot-reload') {
              await BGS.hotReload.reloadNow({ silentIfLatest: false });
            } else if (act === 'reset-prefs') {
              BGS.store.reset();
              BGS.env.notify('info', '已恢复默认设置');
            }
            return;
          }

          // 3. Theme picker
          const themeCard = e.target.closest('[data-bgs-theme-pick]');
          if (themeCard) {
            e.preventDefault();
            const id = themeCard.getAttribute('data-bgs-theme-pick');
            if (id) BGS.store.update({ themeId: id, uiEnabled: true });
            return;
          }

          // 4. Segmented preference buttons
          const prefBtn = e.target.closest('[data-bgs-pref]');
          if (prefBtn) {
            e.preventDefault();
            const key = prefBtn.getAttribute('data-bgs-pref');
            const rawVal = prefBtn.getAttribute('data-bgs-val');
            const val = prefBtn.getAttribute('data-bgs-type') === 'num' ? Number(rawVal) : rawVal;
            if (key) BGS.store.update({ [key]: val });
          }
        },
        { signal }
      );

      onCleanup(() => {
        const el = doc.getElementById(SETTINGS_ID);
        if (el) el.remove();
      });
    }

    async function updateCacheStat() {
      const { doc } = BGS.env;
      const el = doc.querySelector(`#${SETTINGS_ID} [data-bgs-role="cache-stat"]`);
      if (!el) return;
      const count = await BGS.perf.getCacheCount();
      el.textContent = `已缓存 ${count} 张`;
    }

    function openSettings() {
      const { doc } = BGS.env;
      const overlay = doc.getElementById(SETTINGS_ID);
      if (!overlay) return;
      settingsOpen = true;
      if (!settingsRendered) {
        overlay.innerHTML = buildSettingsHtml();
        settingsRendered = true;
      }
      syncSettingsControls();
      updateCacheStat();
      void overlay.offsetWidth;
      overlay.classList.add('is-open');
    }

    function closeSettings() {
      const { doc } = BGS.env;
      const overlay = doc.getElementById(SETTINGS_ID);
      if (!overlay) return;
      settingsOpen = false;
      overlay.classList.remove('is-open');
    }

    function mountLightbox() {
      const { doc, signal, onCleanup } = BGS.env;
      let overlay = doc.getElementById(LIGHTBOX_ID);
      if (!overlay) {
        overlay = doc.createElement('div');
        overlay.id = LIGHTBOX_ID;
        overlay.innerHTML = `
          <div class="bgs-lb-frame">
            <img class="bgs-lb-img" alt="" />
          </div>
          <div class="bgs-lb-bar">
            <div class="bgs-lb-meta">
              <div class="bgs-lb-name" data-bgs-lb="name"></div>
              <div class="bgs-lb-sub" data-bgs-lb="sub"></div>
            </div>
            <div class="bgs-lb-actions">
              <button type="button" class="bgs-lb-btn is-primary" data-bgs-lb-act="apply">
                <i class="fa-solid fa-check"></i> 设为背景
              </button>
              <button type="button" class="bgs-lb-btn" data-bgs-lb-act="close">
                <i class="fa-solid fa-xmark"></i> 关闭
              </button>
            </div>
          </div>
        `;
        doc.body.appendChild(overlay);
      }
      stopOverlayPropagation(overlay);

      overlay.addEventListener(
        'click',
        (e) => {
          if (e.target === overlay || e.target.closest('[data-bgs-lb-act="close"]')) {
            closeLightbox();
            return;
          }
          if (e.target.closest('[data-bgs-lb-act="apply"]')) {
            const card = lightboxCard;
            closeLightbox();
            if (card && card.isConnected) {
              card.click();
            }
          }
        },
        { signal }
      );

      const drawer = doc.getElementById('Backgrounds');
      if (drawer) {
        drawer.addEventListener(
          'click',
          (e) => {
            const btn = e.target.closest('.bgs-preview-btn');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            const card = btn.closest('.bg_example');
            if (card) openLightbox(card);
          },
          { signal }
        );
      }

      doc.addEventListener(
        'keydown',
        (e) => {
          if (e.key === 'Escape') {
            if (lightboxCard) closeLightbox();
            else if (settingsOpen) closeSettings();
          }
        },
        { signal }
      );

      onCleanup(() => {
        const el = doc.getElementById(LIGHTBOX_ID);
        if (el) el.remove();
      });
    }

    function openLightbox(card) {
      const { doc } = BGS.env;
      const overlay = doc.getElementById(LIGHTBOX_ID);
      if (!overlay || !card) return;

      const bgfile = card.getAttribute('bgfile') || '';
      const isCustom = card.getAttribute('custom') === 'true';
      const fullUrl = BGS.perf.getFullBgUrl(bgfile, isCustom);
      if (!fullUrl) return;

      lightboxCard = card;
      const img = overlay.querySelector('.bgs-lb-img');
      const nameEl = overlay.querySelector('[data-bgs-lb="name"]');
      const subEl = overlay.querySelector('[data-bgs-lb="sub"]');

      const title = card.getAttribute('title') || bgfile;
      const boundThemes = BGS.tmBridge.getThemesForBg(bgfile);
      const boundText = boundThemes.length ? ` · 已绑定：${boundThemes.join('、')}` : '';

      if (nameEl) nameEl.textContent = title;
      if (subEl) subEl.textContent = `加载中...${boundText}`;

      if (img) {
        img.onload = () => {
          if (subEl) {
            subEl.textContent = `${img.naturalWidth} × ${img.naturalHeight}${boundText}`;
          }
        };
        img.src = fullUrl;
      }

      void overlay.offsetWidth;
      overlay.classList.add('is-open');
    }

    function closeLightbox() {
      const { doc } = BGS.env;
      const overlay = doc.getElementById(LIGHTBOX_ID);
      if (!overlay) return;
      lightboxCard = null;
      overlay.classList.remove('is-open');
      const img = overlay.querySelector('.bgs-lb-img');
      if (img) img.removeAttribute('src');
    }

    function init() {
      mountNativeButtons();
      mountSettingsOverlay();
      mountLightbox();

      BGS.store.subscribe(() => {
        syncSettingsControls();
      });

      BGS.tmBridge.subscribe(() => {
        syncSettingsControls();
      });
    }

    BGS.studioUi = {
      init,
      openSettings,
      closeSettings,
      isSettingsOpen: () => settingsOpen,
    };
  }

  // === MODULE: index.js ===
  {
    // Main Entrypoint for ST BGStudio
    (async function bootstrap() {
      const { host, doc, notify, HOTSTATE_SYM } = BGS.env;

      function waitForDrawer(timeoutMs = 12000) {
        return new Promise((resolve) => {
          const existing = doc.getElementById('Backgrounds');
          if (existing) return resolve(existing);

          const start = Date.now();
          const timer = host.setInterval(() => {
            const el = doc.getElementById('Backgrounds');
            if (el || Date.now() - start > timeoutMs) {
              host.clearInterval(timer);
              resolve(el || null);
            }
          }, 150);
          BGS.env.onCleanup(() => host.clearInterval(timer));
        });
      }

      const drawer = await waitForDrawer();
      if (!drawer) {
        console.warn('[BGStudio] #Backgrounds drawer not found');
        return;
      }

      // Hydrate prefs from IndexedDB (non-blocking initial render)
      BGS.store.hydrateFromIdb().catch(() => {});

      // 1. Inject pure performance CSS & base UI CSS
      BGS.perfStyles.inject();
      BGS.baseStyles.inject();

      // 2. Initialize 美化管理 (window.themeManager) & #bg1 MutationObserver bridge
      BGS.tmBridge.init();

      // 3. Initialize independent Performance Engine (HD thumbnails + GPU containment)
      BGS.perf.init();

      // 4. Initialize Theme Engine (respects uiEnabled === false -> 100% native ST appearance)
      BGS.themeEngine.init();

      // 5. Initialize Batch Delete Engine (Global & Chat backgrounds)
      BGS.batchDelete.init();

      // 6. Mount Studio Toolbar, Settings Drawer & HD Lightbox
      BGS.studioUi.init();

      // Expose lightweight public API on host for debugging / integration
      host.STBGStudio = {
        version: BGS.VERSION,
        buildHash: BGS.BUILD_HASH,
        openSettings: BGS.studioUi.openSettings,
        reloadNow: BGS.hotReload.reloadNow,
        getPrefs: BGS.store.get,
        updatePrefs: BGS.store.update,
        clearThumbCache: BGS.perf.clearThumbCache,
        cleanup: BGS.env.cleanup,
      };
      BGS.env.onCleanup(() => {
        try { delete host.STBGStudio; } catch { host.STBGStudio = null; }
      });

      // Restore hot-reload state & notify real upgrade
      const hotState = host[HOTSTATE_SYM];
      if (hotState) {
        try { delete host[HOTSTATE_SYM]; } catch { host[HOTSTATE_SYM] = null; }
        if (hotState.wasSettingsOpen) {
          BGS.studioUi.openSettings();
        }
        if (hotState.prevHash && hotState.prevHash !== BGS.BUILD_HASH) {
          notify('success', `热更新成功：v${BGS.VERSION} (${BGS.BUILD_HASH.slice(0, 7)})`);
        } else {
          notify('info', `已重新加载 v${BGS.VERSION} (${BGS.BUILD_HASH.slice(0, 7)})`);
        }
      }
    })();
  }
})(typeof window !== 'undefined' ? window : globalThis);
