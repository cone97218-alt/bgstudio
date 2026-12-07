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
