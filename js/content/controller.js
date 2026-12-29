/*
 * TabulaThreads content — controller.js（isolated world 最後載入，負責觸發）
 * 職責：向 background 要編譯後設定、與 MAIN world 握手、路由偵測、
 * popup 狀態回報。v2.1 只剩純淨（覆蓋層公域流）與個性（不干預）兩模式。
 * 渲染在 render.js，覆蓋層在 overlay.js，公域流狀態機在 feed-client.js。
 */
(() => {
  'use strict';
  const C = globalThis.__TT_CONTENT__;
  if (!C || C.alreadyInstalled) return;
  const core = globalThis.TTCore;

// -------------------------------------------------------------------------
// Messaging
// -------------------------------------------------------------------------

const channelNonce = (() => {
  try {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  } catch (_) {
    return String(Date.now()) + Math.random().toString(16).slice(2);
  }
})();
let settingsSent = false;

window.addEventListener('message', onWindowMessage);
chrome.runtime.onMessage.addListener(onRuntimeMessage);

function postToPage(type, extra) {
  try {
    window.postMessage({
      source: core.CHANNEL,
      dir: 'to-page',
      type,
      nonce: channelNonce,
      ...(extra || {}),
    }, '*');
  } catch (_) {
    // ignore
  }
}

function sendSettings() {
  const effective = !!(C.state.home && C.state.cleanThisLoad && !C.state.skipThisLoad && C.state.mode !== 'original');
  C.state.effectiveClean = effective;
  settingsSent = true;
  postToPage('TT_SETTINGS', {
    mode: C.state.mode,
    home: C.state.home,
    clean: effective,
  });
  try {
    document.documentElement.setAttribute('data-tabula-threads', C.state.mode);
  } catch (_) { /* ignore */ }
}

function onWindowMessage(event) {
  if (event.source !== window) return;
  const data = event.data;
  if (!data || data.source !== core.CHANNEL || data.dir !== 'to-extension') return;
  // TT_READY 是握手前訊號（MAIN 尚不知 nonce），只觸發重送設定；
  // 設定送出後，所有訊息必帶正確 nonce，偽造一律忽略。
  if (data.type === 'TT_READY' && !settingsSent) {
    if (C.state.initialized) sendSettings();
    return;
  }
  if (data.nonce !== channelNonce) return;

  switch (data.type) {
    case 'TT_READY':
      if (C.state.initialized) sendSettings();
      break;
    case 'TT_GLOBAL_FEED':
      C.handleFeedResponse(data);
      break;
    case 'TT_FETCH_ACK':
      C.onFetchAck(data);
      break;
    default:
      break;
  }
}

function onRuntimeMessage(message, sender, sendResponse) {
  if (!message || typeof message !== 'object') return;

  if (message.type === 'TT_GET_STATUS') {
    sendResponse({
      ok: true,
      isThreads: true,
      home: C.state.home,
      mode: C.state.mode,
      effectiveClean: C.state.effectiveClean,
      overlayOpen: C.overlayOpen,
      loaded: C.feed.loaded,
      loading: C.feed.loading,
      postCount: C.feed.posts.length,
      suppressed: C.state.skipThisLoad,
    });
    return;
  }

  if (message.type === 'TT_RELOAD' || message.type === 'TT_MODE_CHANGED') {
    sendResponse({ ok: true });
    location.reload();
    return;
  }
}

// -------------------------------------------------------------------------
// Boot / route handling
// -------------------------------------------------------------------------

async function loadCompiledSettings() {
  // background 是設定編譯器：正規化預設值（預設純淨，舊模式遷移）。
  // background 無回應時退回本地 storage + core 預設，不卡住首頁。
  try {
    const response = await chrome.runtime.sendMessage({ type: 'TT_COMPILE_SETTINGS' });
    if (response && response.ok && response.settings) return response.settings;
  } catch (_) { /* fall through */ }
  let stored = {};
  try {
    stored = await chrome.storage.local.get(null);
  } catch (_) {
    stored = {};
  }
  return core.compileSettings(stored);
}

async function init() {
  const compiled = await loadCompiledSettings();

  C.state.mode = compiled.mode;
  C.state.initialized = true;
  C.state.home = core.isHomePath(location.pathname);

  if (C.state.home) {
    try {
      if (sessionStorage.getItem(C.SKIP_ONCE_KEY) === '1') {
        sessionStorage.removeItem(C.SKIP_ONCE_KEY);
        C.state.skipThisLoad = true;
      }
    } catch (_) { /* sessionStorage can be unavailable */ }

    if (!C.state.skipThisLoad) {
      C.state.cleanThisLoad = core.decideCleanThisLoad(C.state.mode);
    }
  }

  sendSettings();
  activateHomeIfNeeded();

  globalThis.setInterval(checkRoute, 600);
  // The MAIN-world script may still be booting when init() resolves.
  globalThis.setTimeout(sendSettings, 120);
  globalThis.setTimeout(sendSettings, 500);
}

function checkRoute() {
  if (!C.state.initialized) return;
  const home = core.isHomePath(location.pathname);
  if (home === C.state.home) return;

  if (!home) {
    // Leaving home (SPA navigation): remove the overlay and stop intercepting.
    C.state.home = false;
    C.state.cleanThisLoad = false;
    C.state.skipThisLoad = false;
    C.state.effectiveClean = false;
    C.tearDownOverlay();
    sendSettings();
    return;
  }

  // Entering home through SPA navigation. Decide once for this entry.
  C.state.home = true;
  C.state.skipThisLoad = false;
  C.state.cleanThisLoad = core.decideCleanThisLoad(C.state.mode);
  sendSettings();
  activateHomeIfNeeded();
}

function activateHomeIfNeeded() {
  if (!C.state.home || !C.state.effectiveClean) return;
  if (C.state.mode === 'pure') {
    C.openOverlayAndLoad();
  }
}

  Object.assign(C, { postToPage, sendSettings });

  init().catch((error) => {
    console.warn('[TabulaThreads] init failed', error);
  });
})();
