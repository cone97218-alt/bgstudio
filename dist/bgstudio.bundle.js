/*!
 * ST BGStudio v1.1.0+9c5d8bf76a
 * Built: 2026-12-08T00:50:48.544Z
 * Repo: https://github.com/cone97218-alt/bgstudio
 */
(function (globalScope) {
  'use strict';

  const BGS = {
    VERSION: "1.1.0",
    BUILD_HASH: "9c5d8bf76a",
    BUILD_TIME: "2026-12-08T00:50:48.544Z",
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
      themeId: 'veil-atelier',
      colorMode: 'auto', // 'auto' | 'light' | 'dark'
      showTitles: 'always', // 'always' | 'hover' | 'clean'
      cardRatio: 'auto', // 'auto' | '16/9' | '4/3' | '1/1' | '3/4'
      showBoundBadges: true,
      filterBoundOnly: false,
      hideScrollbar: true,
      expandedDrawer: false,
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

      // Filter bound-only visibility (only when uiEnabled & filterBoundOnly)
      if (prefs.uiEnabled && prefs.filterBoundOnly) {
        card.classList.toggle('bgs-filter-hidden', themes.length === 0);
      } else {
        card.classList.remove('bgs-filter-hidden');
      }

      // Quick HD Preview button (must NOT have bgfile attr; stops propagation so click doesn't accidentally switch bg)
      let previewBtn = card.querySelector('.bgs-preview-btn');
      if (prefs.perfEnabled || prefs.uiEnabled) {
        if (!previewBtn) {
          previewBtn = BGS.env.doc.createElement('button');
          previewBtn.type = 'button';
          previewBtn.className = 'jg-button bgs-preview-btn';
          previewBtn.setAttribute('data-action', 'bgs-preview');
          previewBtn.title = '高清大图预览';
          previewBtn.setAttribute('aria-label', '高清大图预览');
          previewBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
          card.appendChild(previewBtn);
        }
      } else if (previewBtn) {
        previewBtn.remove();
      }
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
      for (const edge of [480, 560, 720]) {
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

    /* Quick HD Lightbox preview button on cards */
    #Backgrounds .bgs-preview-btn {
      position: absolute;
      left: 5px;
      bottom: 24px;
      z-index: 5;
      width: 24px;
      height: 24px;
      padding: 0;
      margin: 0;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 6px;
      background: rgba(16, 16, 20, 0.76);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      cursor: pointer;
      opacity: 0;
      transform: scale(0.92);
      transition: opacity 0.14s ease, transform 0.14s ease, background-color 0.14s ease;
    }

    #Backgrounds .bg_example:hover .bgs-preview-btn,
    #Backgrounds .bg_example:focus-within .bgs-preview-btn {
      opacity: 1;
      transform: scale(1);
    }

    #Backgrounds .bgs-preview-btn:hover {
      background: rgba(255, 255, 255, 0.22);
    }

    @media (max-width: 720px), (hover: none) {
      #Backgrounds .bgs-preview-btn {
        opacity: 0.78;
        transform: scale(1);
        width: 26px;
        height: 26px;
      }
    }

    /* Compact icon-only native entry buttons when Appearance is OFF */
    #bgs-native-entry-btn,
    #bgs-native-batch-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    #Backgrounds[data-bgs-ui="on"] #bgs-native-entry-btn,
    #Backgrounds[data-bgs-ui="on"] #bgs-native-batch-btn {
      display: none !important;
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
    // Base Appearance Styles + Settings Drawer + HD Lightbox Modal (SmartTheme-adaptive & Mobile-first)
    const BASE_STYLE_ID = 'st-bgs-base-style';

    const BASE_CSS = `
    /* === Font Awesome 6 Free regular safeguard === */
    #Backgrounds i.fa-regular,
    #st-bgs-settings-overlay i.fa-regular,
    #st-bgs-lightbox-overlay i.fa-regular {
      font-family: "Font Awesome 6 Free" !important;
      font-weight: 400 !important;
    }

    /* === Studio Top Toolbar (mounted inside #bg-header-fixed when uiEnabled === true) === */
    #bgs-studio-bar {
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 6px 8px 8px;
      margin-bottom: 6px;
      border-bottom: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      box-sizing: border-box;
      position: relative;
    }

    #Backgrounds[data-bgs-ui="on"] #bgs-studio-bar {
      display: flex;
    }

    .bgs-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1 1 auto;
    }

    .bgs-brand-title {
      font-size: 14px;
      font-weight: 700;
      color: var(--bgs-ink, var(--SmartThemeBodyColor));
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bgs-brand-tag {
      font-size: 10px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--bgs-pill, rgba(255, 255, 255, 0.09));
      color: var(--bgs-muted, var(--SmartThemeBodyColor));
      border: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      white-space: nowrap;
      flex-shrink: 0;
    }

    /* Pure GPU Floating Collapsible Toolbar Capsule (zero reflow) */
    .bgs-tool-dock {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex-shrink: 0;
    }

    .bgs-tool-capsule {
      position: absolute;
      right: calc(100% + 6px);
      top: 50%;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 5px;
      border-radius: 999px;
      background: var(--bgs-card-solid, rgb(from var(--SmartThemeChatTintColor) r g b / 0.96));
      border: 1px solid var(--bgs-line-strong, var(--SmartThemeBorderColor));
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28);
      z-index: 30;
      opacity: 0;
      pointer-events: none;
      transform: translate3d(10px, -50%, 0) scale(0.92);
      transform-origin: right center;
      transition: transform 0.14s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.13s ease;
    }

    .bgs-tool-dock.is-expanded .bgs-tool-capsule {
      opacity: 1;
      pointer-events: auto;
      transform: translate3d(0, -50%, 0) scale(1);
    }

    .bgs-icon-btn {
      width: 30px;
      height: 30px;
      padding: 0;
      margin: 0;
      border-radius: 999px;
      border: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      background: var(--bgs-pill, rgba(255, 255, 255, 0.08));
      color: var(--bgs-ink, var(--SmartThemeBodyColor));
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12.5px;
      cursor: pointer;
      flex-shrink: 0;
      transition: background-color 0.14s ease, border-color 0.14s ease, color 0.14s ease, transform 0.12s ease;
    }

    .bgs-icon-btn:hover {
      background: var(--bgs-pill-hover, rgba(255, 255, 255, 0.15));
      border-color: var(--bgs-line-strong, var(--SmartThemeBorderColor));
    }

    .bgs-icon-btn.is-active {
      background: var(--bgs-accent, var(--SmartThemeQuoteColor));
      color: var(--bgs-solid-ink, #ffffff);
      border-color: transparent;
    }

    .bgs-icon-btn.is-spinning i {
      animation: bgs-spin 0.75s linear infinite;
    }

    @keyframes bgs-spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }

    /* === Base Makeover Surface Overrides when uiEnabled === true === */
    #Backgrounds.drawer-content[data-bgs-ui="on"],
    #Backgrounds[data-bgs-ui="on"] {
      --bgs-radius-card: 10px;
      --bgs-radius-ctrl: 8px;
      --bgs-gap: 8px;
      background-color: var(--bgs-shell-bg, rgb(from var(--SmartThemeChatTintColor) r g b / 0.96)) !important;
      color: var(--bgs-ink, var(--SmartThemeBodyColor));
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-expanded="1"] {
      width: min(1180px, 96vw) !important;
      max-width: 96vw !important;
      height: min(88dvh, 920px) !important;
      max-height: 90dvh !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      border-radius: 14px !important;
      box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45) !important;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-header-fixed {
      background-color: var(--bgs-header-bg, var(--bgs-shell-bg, var(--SmartThemeBlurTintColor)));
      border-bottom: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      padding: 8px 12px 10px;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-1 h3 {
      display: none;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-1 {
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 6px;
    }

    #Backgrounds[data-bgs-ui="on"] .bg-header-row-2 {
      align-items: center;
      gap: 6px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-filter,
    #Backgrounds[data-bgs-ui="on"] #bg-sort,
    #Backgrounds[data-bgs-ui="on"] #background_fitting {
      background: var(--bgs-recessed, rgba(255, 255, 255, 0.06));
      color: var(--bgs-ink, var(--SmartThemeBodyColor));
      border: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      border-radius: var(--bgs-radius-ctrl);
      padding: 5px 10px;
      font-size: 12.5px;
      height: 32px;
      box-sizing: border-box;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-header-fixed .menu_button,
    #Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls .menu_button,
    #Backgrounds[data-bgs-ui="on"] #bg_back_to_folders {
      background: var(--bgs-pill, rgba(255, 255, 255, 0.08));
      color: var(--bgs-ink, var(--SmartThemeBodyColor));
      border: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      border-radius: var(--bgs-radius-ctrl);
      padding: 5px 10px;
      font-size: 12px;
      min-height: 30px;
      transition: background-color 0.14s ease, border-color 0.14s ease;
    }

    #Backgrounds[data-bgs-ui="on"] #bg-header-fixed .menu_button:hover,
    #Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls .menu_button:hover {
      background: var(--bgs-pill-hover, rgba(255, 255, 255, 0.15));
      border-color: var(--bgs-line-strong, var(--SmartThemeBorderColor));
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs {
      background: transparent;
      padding: 0;
      gap: 0;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list {
      margin: 0;
      padding: 8px 12px;
      border-bottom: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      align-items: center;
      gap: 6px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button {
      min-width: 72px;
      border-radius: 999px;
      background: var(--bgs-pill, rgba(255, 255, 255, 0.06));
      border: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      opacity: 1;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button a {
      color: var(--bgs-muted, var(--SmartThemeBodyColor));
      font-size: 12.5px;
      font-weight: 600;
      padding: 4px 12px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active {
      background: var(--bgs-accent, var(--SmartThemeQuoteColor));
      border-color: transparent;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tabs_list .bg_tab_button.ui-tabs-active a {
      color: var(--bgs-solid-ink, #ffffff);
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .heading-controls {
      right: 12px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
      padding: 12px;
    }

    #Backgrounds[data-bgs-ui="on"] #bg_menu_content,
    #Backgrounds[data-bgs-ui="on"] #bg_custom_content {
      gap: var(--bgs-gap, 8px);
    }

    #Backgrounds[data-bgs-ui="on"] .bg_folder_grid.bg_list {
      gap: var(--bgs-gap, 8px);
      margin-bottom: 12px;
    }

    /* Card Aspect Ratio presets */
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="16/9"] .bg_example { aspect-ratio: 16 / 9 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="4/3"] .bg_example { aspect-ratio: 4 / 3 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="1/1"] .bg_example { aspect-ratio: 1 / 1 !important; }
    #Backgrounds[data-bgs-ui="on"][data-bgs-ratio="3/4"] .bg_example { aspect-ratio: 3 / 4 !important; }

    /* Card Base Polish */
    #Backgrounds[data-bgs-ui="on"] .bg_example {
      border-radius: var(--bgs-radius-card);
      outline: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      outline-offset: 0;
      background-color: var(--bgs-card, rgba(24, 24, 28, 0.9));
      transition: transform 0.16s ease, outline-color 0.16s ease;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example:hover {
      outline-color: var(--bgs-line-strong, var(--SmartThemeBorderColor));
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example.selected-background {
      outline: 2px solid var(--bgs-accent, #ffffff);
      outline-offset: 0;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_example.locked-background {
      outline: 2px solid #eab308;
      outline-offset: 0;
    }

    #Backgrounds[data-bgs-ui="on"] .bg_folder_tile {
      border-radius: var(--bgs-radius-card);
      outline: 1px solid var(--bgs-line, var(--SmartThemeBorderColor));
      outline-offset: 0;
      background-color: var(--bgs-card, rgba(24, 24, 28, 0.9));
    }

    /* Title Display Modes */
    #Backgrounds[data-bgs-ui="on"] .bg_example .BGSampleTitle {
      font-size: 12px;
      font-weight: 500;
      line-height: 1.35;
      padding: 16px 8px 6px;
      background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.78) 100%);
      color: #f6f6f6;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.65);
      border-radius: 0 0 var(--bgs-radius-card) var(--bgs-radius-card);
      text-align: left;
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

    /* Optional Hidden Scrollbar */
    #Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel,
    #st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body {
      scrollbar-width: none !important;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-scrollbar="hidden"] #bg_tabs .bg_tab_panel::-webkit-scrollbar,
    #st-bgs-settings-overlay[data-bgs-scrollbar="hidden"] .bgs-drawer-body::-webkit-scrollbar {
      display: none !important;
    }

    /* === Settings Overlay & Slide-Over Drawer (Anti-Bubbling, 100dvh locked) === */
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

    /* Pure Button Switch (100% immune to ST global checkbox CSS) */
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

    /* Built-in Confirm Dialog */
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

    /* Segmented Pills */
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

    /* Theme Picker Grid */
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
      transition: border-color 0.14s ease, background-color 0.14s ease, transform 0.12s ease;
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

    /* === HD Lightbox Preview Modal === */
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
        padding: 6px 8px 8px;
      }
      #Backgrounds[data-bgs-ui="on"] #bg_tabs .bg_tab_panel {
        padding: 8px;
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
    // Extensible Theme Engine with Auto/Light/Dark SmartTheme Detection & Instant Appearance Toggle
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

    function applyTheme() {
      const { doc } = BGS.env;
      const drawer = doc.getElementById('Backgrounds');
      if (!drawer) return;

      const prefs = BGS.store.get();
      let styleEl = doc.getElementById(THEME_STYLE_ID);

      // When Appearance is OFF: strip all appearance attributes & theme CSS so ST native UI is 100% restored!
      if (!prefs.uiEnabled) {
        drawer.removeAttribute('data-bgs-ui');
        drawer.removeAttribute('data-bgs-theme');
        drawer.removeAttribute('data-bgs-mode');
        drawer.removeAttribute('data-bgs-titles');
        drawer.removeAttribute('data-bgs-ratio');
        drawer.removeAttribute('data-bgs-scrollbar');
        drawer.removeAttribute('data-bgs-expanded');
        if (styleEl) styleEl.textContent = '';
        return;
      }

      const theme = get(prefs.themeId);
      const mode = resolveMode(prefs.colorMode);

      drawer.setAttribute('data-bgs-ui', 'on');
      drawer.setAttribute('data-bgs-theme', theme ? theme.id : 'native-polish');
      drawer.setAttribute('data-bgs-mode', mode);
      drawer.setAttribute('data-bgs-titles', prefs.showTitles || 'always');
      drawer.setAttribute('data-bgs-ratio', prefs.cardRatio || 'auto');
      drawer.setAttribute('data-bgs-scrollbar', prefs.hideScrollbar ? 'hidden' : 'visible');
      drawer.setAttribute('data-bgs-expanded', prefs.expandedDrawer ? '1' : '0');

      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = THEME_STYLE_ID;
        doc.head.appendChild(styleEl);
      }
      const nextCss = theme?.css || '';
      if (styleEl.textContent !== nextCss) {
        styleEl.textContent = nextCss;
      }
    }

    function init() {
      applyTheme();
      BGS.store.subscribe(() => applyTheme());
      BGS.tmBridge.subscribe((reason) => {
        if (reason === 'tm-changed' || reason === 'tm-ready') {
          applyTheme();
        }
      });
      BGS.env.onCleanup(() => {
        const { doc } = BGS.env;
        const styleEl = doc.getElementById(THEME_STYLE_ID);
        if (styleEl) styleEl.remove();
        const drawer = doc.getElementById('Backgrounds');
        if (drawer) {
          drawer.removeAttribute('data-bgs-ui');
          drawer.removeAttribute('data-bgs-theme');
          drawer.removeAttribute('data-bgs-mode');
          drawer.removeAttribute('data-bgs-titles');
          drawer.removeAttribute('data-bgs-ratio');
          drawer.removeAttribute('data-bgs-scrollbar');
          drawer.removeAttribute('data-bgs-expanded');
        }
      });
    }

    BGS.themeEngine = {
      register,
      list,
      get,
      resolveMode,
      applyTheme,
      init,
    };
  }

  // === MODULE: themes/native-polish.js ===
  {
    // Tier A: Native Micro-Polish — Maximum respect for SillyTavern's native SmartTheme & layout
    BGS.themeEngine.register({
      id: 'native-polish',
      name: '原生微调',
      tier: 'native',
      description: '最大程度尊重酒馆原生样式与 SmartTheme 配色，仅优化排版、清晰标题与选中质感',
      swatch: ['#64748b', '#cbd5e1'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] {
      --bgs-shell-bg: var(--SmartThemeBlurTintColor);
      --bgs-header-bg: var(--SmartThemeBlurTintColor);
      --bgs-ink: var(--SmartThemeBodyColor);
      --bgs-muted: var(--SmartThemeEmColor, var(--SmartThemeBodyColor));
      --bgs-accent: var(--SmartThemeQuoteColor);
      --bgs-solid-ink: #ffffff;
      --bgs-card: var(--SmartThemeBlurTintColor);
      --bgs-card-solid: rgb(from var(--SmartThemeChatTintColor) r g b / 0.96);
      --bgs-recessed: rgba(0, 0, 0, 0.16);
      --bgs-pill: rgba(128, 128, 128, 0.14);
      --bgs-pill-hover: rgba(128, 128, 128, 0.24);
      --bgs-line: var(--SmartThemeBorderColor);
      --bgs-line-strong: var(--SmartThemeBorderColor);
      --bgs-radius-card: 8px;
      --bgs-radius-ctrl: 6px;
      --bgs-gap: 7px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bgs-studio-bar {
      padding: 4px 4px 6px;
      margin-bottom: 5px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 6px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example {
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="native-polish"] .bg_example:hover {
      transform: translateY(-1px);
    }
    `,
    });
  }

  // === MODULE: themes/veil-atelier.js ===
  {
    // Tier B Theme 1: Veil Atelier — Editorial Gallery Stage, Serif + Mono, Hairline Architectural Frame
    BGS.themeEngine.register({
      id: 'veil-atelier',
      name: 'Veil Atelier',
      tier: 'makeover',
      description: '画报美术馆风格 · 衬线与等宽混排 · 极细描边与克制留白',
      swatch: ['#27272a', '#d4d4d8'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] {
      --bgs-radius-card: 4px;
      --bgs-radius-ctrl: 4px;
      --bgs-gap: 10px;
      font-family: "Georgia", "Noto Serif SC", "Songti SC", serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="dark"] {
      --bgs-shell-bg: #131316;
      --bgs-header-bg: #17171b;
      --bgs-ink: #f1f0ee;
      --bgs-muted: rgba(241, 240, 238, 0.58);
      --bgs-accent: #f1f0ee;
      --bgs-solid-ink: #131316;
      --bgs-card: #1b1b20;
      --bgs-card-solid: #19191e;
      --bgs-recessed: rgba(255, 255, 255, 0.045);
      --bgs-pill: rgba(255, 255, 255, 0.06);
      --bgs-pill-hover: rgba(255, 255, 255, 0.13);
      --bgs-line: rgba(255, 255, 255, 0.1);
      --bgs-line-strong: rgba(255, 255, 255, 0.24);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"][data-bgs-mode="light"] {
      --bgs-shell-bg: #f6f4f0;
      --bgs-header-bg: #fbf9f6;
      --bgs-ink: #1a1918;
      --bgs-muted: rgba(26, 25, 24, 0.56);
      --bgs-accent: #1a1918;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #ffffff;
      --bgs-card-solid: #faf8f4;
      --bgs-recessed: rgba(26, 25, 24, 0.045);
      --bgs-pill: rgba(26, 25, 24, 0.055);
      --bgs-pill-hover: rgba(26, 25, 24, 0.11);
      --bgs-line: rgba(26, 25, 24, 0.1);
      --bgs-line-strong: rgba(26, 25, 24, 0.25);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-brand-title {
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-size: 13px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-brand-tag {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-radius: 2px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] #bg_tabs .bg_tabs_list .bg_tab_button {
      border-radius: 2px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example {
      outline: 1px solid var(--bgs-line);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bg_example .BGSampleTitle {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      letter-spacing: 0.03em;
      padding: 18px 9px 7px;
      background: linear-gradient(180deg, transparent 0%, rgba(12, 12, 14, 0.84) 100%);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="veil-atelier"] .bgs-bound-badge {
      border-radius: 2px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      letter-spacing: 0.03em;
    }
    `,
    });
  }

  // === MODULE: themes/ins-lux.js ===
  {
    // Tier B Theme 2: INS 画廊 — High-fashion Minimal Photography Feed, Pure Contrast, Rounded Cards
    BGS.themeEngine.register({
      id: 'ins-lux',
      name: 'INS 画廊',
      tier: 'makeover',
      description: '极简高定摄影墙 · 纯净黑白灰画廊底板 · 圆润胶囊控件',
      swatch: ['#111111', '#f5f5f5'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] {
      --bgs-radius-card: 14px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 10px;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="light"] {
      --bgs-shell-bg: #ffffff;
      --bgs-header-bg: #ffffff;
      --bgs-ink: #111111;
      --bgs-muted: #737373;
      --bgs-accent: #111111;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #fafafa;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #f3f3f3;
      --bgs-pill: #f4f4f5;
      --bgs-pill-hover: #e4e4e7;
      --bgs-line: #ececec;
      --bgs-line-strong: #d4d4d8;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"][data-bgs-mode="dark"] {
      --bgs-shell-bg: #0c0c0e;
      --bgs-header-bg: #0f0f12;
      --bgs-ink: #fafafa;
      --bgs-muted: #8e8e93;
      --bgs-accent: #ffffff;
      --bgs-solid-ink: #0c0c0e;
      --bgs-card: #16161a;
      --bgs-card-solid: #16161a;
      --bgs-recessed: #1c1c21;
      --bgs-pill: #1e1e24;
      --bgs-pill-hover: #2c2c34;
      --bgs-line: rgba(255, 255, 255, 0.09);
      --bgs-line-strong: rgba(255, 255, 255, 0.22);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example {
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example:hover {
      transform: scale(1.012);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="ins-lux"] .bg_example .BGSampleTitle {
      font-weight: 600;
      padding: 20px 11px 8px;
    }
    `,
    });
  }

  // === MODULE: themes/xiaohongshu.js ===
  {
    // Tier B Theme 3: 小红书 (Xiaohongshu) — Signature Red Accent, Visual Note Feed Cards
    BGS.themeEngine.register({
      id: 'xiaohongshu',
      name: '小红书',
      tier: 'makeover',
      description: '经典小红书视觉笔记流 · 标志红高亮与饱满圆角图文卡片',
      swatch: ['#ff2442', '#ffffff'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] {
      --bgs-radius-card: 12px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 10px;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="light"] {
      --bgs-shell-bg: #f7f7f7;
      --bgs-header-bg: #ffffff;
      --bgs-ink: #333333;
      --bgs-muted: #666666;
      --bgs-accent: #ff2442;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #ffffff;
      --bgs-card-solid: #ffffff;
      --bgs-recessed: #f2f2f2;
      --bgs-pill: #f0f0f0;
      --bgs-pill-hover: #e5e5e5;
      --bgs-line: #ebebeb;
      --bgs-line-strong: #d6d6d6;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"][data-bgs-mode="dark"] {
      --bgs-shell-bg: #121212;
      --bgs-header-bg: #181818;
      --bgs-ink: #f0f0f0;
      --bgs-muted: #9e9e9e;
      --bgs-accent: #ff3b5c;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #1e1e1e;
      --bgs-card-solid: #1e1e1e;
      --bgs-recessed: #262626;
      --bgs-pill: #262626;
      --bgs-pill-hover: #333333;
      --bgs-line: #2a2a2a;
      --bgs-line-strong: #444444;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-brand-title::before {
      content: "";
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--bgs-accent);
      margin-right: 7px;
      vertical-align: middle;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bgs-bound-badge {
      background: rgba(255, 36, 66, 0.9);
      border-color: rgba(255, 255, 255, 0.25);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example {
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="xiaohongshu"] .bg_example.selected-background {
      outline: 2.5px solid var(--bgs-accent);
    }
    `,
    });
  }

  // === MODULE: themes/paper-journal.js ===
  {
    // Tier B Theme 4: 纸感手账 (Paper Journal) — Warm Archival Paper, Polaroid Frame & Ink Serif
    BGS.themeEngine.register({
      id: 'paper-journal',
      name: '纸感手账',
      tier: 'makeover',
      description: '温润米白纸张与拍立得相框装裱 · 复古印章色选中标识',
      swatch: ['#f5f0e6', '#8b5e3c'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] {
      --bgs-radius-card: 6px;
      --bgs-radius-ctrl: 6px;
      --bgs-gap: 12px;
      font-family: "Noto Serif SC", "Songti SC", Georgia, serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="light"] {
      --bgs-shell-bg: #f5f0e6;
      --bgs-header-bg: #efe8da;
      --bgs-ink: #2c241b;
      --bgs-muted: #6f6254;
      --bgs-accent: #8b4c2e;
      --bgs-solid-ink: #fffaf3;
      --bgs-card: #fcfaf5;
      --bgs-card-solid: #f8f3e9;
      --bgs-recessed: rgba(44, 36, 27, 0.06);
      --bgs-pill: rgba(44, 36, 27, 0.07);
      --bgs-pill-hover: rgba(44, 36, 27, 0.13);
      --bgs-line: rgba(44, 36, 27, 0.14);
      --bgs-line-strong: rgba(44, 36, 27, 0.28);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"][data-bgs-mode="dark"] {
      --bgs-shell-bg: #1c1916;
      --bgs-header-bg: #221e1a;
      --bgs-ink: #ebe3d5;
      --bgs-muted: #a49887;
      --bgs-accent: #c98a5b;
      --bgs-solid-ink: #1c1916;
      --bgs-card: #26221d;
      --bgs-card-solid: #24201b;
      --bgs-recessed: rgba(235, 227, 213, 0.06);
      --bgs-pill: rgba(235, 227, 213, 0.08);
      --bgs-pill-hover: rgba(235, 227, 213, 0.14);
      --bgs-line: rgba(235, 227, 213, 0.14);
      --bgs-line-strong: rgba(235, 227, 213, 0.28);
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bg_example {
      box-shadow: 0 3px 10px rgba(44, 36, 27, 0.12);
      border: 4px solid var(--bgs-card);
      box-sizing: border-box;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .thumbnail-clipper {
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      border-radius: 3px;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="paper-journal"] .bgs-bound-badge {
      background: var(--bgs-accent);
      color: var(--bgs-solid-ink);
      border-radius: 3px;
    }
    `,
    });
  }

  // === MODULE: themes/x-timeline.js ===
  {
    // Tier B Theme 5: X 影像流 (X Timeline) — Crisp Media Grid, Signature Blue Accent, Clean Hairlines
    BGS.themeEngine.register({
      id: 'x-timeline',
      name: 'X 影像流',
      tier: 'makeover',
      description: 'X / Twitter 媒体网格美学 · 标志蓝高亮与锐利分隔线',
      swatch: ['#1d9bf0', '#000000'],
      css: `
    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] {
      --bgs-radius-card: 12px;
      --bgs-radius-ctrl: 999px;
      --bgs-gap: 6px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="dark"] {
      --bgs-shell-bg: #000000;
      --bgs-header-bg: #0a0a0c;
      --bgs-ink: #e7e9ea;
      --bgs-muted: #71767b;
      --bgs-accent: #1d9bf0;
      --bgs-solid-ink: #ffffff;
      --bgs-card: #16181c;
      --bgs-card-solid: #16181c;
      --bgs-recessed: #202327;
      --bgs-pill: #1d1f23;
      --bgs-pill-hover: #2c2f36;
      --bgs-line: #2f3336;
      --bgs-line-strong: #4a5056;
    }

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"][data-bgs-mode="light"] {
      --bgs-shell-bg: #ffffff;
      --bgs-header-bg: #ffffff;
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

    #Backgrounds[data-bgs-ui="on"][data-bgs-theme="x-timeline"] .bgs-bound-badge {
      background: rgba(29, 155, 240, 0.9);
      border-color: transparent;
    }
    `,
    });
  }

  // === MODULE: ui/studio-ui.js ===
  {
    // Studio Control Bar, Settings Drawer (in-place switch updates) & HD Lightbox Preview
    const NATIVE_ENTRY_ID = 'bgs-native-entry-btn';
    const NATIVE_BATCH_ID = 'bgs-native-batch-btn';
    const STUDIO_BAR_ID = 'bgs-studio-bar';
    const SETTINGS_ID = 'st-bgs-settings-overlay';
    const LIGHTBOX_ID = 'st-bgs-lightbox-overlay';

    let settingsOpen = false;
    let settingsRendered = false;
    let lightboxCard = null;
    let dockExpanded = false;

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

    function mountStudioBar() {
      const { doc, signal, onCleanup } = BGS.env;
      const header = doc.getElementById('bg-header-fixed');
      if (!header) return;

      let bar = doc.getElementById(STUDIO_BAR_ID);
      if (!bar) {
        bar = doc.createElement('div');
        bar.id = STUDIO_BAR_ID;
        bar.innerHTML = `
          <div class="bgs-brand">
            <span class="bgs-brand-title">背景</span>
            <span class="bgs-brand-tag" data-bgs-role="theme-tag"></span>
            <span class="bgs-brand-tag" data-bgs-role="bound-tag" style="display:none;"></span>
          </div>
          <div class="bgs-tool-dock" data-bgs-role="dock">
            <div class="bgs-tool-capsule" data-bgs-role="capsule">
              <button type="button" class="bgs-icon-btn" data-bgs-act="cycle-theme" title="切换风格">
                <i class="fa-solid fa-palette"></i>
              </button>
              <button type="button" class="bgs-icon-btn" data-bgs-act="cycle-mode" title="日夜模式">
                <i class="fa-solid fa-circle-half-stroke"></i>
              </button>
              <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-bound-filter" title="仅看已绑定">
                <i class="fa-solid fa-link"></i>
              </button>
              <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-batch" title="批量删除">
                <i class="fa-solid fa-trash-can"></i>
              </button>
              <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-expand" title="宽屏展开">
                <i class="fa-solid fa-up-right-and-down-left-from-center"></i>
              </button>
              <button type="button" class="bgs-icon-btn" data-bgs-act="hot-reload" title="刷新与更新">
                <i class="fa-solid fa-arrows-rotate"></i>
              </button>
            </div>
            <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-dock" title="工具栏">
              <i class="fa-solid fa-chevron-left"></i>
            </button>
            <button type="button" class="bgs-icon-btn" data-bgs-act="open-settings" title="设置">
              <i class="fa-solid fa-sliders"></i>
            </button>
          </div>
        `;
        header.insertBefore(bar, header.firstChild);
      }

      bar.addEventListener(
        'click',
        async (e) => {
          const btn = e.target.closest('[data-bgs-act]');
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          const act = btn.getAttribute('data-bgs-act');

          if (act === 'toggle-dock') {
            dockExpanded = !dockExpanded;
            syncStudioBar();
            return;
          }
          if (act === 'open-settings') {
            dockExpanded = false;
            syncStudioBar();
            openSettings();
            return;
          }
          if (act === 'toggle-batch') {
            dockExpanded = false;
            syncStudioBar();
            BGS.batchDelete.toggle();
            return;
          }
          if (act === 'cycle-theme') {
            const themes = BGS.themeEngine.list();
            const cur = BGS.store.get('themeId');
            const idx = themes.findIndex((t) => t.id === cur);
            const next = themes[(idx + 1) % themes.length];
            if (next) {
              BGS.store.update({ themeId: next.id });
              BGS.env.notify('info', `风格：${next.name}`);
            }
            return;
          }
          if (act === 'cycle-mode') {
            const order = ['auto', 'light', 'dark'];
            const cur = BGS.store.get('colorMode');
            const next = order[(order.indexOf(cur) + 1) % order.length];
            BGS.store.update({ colorMode: next });
            BGS.env.notify('info', `配色：${getModeLabel(next)}`);
            return;
          }
          if (act === 'toggle-bound-filter') {
            const next = !BGS.store.get('filterBoundOnly');
            BGS.store.update({ filterBoundOnly: next });
            BGS.env.notify('info', next ? '仅显示已绑定' : '显示全部');
            return;
          }
          if (act === 'toggle-expand') {
            const next = !BGS.store.get('expandedDrawer');
            BGS.store.update({ expandedDrawer: next });
            return;
          }
          if (act === 'hot-reload') {
            if (BGS.hotReload.isBusy()) return;
            btn.classList.add('is-spinning');
            BGS.tmBridge.refreshBindings();
            BGS.perf.scanAllCards();
            try {
              await BGS.hotReload.reloadNow({ silentIfLatest: false });
            } finally {
              btn.classList.remove('is-spinning');
            }
          }
        },
        { signal }
      );

      // Auto-collapse floating capsule when clicking outside dock
      const drawer = doc.getElementById('Backgrounds');
      if (drawer) {
        drawer.addEventListener(
          'click',
          (e) => {
            if (dockExpanded && !e.target.closest('[data-bgs-role="dock"]')) {
              dockExpanded = false;
              syncStudioBar();
            }
          },
          { signal }
        );
      }

      syncStudioBar();

      onCleanup(() => {
        const el = doc.getElementById(STUDIO_BAR_ID);
        if (el) el.remove();
      });
    }

    function syncStudioBar() {
      const { doc } = BGS.env;
      const bar = doc.getElementById(STUDIO_BAR_ID);
      if (!bar) return;

      const prefs = BGS.store.get();
      const theme = BGS.themeEngine.get(prefs.themeId);
      const themeTag = bar.querySelector('[data-bgs-role="theme-tag"]');
      if (themeTag) themeTag.textContent = theme ? theme.name : '原生微调';

      const boundTag = bar.querySelector('[data-bgs-role="bound-tag"]');
      if (boundTag) {
        const count = BGS.tmBridge.getBoundCount();
        if (BGS.tmBridge.isConnected() && count > 0) {
          boundTag.style.display = '';
          boundTag.textContent = `已绑定 ${count}`;
        } else {
          boundTag.style.display = 'none';
        }
      }

      const dock = bar.querySelector('[data-bgs-role="dock"]');
      if (dock) {
        dock.classList.toggle('is-expanded', dockExpanded);
        const chevron = dock.querySelector('[data-bgs-act="toggle-dock"] i');
        if (chevron) {
          chevron.className = dockExpanded ? 'fa-solid fa-chevron-right' : 'fa-solid fa-chevron-left';
        }
      }

      const modeBtn = bar.querySelector('[data-bgs-act="cycle-mode"]');
      if (modeBtn) {
        modeBtn.title = `配色：${getModeLabel(prefs.colorMode)}`;
        const icon = modeBtn.querySelector('i');
        if (icon) icon.className = getModeIcon(prefs.colorMode);
      }

      const boundFilterBtn = bar.querySelector('[data-bgs-act="toggle-bound-filter"]');
      if (boundFilterBtn) {
        boundFilterBtn.classList.toggle('is-active', Boolean(prefs.filterBoundOnly));
      }

      const expandBtn = bar.querySelector('[data-bgs-act="toggle-expand"]');
      if (expandBtn) {
        expandBtn.classList.toggle('is-active', Boolean(prefs.expandedDrawer));
      }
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
                <span>美化绑定角标</span>
                ${renderSwitchBtn('showBoundBadges', prefs.showBoundBadges, '美化绑定角标')}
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
      mountStudioBar();
      mountSettingsOverlay();
      mountLightbox();

      BGS.store.subscribe(() => {
        syncStudioBar();
        syncSettingsControls();
      });

      BGS.tmBridge.subscribe(() => {
        syncStudioBar();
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
