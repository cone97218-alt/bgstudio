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
