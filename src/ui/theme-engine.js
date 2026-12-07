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
