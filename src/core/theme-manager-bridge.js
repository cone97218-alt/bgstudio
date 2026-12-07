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
