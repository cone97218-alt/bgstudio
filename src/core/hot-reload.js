// Stale-proof SHA-pinned multi-CDN remote hot-reload
const REPO = BGS.REPO;
const BRANCH = BGS.BRANCH;
const VERSION_PATH = 'dist/version.json';
const BUNDLE_PATH = 'dist/bgstudio.bundle.js';
const KEY_CODE = 'loader_bundle_code';
const KEY_HASH = 'loader_bundle_hash';
const LS_HASH_KEY = 'st_bgstudio_loader_hash';

let reloadInFlight = false;

function fetchText(url, timeoutMs = 6500) {
  const { host } = BGS.env;
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = host.setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('timeout'));
    }, timeoutMs);
    host.fetch(url, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (done) return;
        done = true;
        host.clearTimeout(timer);
        resolve(text);
      })
      .catch((err) => {
        if (done) return;
        done = true;
        host.clearTimeout(timer);
        reject(err);
      });
  });
}

function firstFulfilled(promises) {
  return new Promise((resolve, reject) => {
    let pending = promises.length;
    let firstErr = null;
    if (!pending) return reject(new Error('empty'));
    promises.forEach((p) => {
      Promise.resolve(p).then(resolve, (err) => {
        if (!firstErr) firstErr = err;
        pending -= 1;
        if (pending === 0) reject(firstErr || new Error('all failed'));
      });
    });
  });
}

async function resolveSha() {
  try {
    const raw = await fetchText(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, 4000);
    const json = JSON.parse(raw);
    if (json && typeof json.sha === 'string' && json.sha.length >= 7) return json.sha;
  } catch {}
  return null;
}

function cdnUrls(relPath, ref) {
  const bust = ref === BRANCH ? `?t=${Date.now()}` : '';
  return [
    `https://fastly.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
    `https://gcore.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
    `https://testingcf.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
    `https://cdn.jsdelivr.net/gh/${REPO}@${ref}/${relPath}${bust}`,
    `https://raw.githubusercontent.com/${REPO}/${ref}/${relPath}${bust}`,
  ];
}

async function fetchRemote(relPath, sha) {
  const { host } = BGS.env;
  if (sha) {
    return firstFulfilled(cdnUrls(relPath, sha).map((u) => fetchText(u, 6500)));
  }
  try {
    return await fetchText(`https://raw.githubusercontent.com/${REPO}/${BRANCH}/${relPath}?t=${Date.now()}`, 4500);
  } catch {
    host.fetch(`https://purge.jsdelivr.net/gh/${REPO}@${BRANCH}/${relPath}`).catch(() => {});
    return firstFulfilled(cdnUrls(relPath, BRANCH).slice(0, 4).map((u) => fetchText(u, 6500)));
  }
}

async function checkRemoteVersion() {
  const sha = await resolveSha();
  const verRaw = await fetchRemote(VERSION_PATH, sha);
  const ver = JSON.parse(verRaw);
  return { sha, ver };
}

async function reloadNow(options = {}) {
  const { silentIfLatest = false, force = false } = options;
  if (reloadInFlight) return { status: 'busy' };
  reloadInFlight = true;
  const { host, notify, kvDb, cleanup, HOTSTATE_SYM } = BGS.env;

  try {
    const { sha, ver } = await checkRemoteVersion();
    const remoteHash = String(ver?.buildHash || '');
    const remoteVersion = String(ver?.version || '');

    if (!force && remoteHash && remoteHash === BGS.BUILD_HASH) {
      if (!silentIfLatest) {
        notify('info', `已是最新版本 v${BGS.VERSION} (${BGS.BUILD_HASH.slice(0, 7)})`);
      }
      return { status: 'latest', version: BGS.VERSION, hash: BGS.BUILD_HASH };
    }

    const code = await fetchRemote(BUNDLE_PATH, sha);
    if (!code || code.length < 200 || !code.includes('ST BGStudio')) {
      throw new Error('远端脚本内容校验失败');
    }

    const finalHash = remoteHash || (code.match(/BUILD_HASH:\s*"([a-f0-9]+)"/i)?.[1] || '');
    await kvDb.set(KEY_CODE, code);
    if (finalHash) {
      await kvDb.set(KEY_HASH, finalHash);
      try { host.localStorage?.setItem(LS_HASH_KEY, finalHash); } catch {}
    }

    // Preserve UI open state across hot-swap
    const wasSettingsOpen = Boolean(BGS.studioUi?.isSettingsOpen?.());
    host[HOTSTATE_SYM] = {
      wasSettingsOpen,
      prevHash: BGS.BUILD_HASH,
      prevVersion: BGS.VERSION,
      upgradedTo: remoteVersion || BGS.VERSION,
      upgradedHash: finalHash,
    };

    cleanup();
    const fn = new Function(code);
    fn();
    return { status: 'reloaded', version: remoteVersion, hash: finalHash };
  } catch (err) {
    console.error('[BGStudio] Hot reload failed:', err);
    if (!silentIfLatest) {
      notify('error', `热更新失败：${err?.message || err}`);
    }
    return { status: 'error', error: err };
  } finally {
    reloadInFlight = false;
  }
}

BGS.hotReload = {
  checkRemoteVersion,
  reloadNow,
  isBusy: () => reloadInFlight,
};
