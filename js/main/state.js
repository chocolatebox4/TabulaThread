/*
 * TabulaThreads MAIN — state.js（MAIN world 第一個載入的模組）
 * ---------------------------------------------------------------------------
 * 職責：安裝旗標、原生 API 捕捉（必須在 intercept.js patch 之前）、
 * 設定橋（接收 isolated world 的 TT_SETTINGS）、postMessage 通道。
 * v2.1 只剩純淨/個性兩模式：純淨時原生 feed 請求被扣住不送出，
 * 畫面由匿名公域流覆蓋層接手；個性時完全不干預。
 */
(() => {
  'use strict';

  const core = globalThis.TTCore;
  const M = (globalThis.__TT_MAIN__ = globalThis.__TT_MAIN__ || {});

  const INSTALL_FLAG = '__tabulaThreadsMainInstalled';
  if (globalThis[INSTALL_FLAG]) {
    M.alreadyInstalled = true;
    return;
  }
  globalThis[INSTALL_FLAG] = true;

  M.FEED_CONFIG = globalThis.__TT_FEED_CONFIG__;
  if (!M.FEED_CONFIG || !core) {
    console.warn('[TabulaThreads] feed-config.js / core.js 尚未載入，擴充功能不啟動。');
    M.alreadyInstalled = true;
    return;
  }

  M.META = Symbol('tabulaThreadsMeta');
  M.VIRTUAL = Symbol('tabulaThreadsVirtual');
  M.INSTALLED_FLAG_SYMBOL = Symbol('tabulaThreadsVirtualInstalled');

  M.nativeFetch = globalThis.fetch.bind(globalThis);
  M.nativeXhr = {
    open: XMLHttpRequest.prototype.open,
    send: XMLHttpRequest.prototype.send,
    setRequestHeader: XMLHttpRequest.prototype.setRequestHeader,
    abort: XMLHttpRequest.prototype.abort,
    getResponseHeader: XMLHttpRequest.prototype.getResponseHeader,
    getAllResponseHeaders: XMLHttpRequest.prototype.getAllResponseHeaders,
  };
  M.XHR_PROPERTIES = ['readyState', 'status', 'statusText', 'response', 'responseText', 'responseURL', 'responseXML'];
  M.nativeXhrDescriptors = {};
  for (const prop of M.XHR_PROPERTIES) {
    M.nativeXhrDescriptors[prop] = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, prop);
  }

  // -------------------------------------------------------------------------
  // Settings bridge
  // -------------------------------------------------------------------------

  const settings = {
    initialized: false,
    mode: core.DEFAULT_MODE,
    home: false,
    clean: false,
    updatedAt: 0,
  };
  M.settings = settings;

  let resolveSettings;
  const settingsReady = new Promise((resolve) => { resolveSettings = resolve; });
  const settingsTimeout = globalThis.setTimeout(() => {
    // content.js 沒有回應時不要永久卡住 XHR.send；但不把 settings 標成 initialized，
    // 因此任何請求都不會被攔截或扣住。
    resolveSettings();
  }, 1500);

  function acceptSettings(data) {
    settings.initialized = true;
    settings.mode = core.isValidMode(data.mode) ? data.mode : core.DEFAULT_MODE;
    settings.home = !!data.home;
    settings.clean = !!data.clean;
    settings.updatedAt = Date.now();
    globalThis.clearTimeout(settingsTimeout);
    resolveSettings();
  }

  let channelNonce = null; // 握手時由 isolated world 產生並鎖定，之後訊息必帶

  function post(type, extra) {
    try {
      window.postMessage({
        source: core.CHANNEL,
        dir: 'to-extension',
        type,
        ...(channelNonce ? { nonce: channelNonce } : {}),
        ...(extra || {}),
      }, '*');
    } catch (_) {
      // postMessage 失敗不應影響頁面。
    }
  }
  M.post = post;

  M.log = function log(...args) {
    try {
      console.info('[TabulaThreads]', ...args);
    } catch (_) {
      // ignore
    }
  };

  M.waitForSettings = function waitForSettings() {
    if (settings.initialized || typeof resolveSettings !== 'function') return Promise.resolve();
    return settingsReady;
  };

  // -------------------------------------------------------------------------
  // Small helpers
  // -------------------------------------------------------------------------

  M.normalizeBody = function normalizeBody(body) {
    if (typeof body === 'string') return body;
    if (body && typeof body.toString === 'function' && body.constructor && body.constructor.name === 'URLSearchParams') {
      return body.toString();
    }
    return null;
  };

  M.parseForm = function parseForm(text) {
    try {
      return new URLSearchParams(text);
    } catch (_) {
      return null;
    }
  };

  M.sleep = function sleep(ms) {
    return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
  };

  // -------------------------------------------------------------------------
  // Receiving messages from content.js
  // -------------------------------------------------------------------------

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;
    const data = event.data;
    if (!data || data.source !== core.CHANNEL || data.dir !== 'to-page') return;

    if (data.type === 'TT_SETTINGS') {
      if (!channelNonce) {
        if (typeof data.nonce !== 'string' || data.nonce.length < 16) return;
        channelNonce = data.nonce;
      } else if (data.nonce !== channelNonce) return;
      acceptSettings(data);
      return;
    }
    if (!channelNonce || data.nonce !== channelNonce) return;

    if (data.type === 'TT_FETCH_GLOBAL') {
      if (typeof M.handleGlobalFeedRequest === 'function') {
        void M.handleGlobalFeedRequest(data);
      }
    }
  });
})();
