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
