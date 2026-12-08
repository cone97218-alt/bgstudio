// Local visual harness: renders the real ST backgrounds drawer DOM + our CSS, without launching SillyTavern.
// Usage: node scripts/preview.mjs   then   node scripts/serve.mjs
//        http://127.0.0.1:4399/preview/mock.html?theme=<id>&mode=dark
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcDir = path.join(rootDir, 'src');
const outDir = path.join(rootDir, 'preview');
const vendorDir = path.join(outDir, 'vendor');
const assetDir = path.join(outDir, 'assets');

const ST_PUBLIC = process.env.ST_PUBLIC || 'D:/SillyTavern/public';
const ST_BG_DIR = process.env.ST_BG_DIR || 'D:/SillyTavern/data/default-user/backgrounds';

/** Evaluate a source module with a stub BGS so we can read its CSS strings. */
function evalModule(rel) {
  const code = fs.readFileSync(path.join(srcDir, rel), 'utf8');
  const stub = {
    VERSION: 'preview',
    BUILD_HASH: 'preview00',
    themeEngine: { register: (t) => stub.__themes.push(t) },
    env: { onCleanup() {}, doc: null, host: {} },
    store: {},
    tmBridge: {},
    __themes: [],
  };
  const fn = new Function(
    'BGS',
    `${code}
    ;try { if (typeof BASE_CSS !== "undefined") BGS.__base = BASE_CSS; } catch {}
     try { if (typeof PERF_CSS !== "undefined") BGS.__perf = PERF_CSS; } catch {}
     try { if (typeof LAYOUT_CSS !== "undefined") BGS.__layout = LAYOUT_CSS; } catch {}
     try { if (typeof STRUCT_CSS !== "undefined") BGS.__struct = STRUCT_CSS; } catch {}`
  );
  fn(stub);
  return {
    themes: stub.__themes || [],
    base: stub.__base || '',
    perf: stub.__perf || '',
    layout: stub.__layout || '',
    struct: stub.__struct || '',
  };
}

const THEME_FILES = fs
  .readdirSync(path.join(srcDir, 'themes'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => `themes/${f}`);

const themes = [];
for (const rel of THEME_FILES) themes.push(...evalModule(rel).themes);

const baseMod = evalModule('ui/base-styles.js');
const perfMod = evalModule('ui/perf-styles.js');

const ORDER = [
  'native-polish',
  'veil-atelier',
  'ins-lux',
  'xiaohongshu',
  'paper-journal',
  'x-timeline',
  'natural-field-guide',
  'pika-gallery',
  'ao3-archive',
];
themes.sort((a, b) => {
  const ia = ORDER.indexOf(a.id);
  const ib = ORDER.indexOf(b.id);
  return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
});

// ---- Vendor + asset staging (copied once, then served over http) ----
function copyIfMissing(from, to) {
  if (!fs.existsSync(from)) return false;
  if (fs.existsSync(to) && fs.statSync(to).size === fs.statSync(from).size) return true;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  return true;
}

function stageVendor() {
  const st = ST_PUBLIC.replace(/\\/g, '/');
  copyIfMissing(`${st}/style.css`, path.join(vendorDir, 'style.css'));
  copyIfMissing(`${st}/css/backgrounds.css`, path.join(vendorDir, 'backgrounds.css'));
  copyIfMissing(`${st}/css/fontawesome.min.css`, path.join(vendorDir, 'fontawesome.min.css'));
  for (const f of ['solid.min.css', 'regular.min.css', 'brands.min.css']) {
    copyIfMissing(`${st}/css/${f}`, path.join(vendorDir, f));
  }
  for (const f of ['fa-solid-900.woff2', 'fa-regular-400.woff2', 'fa-brands-400.woff2']) {
    copyIfMissing(`${st}/webfonts/${f}`, path.join(outDir, 'webfonts', f));
  }
}

function listImages() {
  try {
    return fs
      .readdirSync(ST_BG_DIR)
      .filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith('_'))
      .slice(0, 24);
  } catch {
    return [];
  }
}

function stageImages() {
  fs.mkdirSync(assetDir, { recursive: true });
  for (const f of listImages()) copyIfMissing(path.join(ST_BG_DIR, f), path.join(assetDir, f));
}

function imgUrl(file) {
  return file ? `assets/${encodeURIComponent(file)}` : null;
}

function buildCard(file, idx) {
  const url = imgUrl(file);
  const title = String(file).replace(/\.[^.]+$/, '');
  const bgStyle = url
    ? `background-image:url('${url}')`
    : `background:linear-gradient(135deg,hsl(${idx * 37},45%,52%),hsl(${idx * 37 + 60},40%,32%))`;
  const bound = idx % 4 === 0 ? '<span class="bgs-bound-badge">夜之庭</span>' : '';
  const selected = idx === 2 ? ' selected-background' : '';
  return `
      <div class="bg_example flex-container${selected}" bgfile="${file}" custom="false" animated="false" title="${title}">
        <div class="thumbnail-clipper" style="${bgStyle}">
          <div class="BGSampleTitle">${title}</div>
        </div>
        <div class="mobile-only-menu-toggle"><i class="fa-solid fa-ellipsis-vertical"></i></div>
        <div class="jg-menu">
          <div class="jg-button jg-lock fa-solid fa-lock fa-fw"></div>
          <div class="jg-button jg-copy fa-solid fa-file-arrow-up"></div>
          <div class="jg-button jg-delete fa-solid fa-trash-can fa-fw"></div>
          <div class="jg-button jg-folder fa-solid fa-folder fa-fw"></div>
          <div class="jg-button bgs-preview-btn fa-solid fa-expand" data-action="bgs-preview" title="高清大图预览"></div>
        </div>
        ${bound}
      </div>`;
}

function buildFolder(idx, images) {
  const names = ['夜之庭', '海边', '书房', 'Archive'];
  const url = imgUrl(images[idx + 3] || null);
  const bgStyle = url
    ? `background-image:url('${url}')`
    : `background:linear-gradient(135deg,hsl(${idx * 70},35%,45%),hsl(${idx * 70 + 40},30%,28%))`;
  return `
      <div class="bg_folder_tile" data-folder-id="${idx}">
        <div class="bg_folder_tile_cover" style="${bgStyle}"></div>
        <div class="bg_folder_tile_overlay"><i class="fa-solid fa-folder"></i><span class="bg_folder_tile_name">${names[idx % names.length]}</span></div>
        <div class="bg_folder_tile_menu jg-menu">
          <div class="jg-button fa-solid fa-pen-to-square fa-fw"></div>
          <div class="jg-button fa-solid fa-trash-can fa-fw"></div>
        </div>
      </div>`;
}

const images = listImages();
stageVendor();
stageImages();

const cards = images.slice(0, 16).map(buildCard).join('');
const folders = [0, 1, 2].map((i) => buildFolder(i, images)).join('');

const themeCss = themes.map((t) => t.css || '').join('\n');
const themeMeta = themes.map((t) => ({
  id: t.id,
  name: t.name,
  tier: t.tier || 'makeover',
  layout: t.layout || 'overlay',
  kind: t.kind || '',
  swatch: t.swatch || [],
}));
const heroImage = imgUrl(images[3] || null);

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>BGStudio Preview</title>
<link rel="stylesheet" href="vendor/fontawesome.min.css" />
<link rel="stylesheet" href="vendor/solid.min.css" />
<link rel="stylesheet" href="vendor/regular.min.css" />
<link rel="stylesheet" href="vendor/brands.min.css" />
<link rel="stylesheet" href="vendor/style.css" />
<link rel="stylesheet" href="vendor/backgrounds.css" />
<style id="st-bgs-perf-style">${perfMod.perf}</style>
<style id="st-bgs-base-style">${baseMod.base}${baseMod.layout || ''}${baseMod.struct || ''}</style>
<style id="st-bgs-theme-style">${themeCss}</style>
<style>
  /* Harness-only shell: reproduce the drawer shelf */
  html, body { margin: 0; padding: 0; height: 100%; }
  body {
    --sheldWidth: 620px;
    ${heroImage ? `background: #2a2f38 url("${heroImage}") center/cover no-repeat;` : 'background:#2a2f38;'}
  }
  #shell { position: relative; width: 620px; height: 100vh; }
  #Backgrounds.drawer-content {
    position: absolute !important;
    top: 0; left: 0;
    width: 620px !important;
    height: 100vh !important;
    display: flex;
    flex-direction: column;
    padding: 0;
    box-sizing: border-box;
    z-index: 5;
  }
  #bg-global-tab.bg_tab_panel { overflow-y: auto; }
  .template_element { display: none; }
  #hud {
    position: fixed; right: 8px; bottom: 8px; z-index: 99;
    font: 11px/1.4 ui-monospace, monospace; color: #fff;
    background: rgba(0,0,0,.6); padding: 4px 8px; border-radius: 6px;
  }
</style>
</head>
<body>
<div id="shell">
  <div id="Backgrounds" class="drawer-content openDrawer bg-drawer-layout">
    <div id="bg-header-fixed">
      <div class="bg-header-row-1">
        <h3 class="margin0"><span>背景</span></h3>
        <span class="expander"></span>
        <select id="background_fitting" class="text_pole" title="背景填充">
          <option value="classic">经典</option>
          <option value="cover">Cover</option>
        </select>
        <div id="auto_background" class="menu_button menu_button_icon" title="根据对话自动选择背景">
          <i class="fa-solid fa-wand-magic"></i><span>自动选择</span>
        </div>
        <button id="bg_add_folder_button" class="menu_button menu_button_icon" title="新建文件夹">
          <i class="fa-solid fa-folder-plus"></i><span>New Folder</span>
        </button>
        <label id="add_background_button_top" class="menu_button menu_button_icon" title="添加背景">
          <i class="fa-solid fa-upload"></i><span>添加背景</span>
        </label>
        <button id="bgs-native-batch-btn" class="menu_button menu_button_icon" title="批量删除"><i class="fa-solid fa-trash-can"></i></button>
        <button id="bgs-native-entry-btn" class="menu_button menu_button_icon" title="背景设置"><i class="fa-solid fa-sliders"></i></button>
      </div>
      <div class="bg-header-row-2">
        <input id="bg-filter" class="text_pole" type="search" placeholder="搜索..." />
        <select id="bg-sort" class="text_pole margin0" title="排序">
          <option>A-Z</option>
        </select>
      </div>
    </div>
    <div id="bg_tabs" class="heading-container-with-controls">
      <ul class="bg_tabs_list">
        <li class="bg_tab_button ui-tabs-active"><a href="#bg_global_tab">全局</a></li>
        <li class="bg_tab_button"><a href="#bg_chat_tab">聊天</a></li>
        <div class="heading-controls">
          <button id="bg_selection_mode_button" class="menu_button menu_button_icon" title="选择背景"><i class="fa-solid fa-edit"></i></button>
          <button id="bg_thumb_zoom_out" class="menu_button menu_button_icon" title="更小"><i class="fa-solid fa-minus"></i></button>
          <button id="bg_thumb_zoom_in" class="menu_button menu_button_icon" title="更大"><i class="fa-solid fa-plus"></i></button>
        </div>
      </ul>
      <div id="bg-global-tab" class="bg_tab_panel">
        <div id="bg_folder_grid" class="bg_list bg_folder_grid">${folders}</div>
        <div id="bg_menu_content" class="bg_list">${cards}</div>
      </div>
    </div>
  </div>
</div>
<div id="hud"></div>
<script>
  const params = new URLSearchParams(location.search);
  const theme = params.get('theme') || 'native-polish';
  const mode = params.get('mode') || 'dark';
  const titles = params.get('titles') || 'always';
  const ratio = params.get('ratio') || 'auto';
  const ui = params.get('ui') !== 'off';
  const perf = params.get('perf') !== 'off';
  const columns = params.get('columns');
  const d = document.getElementById('Backgrounds');
  if (ui) {
    d.setAttribute('data-bgs-ui', 'on');
    d.setAttribute('data-bgs-theme', theme);
    d.setAttribute('data-bgs-mode', mode);
    d.setAttribute('data-bgs-titles', titles);
    d.setAttribute('data-bgs-ratio', ratio);
    d.setAttribute('data-bgs-scrollbar', 'hidden');
  }
  if (perf) {
    d.setAttribute('data-bgs-perf', 'on');
    d.setAttribute('data-bgs-smooth', 'on');
    d.setAttribute('data-bgs-crisp-title', 'on');
  }
  if (columns) document.documentElement.style.setProperty('--bg-thumb-columns', columns);
  const meta = ${JSON.stringify(themeMeta)};
  const t = meta.find((x) => x.id === theme);
  if (ui && t) {
    d.setAttribute('data-bgs-layout', t.layout === 'caption' ? 'caption' : 'overlay');
    if (t.layout === 'caption') {
      document.querySelectorAll('.bg_example').forEach((card) => {
        const title = card.querySelector('.BGSampleTitle');
        if (title) card.appendChild(title);
      });
    }
  }
  const nativeLabel = ${JSON.stringify(themeMeta.map((x) => x.id).join(', '))};
  void nativeLabel;
  if (params.get('bundle')) {
    // Optionally seed prefs so we can screenshot any theme through the real runtime
    if (params.get('prefs')) {
      try { localStorage.setItem('st_bgstudio_prefs_v1', params.get('prefs')); } catch {}
    }
    // Run the real built bundle against this DOM (integration check)
    const s = document.createElement('script');
    s.src = '../dist/bgstudio.bundle.js';
    s.onload = () => {
      const after = Number(params.get('delay') || 250);
      setTimeout(() => {
        if (params.get('open') === 'settings') window.STBGStudio?.openSettings?.();
        if (params.get('swap')) window.STBGStudio?.updatePrefs?.({ themeId: params.get('swap') });
        if (params.get('scroll')) {
          const body = document.querySelector('#st-bgs-settings-overlay .bgs-drawer-body');
          if (body) body.scrollTop = Number(params.get('scroll'));
        }
      }, after);
      document.getElementById('hud').textContent = 'BUNDLE · ' + (window.STBGStudio ? 'v' + window.STBGStudio.version : 'not loaded');
    };
    document.body.appendChild(s);
  } else {
    document.getElementById('hud').textContent = ui ? (t ? t.name + ' · ' + t.kind : theme) + ' · ' + mode : 'NATIVE (ui off)';
  }
</script>
</body>
</html>
`;

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'mock.html'), html, 'utf8');
console.log(`[preview] preview/mock.html  themes=${themes.length}  base=${baseMod.base.length}b perf=${perfMod.perf.length}b`);
console.log(`[preview] theme ids: ${themes.map((t) => t.id).join(', ')}`);
