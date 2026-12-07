// Batch Delete Engine for Global & Chat Backgrounds (4-concurrency safe API + built-in confirm modal)
const BATCH_BAR_ID = 'bgs-batch-bar';
const CONFIRM_ID = 'st-bgs-confirm-overlay';

let batchActive = false;
const selectedFiles = new Set(); // key: `${isCustom ? 'c' : 'g'}::${bgfile}`
let deleting = false;

function makeKey(bgfile, isCustom) {
  return `${isCustom ? 'c' : 'g'}::${bgfile}`;
}

function parseKey(key) {
  const idx = key.indexOf('::');
  return {
    isCustom: key.slice(0, idx) === 'c',
    bgfile: key.slice(idx + 2),
  };
}

function getActiveContainer() {
  const { doc } = BGS.env;
  const chatTab = doc.getElementById('bg_chat_tab');
  const isChatVisible = chatTab && chatTab.style.display !== 'none' && chatTab.offsetParent !== null;
  return isChatVisible ? doc.getElementById('bg_custom_content') : doc.getElementById('bg_menu_content');
}

function getRequestHeadersSafe() {
  const { host } = BGS.env;
  try {
    const ctx = host.SillyTavern?.getContext?.();
    if (ctx && typeof ctx.getRequestHeaders === 'function') {
      return ctx.getRequestHeaders();
    }
  } catch {}
  return { 'Content-Type': 'application/json' };
}

function syncBatchUi() {
  const { doc } = BGS.env;
  const drawer = doc.getElementById('Backgrounds');
  if (drawer) {
    drawer.classList.toggle('bgs-batch-mode', batchActive);
  }

  const bar = doc.getElementById(BATCH_BAR_ID);
  if (bar) {
    bar.classList.toggle('is-visible', batchActive);
    const countEl = bar.querySelector('[data-bgs-batch="count"]');
    if (countEl) countEl.textContent = `已选 ${selectedFiles.size} 张`;
    const delBtn = bar.querySelector('[data-bgs-batch-act="delete"]');
    if (delBtn) {
      delBtn.disabled = deleting || selectedFiles.size === 0;
      delBtn.innerHTML = deleting
        ? '<i class="fa-solid fa-spinner fa-spin"></i> 删除中'
        : `<i class="fa-solid fa-trash-can"></i> 删除 (${selectedFiles.size})`;
    }
  }

  // Sync card selection visual state in-place
  doc.querySelectorAll('#bg_menu_content .bg_example, #bg_custom_content .bg_example').forEach((card) => {
    const bgfile = card.getAttribute('bgfile') || '';
    const isCustom = card.getAttribute('custom') === 'true';
    const isSel = batchActive && selectedFiles.has(makeKey(bgfile, isCustom));
    card.classList.toggle('bgs-batch-selected', isSel);
  });

  // Sync toolbar toggle button state
  doc.querySelectorAll('[data-bgs-act="toggle-batch"], #bgs-native-batch-btn').forEach((btn) => {
    btn.classList.toggle('is-active', batchActive);
  });
}

function enterBatchMode() {
  batchActive = true;
  selectedFiles.clear();
  syncBatchUi();
}

function exitBatchMode() {
  batchActive = false;
  selectedFiles.clear();
  syncBatchUi();
}

function toggleBatchMode() {
  if (batchActive) exitBatchMode();
  else enterBatchMode();
}

function selectAllVisible() {
  const container = getActiveContainer();
  if (!container) return;
  const cards = container.querySelectorAll('.bg_example');
  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    if (card.classList.contains('bgs-filter-hidden') || card.classList.contains('bgs-search-hidden')) continue;
    if (card.style.display === 'none') continue;
    const bgfile = card.getAttribute('bgfile');
    if (!bgfile) continue;
    const isCustom = card.getAttribute('custom') === 'true';
    selectedFiles.add(makeKey(bgfile, isCustom));
  }
  syncBatchUi();
}

function clearSelection() {
  selectedFiles.clear();
  syncBatchUi();
}

function openConfirmModal(title, message, confirmLabel = '确认删除') {
  const { doc, signal } = BGS.env;
  return new Promise((resolve) => {
    let overlay = doc.getElementById(CONFIRM_ID);
    if (overlay) overlay.remove();

    overlay = doc.createElement('div');
    overlay.id = CONFIRM_ID;
    overlay.innerHTML = `
      <div class="bgs-confirm-box" role="alertdialog" aria-modal="true">
        <div class="bgs-confirm-title">${BGS.env.escapeHtml(title)}</div>
        <div class="bgs-confirm-msg">${BGS.env.escapeHtml(message)}</div>
        <div class="bgs-confirm-actions">
          <button type="button" class="bgs-action-btn" data-bgs-cfm="cancel">取消</button>
          <button type="button" class="bgs-action-btn is-danger" data-bgs-cfm="ok">${BGS.env.escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;
    doc.body.appendChild(overlay);

    const stopEv = (e) => e.stopPropagation();
    for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click']) {
      overlay.addEventListener(ev, stopEv, { signal });
    }

    const done = (val) => {
      overlay.remove();
      resolve(val);
    };

    overlay.addEventListener(
      'click',
      (e) => {
        if (e.target === overlay || e.target.closest('[data-bgs-cfm="cancel"]')) {
          done(false);
        } else if (e.target.closest('[data-bgs-cfm="ok"]')) {
          done(true);
        }
      },
      { signal }
    );

    const onKey = (e) => {
      if (e.key === 'Escape') {
        doc.removeEventListener('keydown', onKey);
        done(false);
      }
    };
    doc.addEventListener('keydown', onKey, { signal });

    void overlay.offsetWidth;
    overlay.classList.add('is-open');
  });
}

async function runBatchDelete() {
  if (deleting || selectedFiles.size === 0) return;
  const items = Array.from(selectedFiles).map(parseKey);
  const boundHits = items.filter((it) => BGS.tmBridge.getThemesForBg(it.bgfile).length > 0);

  let msg = `确定删除已选的 ${items.length} 张背景图？此操作不可撤销。`;
  if (boundHits.length > 0) {
    msg += ` 其中 ${boundHits.length} 张已绑定美化主题。`;
  }

  const confirmed = await openConfirmModal('批量删除背景', msg, `删除 ${items.length} 张`);
  if (!confirmed) return;

  deleting = true;
  syncBatchUi();

  const { host, doc, notify } = BGS.env;
  const headers = getRequestHeadersSafe();
  const globalItems = items.filter((it) => !it.isCustom);
  const customItems = items.filter((it) => it.isCustom);

  let okCount = 0;
  let failCount = 0;

  // 1. Delete global backgrounds with 4-concurrency pool
  const queue = [...globalItems];
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length > 0) {
      const it = queue.shift();
      try {
        const res = await host.fetch('/api/backgrounds/delete', {
          method: 'POST',
          headers,
          body: JSON.stringify({ bg: it.bgfile }),
        });
        if (res.ok) {
          okCount++;
          removeDeletedCardDom(it.bgfile, false);
          BGS.perf.evictThumbCache?.(it.bgfile, false);
        } else {
          failCount++;
        }
      } catch {
        failCount++;
      }
    }
  });
  await Promise.all(workers);

  // 2. Delete chat-specific custom backgrounds from chat_metadata
  if (customItems.length > 0) {
    try {
      const ctx = host.SillyTavern?.getContext?.();
      const list = ctx?.chatMetadata?.chat_backgrounds;
      if (Array.isArray(list)) {
        for (const it of customItems) {
          const idx = list.indexOf(it.bgfile);
          if (idx !== -1) list.splice(idx, 1);
          removeDeletedCardDom(it.bgfile, true);
          BGS.perf.evictThumbCache?.(it.bgfile, true);
          okCount++;
        }
        if (typeof ctx.saveMetadata === 'function') {
          await ctx.saveMetadata();
        }
      } else {
        failCount += customItems.length;
      }
    } catch {
      failCount += customItems.length;
    }
  }

  deleting = false;
  exitBatchMode();

  // Refresh chat hint if empty
  const customBox = doc.getElementById('bg_custom_content');
  const chatHint = doc.getElementById('bg_chat_hint');
  if (customBox && chatHint) {
    chatHint.style.display = customBox.children.length === 0 ? '' : 'none';
  }

  if (failCount === 0) {
    notify('success', `已删除 ${okCount} 张背景`);
  } else {
    notify('warning', `已删除 ${okCount} 张，失败 ${failCount} 张`);
  }
}

function removeDeletedCardDom(bgfile, isCustom) {
  const { doc } = BGS.env;
  const container = doc.getElementById(isCustom ? 'bg_custom_content' : 'bg_menu_content');
  if (!container) return;
  const cards = container.querySelectorAll('.bg_example');
  for (let i = 0; i < cards.length; i++) {
    if (cards[i].getAttribute('bgfile') === bgfile) {
      cards[i].remove();
      break;
    }
  }
}

function mountBatchBar() {
  const { doc, signal, onCleanup } = BGS.env;
  const tabs = doc.getElementById('bg_tabs');
  if (!tabs) return;

  let bar = doc.getElementById(BATCH_BAR_ID);
  if (!bar) {
    bar = doc.createElement('div');
    bar.id = BATCH_BAR_ID;
    bar.innerHTML = `
      <span class="bgs-batch-count" data-bgs-batch="count">已选 0 张</span>
      <div class="bgs-batch-btns">
        <button type="button" class="bgs-batch-btn" data-bgs-batch-act="all">全选</button>
        <button type="button" class="bgs-batch-btn" data-bgs-batch-act="none">清空</button>
        <button type="button" class="bgs-batch-btn is-danger" data-bgs-batch-act="delete" disabled>
          <i class="fa-solid fa-trash-can"></i> 删除 (0)
        </button>
        <button type="button" class="bgs-batch-btn" data-bgs-batch-act="exit">完成</button>
      </div>
    `;
    const list = tabs.querySelector('.bg_tabs_list');
    if (list && list.nextSibling) {
      tabs.insertBefore(bar, list.nextSibling);
    } else {
      tabs.appendChild(bar);
    }
  }

  bar.addEventListener(
    'click',
    (e) => {
      const btn = e.target.closest('[data-bgs-batch-act]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const act = btn.getAttribute('data-bgs-batch-act');
      if (act === 'all') selectAllVisible();
      else if (act === 'none') clearSelection();
      else if (act === 'delete') runBatchDelete();
      else if (act === 'exit') exitBatchMode();
    },
    { signal }
  );

  // Intercept card clicks in capture phase when batchActive === true (prevents ST & bgBinding from switching bg)
  const drawer = doc.getElementById('Backgrounds');
  if (drawer) {
    drawer.addEventListener(
      'click',
      (e) => {
        if (!batchActive) return;
        const card = e.target.closest('.bg_example');
        if (!card) return;
        if (e.target.closest('.bgs-preview-btn')) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        const bgfile = card.getAttribute('bgfile');
        if (!bgfile) return;
        const isCustom = card.getAttribute('custom') === 'true';
        const key = makeKey(bgfile, isCustom);
        if (selectedFiles.has(key)) selectedFiles.delete(key);
        else selectedFiles.add(key);
        syncBatchUi();
      },
      { capture: true, signal }
    );
  }

  onCleanup(() => {
    const el = doc.getElementById(BATCH_BAR_ID);
    if (el) el.remove();
    const cfm = doc.getElementById(CONFIRM_ID);
    if (cfm) cfm.remove();
    const d = doc.getElementById('Backgrounds');
    if (d) {
      d.classList.remove('bgs-batch-mode');
      d.querySelectorAll('.bgs-batch-selected').forEach((n) => n.classList.remove('bgs-batch-selected'));
    }
  });
}

function init() {
  mountBatchBar();
}

BGS.batchDelete = {
  init,
  toggle: toggleBatchMode,
  enter: enterBatchMode,
  exit: exitBatchMode,
  isActive: () => batchActive,
  syncUi: syncBatchUi,
};
