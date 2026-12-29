/*
 * TabulaThreads MAIN — intercept.js（攔截調度）
 * 只負責調度：分類 feed 請求後，純淨模式扣住原生個人化請求不送出，
 * 個性模式完全放行。分類在 js/core.js；虛擬 XHR 在 virtual-xhr.js；
 * 公域流抓取在 public-feed.js；設定橋在 state.js。
 * following 與 mutation 不命中分類器，一律原樣放行。
 */
(() => {
  'use strict';
  const M = globalThis.__TT_MAIN__;
  if (!M || M.alreadyInstalled) return;
  const core = globalThis.TTCore;

// XHR patching
// -------------------------------------------------------------------------

XMLHttpRequest.prototype.open = function open(method, url, async, user, password) {
  const previous = this[M.META];
  if (previous && previous.controller) {
    try { previous.controller.abort(); } catch (_) { /* ignore */ }
  }

  const result = M.nativeXhr.open.apply(this, arguments);
  try {
    const absolute = new URL(String(url), location.href);
    const isAsync = async === undefined ? true : !!async;
    this[M.META] = {
      method: String(method || 'GET').toUpperCase(),
      url: absolute.href,
      urlObj: absolute,
      async: isAsync,
      headers: {},
      bodyText: null,
      operation: '',
      aborted: false,
      intercepted: false,
      held: false,
      delivered: false,
      nativeSent: false,
      controller: null,
    };
    this[M.VIRTUAL] = null;
  } catch (_) {
    this[M.META] = null;
    this[M.VIRTUAL] = null;
  }
  return result;
};

XMLHttpRequest.prototype.setRequestHeader = function setRequestHeader(name, value) {
  const meta = this[M.META];
  if (meta) {
    const key = String(name).toLowerCase();
    const previous = meta.headers[key];
    meta.headers[key] = previous === undefined ? String(value) : `${previous}, ${String(value)}`;
  }
  return M.nativeXhr.setRequestHeader.apply(this, arguments);
};

XMLHttpRequest.prototype.send = function send(body) {
  const meta = this[M.META];
  if (!meta || !meta.async || meta.aborted) {
    return M.nativeXhr.send.apply(this, arguments);
  }

  if (meta.method !== 'POST' || !core.isThreadsGraphQL(meta.urlObj)) {
    meta.nativeSent = true;
    return M.nativeXhr.send.apply(this, arguments);
  }

  let bodyText = null;
  try {
    bodyText = M.normalizeBody(body);
  } catch (_) {
    bodyText = null;
  }
  if (bodyText == null) {
    meta.nativeSent = true;
    return M.nativeXhr.send.apply(this, arguments);
  }

  const fields = M.parseForm(bodyText);
  if (!fields) {
    meta.nativeSent = true;
    return M.nativeXhr.send.apply(this, arguments);
  }

  meta.bodyText = bodyText;
  const { operationName, variables } = core.readGraphQLFields(fields, meta.headers);
  meta.operation = operationName;
  meta.variables = variables;
  M.harvestTokens(fields, meta.headers);

  if (!core.isHomeFeedQuery(operationName, variables, meta.headers)) {
    meta.nativeSent = true;
    return M.nativeXhr.send.apply(this, arguments);
  }

  M.post('TT_FEED_SEEN', { operation: operationName, transport: 'xhr' });

  void handleFeedXhr(this, body).catch((error) => {
    console.warn('[TabulaThreads] feed handler failed', error);
    if (meta.aborted || meta.nativeSent || meta.delivered) return;
    if (!meta.intercepted) {
      meta.nativeSent = true;
      try { M.nativeXhr.send.call(this, body); } catch (_) { /* ignore */ }
    }
  });
};

XMLHttpRequest.prototype.abort = function abort() {
  const meta = this[M.META];
  if (meta) {
    if (meta.aborted) return;
    meta.aborted = true;
  }
  if (!meta || !meta.intercepted) {
    return M.nativeXhr.abort.apply(this, arguments);
  }
  if (meta.controller) {
    try { meta.controller.abort(); } catch (_) { /* ignore */ }
  }
  if (meta.delivered) return;

  this[M.VIRTUAL] = {
    readyState: 4,
    status: 0,
    statusText: '',
    responseText: '',
    response: null,
    responseURL: '',
    responseXML: null,
    headers: {},
  };
  queueMicrotask(() => {
    try { this.dispatchEvent(new Event('readystatechange')); } catch (_) { /* ignore */ }
    try { this.dispatchEvent(new ProgressEvent('abort')); } catch (_) { /* ignore */ }
    try { this.dispatchEvent(new ProgressEvent('loadend')); } catch (_) { /* ignore */ }
  });
};

async function handleFeedXhr(xhr, body) {
  const meta = xhr[M.META];
  if (!meta) return;

  await M.waitForSettings();
  if (meta.aborted) return;

  if (!M.settings.initialized || !M.settings.home || !M.settings.clean ||
      M.settings.mode !== 'pure') {
    // 個性模式 / 非首頁 / 設定未就緒：原樣放行，不干預。
    if (meta.nativeSent) return;
    meta.nativeSent = true;
    try { M.nativeXhr.send.call(xhr, body); } catch (_) { /* ignore */ }
    return;
  }

  // 純淨模式：不送出原生個人化請求，覆蓋層公域流接手畫面。
  meta.intercepted = true;
  M.installVirtualXhr(xhr);
  meta.held = true;
  M.log('held native feed request:', meta.operation || '(unknown)');
  M.post('TT_FEED_HELD', { operation: meta.operation, mode: M.settings.mode });
}

// -------------------------------------------------------------------------
// fetch() fallback for future Threads versions. Current Threads feed uses
// XHR; this path handles string-bodied POST GraphQL requests and keeps the
// same "never send the personalized request" rule for clean loads.
// -------------------------------------------------------------------------

globalThis.fetch = function tabulaFetch(input, init) {
  try {
    const urlText = typeof input === 'string' ? input : (input && input.url) || '';
    const absolute = new URL(urlText, location.href);
    const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
    const bodyText = init && typeof init.body === 'string' ? init.body : null;

    if (method === 'POST' && bodyText && core.isThreadsGraphQL(absolute)) {
      const fields = M.parseForm(bodyText);
      const headers = core.headersToObject(init.headers);
      if (fields) {
        const { operationName, variables } = core.readGraphQLFields(fields, headers);
        M.harvestTokens(fields, headers);
        if (core.isHomeFeedQuery(operationName, variables, headers)) {
          return handleFetchFeed(input, init, absolute, operationName, variables);
        }
      }
    }
  } catch (_) {
    // Fall through to the native fetch no matter what.
  }
  return M.nativeFetch(input, init);
};

// A pending promise used in place of a feed request that must not reach
// Threads with account cookies. The page stays in its loading state behind
// the public-feed overlay; aborting the caller's signal still rejects.
function holdFetch(signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      try {
        reject(new DOMException('The operation was aborted.', 'AbortError'));
      } catch (_) {
        reject(new Error('Aborted'));
      }
    };
    if (signal && signal.aborted) {
      abort();
      return;
    }
    if (signal && typeof signal.addEventListener === 'function') {
      signal.addEventListener('abort', abort, { once: true });
    }
  });
}

async function handleFetchFeed(input, init, absolute, operationName, variables) {
  M.post('TT_FEED_SEEN', { operation: operationName, transport: 'fetch' });
  await M.waitForSettings();

  if (!M.settings.initialized || !M.settings.home || !M.settings.clean ||
      M.settings.mode !== 'pure') {
    return M.nativeFetch(input, init);
  }
  // 純淨模式：扣住原生個人化請求，不送給 Threads。
  M.log('held native feed request:', operationName || '(unknown)', '(fetch)');
  M.post('TT_FEED_HELD', { operation: operationName, mode: M.settings.mode, transport: 'fetch' });
  return holdFetch(init && init.signal);
}
})();
