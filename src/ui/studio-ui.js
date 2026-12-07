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
