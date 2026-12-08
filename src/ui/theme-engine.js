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
