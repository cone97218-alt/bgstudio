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

  // Filter bound-only visibility
  if (prefs.filterBoundOnly) {
    card.classList.toggle('bgs-filter-hidden', themes.length === 0);
  } else {
    card.classList.remove('bgs-filter-hidden');
  }

  // Quick HD Preview action joins ST's own .jg-menu row (no extra floating chrome)
  let previewBtn = card.querySelector('.bgs-preview-btn');
  if (prefs.perfEnabled || prefs.uiEnabled) {
    const menu = card.querySelector('.jg-menu');
    if (!previewBtn) {
      previewBtn = BGS.env.doc.createElement('div');
      previewBtn.className = 'jg-button bgs-preview-btn fa-solid fa-expand';
      previewBtn.setAttribute('data-action', 'bgs-preview');
      previewBtn.setAttribute('role', 'button');
      previewBtn.title = '高清大图预览';
      previewBtn.setAttribute('aria-label', '高清大图预览');
    }
    const mount = menu || card;
    if (previewBtn.parentElement !== mount) mount.appendChild(previewBtn);
  } else if (previewBtn) {
    previewBtn.remove();
  }

  // Structural theme layout (caption-below-image vs overlay title)
  BGS.themeEngine?.layoutCard?.(card);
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
  for (const edge of [0, 480, 560, 720]) {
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
