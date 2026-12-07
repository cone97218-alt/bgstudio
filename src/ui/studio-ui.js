// Studio Control Bar, Settings Drawer & HD Lightbox Preview
const NATIVE_ENTRY_ID = 'bgs-native-entry-btn';
const STUDIO_BAR_ID = 'bgs-studio-bar';
const SETTINGS_ID = 'st-bgs-settings-overlay';
const LIGHTBOX_ID = 'st-bgs-lightbox-overlay';

let settingsOpen = false;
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
  if (mode === 'light') return '日间模式';
  if (mode === 'dark') return '夜间模式';
  return '跟随酒馆自动';
}

function mountNativeEntryButton() {
  const { doc, signal, onCleanup } = BGS.env;
  const row1 = doc.querySelector('#Backgrounds .bg-header-row-1');
  if (!row1) return;

  let btn = doc.getElementById(NATIVE_ENTRY_ID);
  if (!btn) {
    btn = doc.createElement('button');
    btn.id = NATIVE_ENTRY_ID;
    btn.type = 'button';
    btn.className = 'menu_button menu_button_icon';
    btn.title = 'BGStudio 性能与外观设置';
    btn.innerHTML = '<i class="fa-solid fa-sliders"></i><span>优化</span>';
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
    const el = doc.getElementById(NATIVE_ENTRY_ID);
    if (el) el.remove();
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
        <span class="bgs-brand-title">背景画廊</span>
        <span class="bgs-brand-tag" data-bgs-role="theme-tag"></span>
        <span class="bgs-brand-tag" data-bgs-role="bound-tag" style="display:none;"></span>
      </div>
      <div class="bgs-tool-dock" data-bgs-role="dock">
        <div class="bgs-tool-capsule" data-bgs-role="capsule">
          <button type="button" class="bgs-icon-btn" data-bgs-act="cycle-theme" title="快速切换皮肤">
            <i class="fa-solid fa-palette"></i>
          </button>
          <button type="button" class="bgs-icon-btn" data-bgs-act="cycle-mode" title="切换日夜模式">
            <i class="fa-solid fa-circle-half-stroke"></i>
          </button>
          <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-bound-filter" title="仅看已绑定美化的背景">
            <i class="fa-solid fa-link"></i>
          </button>
          <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-expand" title="展开/还原宽屏画廊">
            <i class="fa-solid fa-up-right-and-down-left-from-center"></i>
          </button>
          <button type="button" class="bgs-icon-btn" data-bgs-act="hot-reload" title="刷新并检查热更新">
            <i class="fa-solid fa-arrows-rotate"></i>
          </button>
        </div>
        <button type="button" class="bgs-icon-btn" data-bgs-act="toggle-dock" title="展开工具栏">
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <button type="button" class="bgs-icon-btn" data-bgs-act="open-settings" title="BGStudio 性能与外观设置">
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
      if (act === 'cycle-theme') {
        const themes = BGS.themeEngine.list();
        const cur = BGS.store.get('themeId');
        const idx = themes.findIndex((t) => t.id === cur);
        const next = themes[(idx + 1) % themes.length];
        if (next) {
          BGS.store.update({ themeId: next.id });
          BGS.env.notify('info', `已切换皮肤：${next.name}`);
        }
        return;
      }
      if (act === 'cycle-mode') {
        const order = ['auto', 'light', 'dark'];
        const cur = BGS.store.get('colorMode');
        const next = order[(order.indexOf(cur) + 1) % order.length];
        BGS.store.update({ colorMode: next });
        BGS.env.notify('info', `配色模式：${getModeLabel(next)}`);
        return;
      }
      if (act === 'toggle-bound-filter') {
        const next = !BGS.store.get('filterBoundOnly');
        BGS.store.update({ filterBoundOnly: next });
        BGS.env.notify('info', next ? '仅显示已绑定美化的背景' : '已显示全部背景');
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
    modeBtn.title = `配色模式：${getModeLabel(prefs.colorMode)}`;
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
    <div class="bgs-drawer-panel" role="dialog" aria-label="BGStudio 设置">
      <div class="bgs-drawer-head">
        <h4><i class="fa-solid fa-panorama"></i> BGStudio 背景优化与美化</h4>
        <button type="button" class="bgs-icon-btn" data-bgs-set-act="close" title="关闭">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
      <div class="bgs-drawer-body">

        <div class="bgs-section">
          <div class="bgs-section-title">
            <span>性能优化引擎（独立生效）</span>
            <label class="bgs-switch" title="启用/关闭性能优化">
              <input type="checkbox" data-bgs-toggle="perfEnabled" ${prefs.perfEnabled ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
          <div class="bgs-row">
            <div class="bgs-row-label">
              <span>高清缩略图缓存（IndexedDB）</span>
              <span class="bgs-row-sub">替换酒馆模糊的 160×90 缩略图，离屏解码缓存零卡顿</span>
            </div>
            <label class="bgs-switch">
              <input type="checkbox" data-bgs-toggle="hdThumbnails" ${prefs.hdThumbnails ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
          <div class="bgs-row">
            <div class="bgs-row-label">
              <span>缩略图清晰度</span>
              <span class="bgs-row-sub">长边像素（560px 兼顾超清与流畅）</span>
            </div>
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
              <span>GPU 丝滑滚动与布局隔离</span>
              <span class="bgs-row-sub">content-visibility 自动裁剪屏幕外卡片，去除重绘卡顿</span>
            </div>
            <label class="bgs-switch">
              <input type="checkbox" data-bgs-toggle="smoothRender" ${prefs.smoothRender ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
          <div class="bgs-row">
            <div class="bgs-row-label">
              <span>原生模式下清晰标题</span>
              <span class="bgs-row-sub">关闭外观美化时，仍修复原生过小模糊的背景标题</span>
            </div>
            <label class="bgs-switch">
              <input type="checkbox" data-bgs-toggle="crispNativeTitle" ${prefs.crispNativeTitle ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
          <div class="bgs-row">
            <span class="bgs-row-sub" data-bgs-role="cache-stat">正在统计高清缩略图缓存...</span>
            <button type="button" class="bgs-action-btn" data-bgs-set-act="clear-cache">
              <i class="fa-solid fa-broom"></i> 清空缓存
            </button>
          </div>
        </div>

        <div class="bgs-section ${prefs.uiEnabled ? '' : 'is-muted-section'}" data-bgs-role="ui-section">
          <div class="bgs-section-title">
            <span>外观美化引擎（可独立关闭）</span>
            <label class="bgs-switch" title="开启/关闭外观美化">
              <input type="checkbox" data-bgs-toggle="uiEnabled" ${prefs.uiEnabled ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
          <div class="bgs-row-sub">关闭后 100% 恢复酒馆原生背景抽屉外观，上方性能优化仍独立运行。</div>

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

          <div class="bgs-theme-group-label">尊重原生 · 仅微调</div>
          <div class="bgs-theme-grid">${renderThemeCards(nativeThemes)}</div>

          <div class="bgs-theme-group-label">整体大改造 · 多风格画廊</div>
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
                { v: 'always', l: '常驻清晰' },
                { v: 'hover', l: '悬停显示' },
                { v: 'clean', l: '纯净无字' },
              ]
                .map(
                  (o) =>
                    `<button type="button" class="bgs-seg-btn ${prefs.showTitles === o.v ? 'is-active' : ''}" data-bgs-pref="showTitles" data-bgs-val="${o.v}">${o.l}</button>`
                )
                .join('')}
            </div>
          </div>

          <div class="bgs-row">
            <div class="bgs-row-label">
              <span>显示已绑定美化角标</span>
              <span class="bgs-row-sub">自动读取美化管理 (window.themeManager) 的背景绑定</span>
            </div>
            <label class="bgs-switch">
              <input type="checkbox" data-bgs-toggle="showBoundBadges" ${prefs.showBoundBadges ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>

          <div class="bgs-row">
            <span>隐藏滚动条</span>
            <label class="bgs-switch">
              <input type="checkbox" data-bgs-toggle="hideScrollbar" ${prefs.hideScrollbar ? 'checked' : ''} />
              <span class="bgs-switch-track"></span>
            </label>
          </div>
        </div>

        <div class="bgs-section">
          <div class="bgs-section-title">
            <span>美化管理联动 & 远程热更新</span>
            <span class="bgs-status-pill">
              <span class="bgs-status-dot ${tmConnected ? 'is-ok' : ''}"></span>
              ${tmConnected ? `已联动 (${boundCount} 张绑定)` : '未检测到美化管理'}
            </span>
          </div>
          <div class="bgs-row">
            <span class="bgs-row-sub">当前版本：v${escapeHtml(BGS.VERSION)} (${escapeHtml(BGS.BUILD_HASH.slice(0, 7))})</span>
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

      const actBtn = e.target.closest('[data-bgs-set-act]');
      if (actBtn) {
        const act = actBtn.getAttribute('data-bgs-set-act');
        if (act === 'close') {
          closeSettings();
        } else if (act === 'clear-cache') {
          await BGS.perf.clearThumbCache();
          BGS.env.notify('success', '已清空高清缩略图缓存，将按需重新生成');
          updateCacheStat();
        } else if (act === 'hot-reload') {
          await BGS.hotReload.reloadNow({ silentIfLatest: false });
        } else if (act === 'reset-prefs') {
          BGS.store.reset();
          BGS.env.notify('info', '已恢复默认设置');
        }
        return;
      }

      const themeCard = e.target.closest('[data-bgs-theme-pick]');
      if (themeCard) {
        const id = themeCard.getAttribute('data-bgs-theme-pick');
        if (id) BGS.store.update({ themeId: id, uiEnabled: true });
        return;
      }

      const prefBtn = e.target.closest('[data-bgs-pref]');
      if (prefBtn) {
        const key = prefBtn.getAttribute('data-bgs-pref');
        const rawVal = prefBtn.getAttribute('data-bgs-val');
        const val = prefBtn.getAttribute('data-bgs-type') === 'num' ? Number(rawVal) : rawVal;
        if (key) BGS.store.update({ [key]: val });
      }
    },
    { signal }
  );

  overlay.addEventListener(
    'change',
    (e) => {
      const input = e.target.closest('[data-bgs-toggle]');
      if (!input) return;
      const key = input.getAttribute('data-bgs-toggle');
      if (key) BGS.store.update({ [key]: Boolean(input.checked) });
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
  el.textContent = `已缓存 ${count} 张高清缩略图`;
}

function renderSettingsBody() {
  const { doc } = BGS.env;
  const overlay = doc.getElementById(SETTINGS_ID);
  if (!overlay) return;
  const prevScroll = overlay.querySelector('.bgs-drawer-body')?.scrollTop || 0;
  overlay.setAttribute('data-bgs-scrollbar', BGS.store.get('hideScrollbar') ? 'hidden' : 'visible');
  overlay.innerHTML = buildSettingsHtml();
  const body = overlay.querySelector('.bgs-drawer-body');
  if (body && prevScroll) body.scrollTop = prevScroll;
  updateCacheStat();
}

function openSettings() {
  const { doc } = BGS.env;
  const overlay = doc.getElementById(SETTINGS_ID);
  if (!overlay) return;
  settingsOpen = true;
  renderSettingsBody();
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
            <i class="fa-solid fa-check"></i> 设为当前背景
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
        // Use native el.click() so both ST and 美化管理 (bgBinding.ts) capture phase receive it!
        if (card && card.isConnected) {
          card.click();
        }
      }
    },
    { signal }
  );

  // Delegate .bgs-preview-btn clicks inside #Backgrounds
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
  const boundText = boundThemes.length ? ` · 已绑定美化：${boundThemes.join('、')}` : '';

  if (nameEl) nameEl.textContent = title;
  if (subEl) subEl.textContent = `加载原图中...${boundText}`;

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
  mountNativeEntryButton();
  mountStudioBar();
  mountSettingsOverlay();
  mountLightbox();

  BGS.store.subscribe(() => {
    syncStudioBar();
    if (settingsOpen) renderSettingsBody();
  });

  BGS.tmBridge.subscribe(() => {
    syncStudioBar();
    if (settingsOpen) renderSettingsBody();
  });
}

BGS.studioUi = {
  init,
  openSettings,
  closeSettings,
  isSettingsOpen: () => settingsOpen,
};
