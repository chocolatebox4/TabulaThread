/*
 * TabulaThreads content — state.js（isolated world 第一個載入）
 * 共享狀態與固定圖示。其他 content 模組透過 C 命名空間存取，
 * 不再有單一 1455 行檔案裡的隱含全域變數。
 */
(() => {
  'use strict';

  const C = (globalThis.__TT_CONTENT__ = globalThis.__TT_CONTENT__ || {});
  const INSTALL_FLAG = '__tabulaThreadsIsolatedInstalled';
  if (globalThis[INSTALL_FLAG]) {
    C.alreadyInstalled = true;
    return;
  }
  globalThis[INSTALL_FLAG] = true;

  const core = globalThis.TTCore;
  C.SKIP_ONCE_KEY = 'tabulaThreadsSkipOverlayOnce';
  C.LOGO_URL = chrome.runtime.getURL('icon48.png');

  C.ICONS = {
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.6l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.8-.8L3 21l1.3-4.8A8.3 8.3 0 0 1 3 11.5a8.4 8.4 0 0 1 9-8.4 8.4 8.4 0 0 1 9 8.4z"/></svg>',
    repost: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
  };

  C.state = {
    initialized: false,
    mode: core ? core.DEFAULT_MODE : 'pure',
    home: false,
    cleanThisLoad: false,
    effectiveClean: false,
    skipThisLoad: false,
  };

  C.overlay = null; // { host, shadow, els, open }
  C.overlayOpen = false;

  C.feed = {
    posts: [],
    seen: new Set(),
    cursor: null,
    hasNext: false,
    loaded: false,
    loading: false,
    error: null,
    requestSeq: 0,
    currentRequestId: null,
  };

  C.pendingRequests = new Map(); // requestId -> { timer, retryTimer, acked, reset, cursor }

})();
