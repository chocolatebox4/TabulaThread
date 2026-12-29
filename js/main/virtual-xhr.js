/*
 * TabulaThreads MAIN — virtual-xhr.js
 * 只對被攔截的單一 XHR instance 安裝虛擬回應 accessors，
 * 不全域 patch XHR prototype getters（v1 行為保留）。
 * 依賴：js/main/state.js（M.META / M.VIRTUAL / M.nativeXhr / descriptors）。
 */
(() => {
  'use strict';
  const M = globalThis.__TT_MAIN__;
  if (!M || M.alreadyInstalled) return;
  const { META, VIRTUAL, INSTALLED_FLAG_SYMBOL, XHR_PROPERTIES, nativeXhr, nativeXhrDescriptors } = M;

function installVirtualXhr(xhr) {
  if (xhr[INSTALLED_FLAG_SYMBOL]) return;
  xhr[INSTALLED_FLAG_SYMBOL] = true;

  for (const prop of XHR_PROPERTIES) {
    const descriptor = nativeXhrDescriptors[prop];
    if (!descriptor || typeof descriptor.get !== 'function') continue;
    Object.defineProperty(xhr, prop, {
      configurable: true,
      enumerable: false,
      get() {
        const virtual = this[VIRTUAL];
        if (virtual && Object.prototype.hasOwnProperty.call(virtual, prop)) return virtual[prop];
        return descriptor.get.call(this);
      },
    });
  }

  Object.defineProperty(xhr, 'getResponseHeader', {
    configurable: true,
    writable: true,
    value: function getResponseHeader(name) {
      const virtual = this[VIRTUAL];
      if (virtual && virtual.headers) {
        const value = virtual.headers[String(name).toLowerCase()];
        return value == null ? null : value;
      }
      return nativeXhr.getResponseHeader.call(this, name);
    },
  });

  Object.defineProperty(xhr, 'getAllResponseHeaders', {
    configurable: true,
    writable: true,
    value: function getAllResponseHeaders() {
      const virtual = this[VIRTUAL];
      if (virtual && virtual.headers) {
        return Object.entries(virtual.headers)
          .map(([key, value]) => `${key}: ${value}`)
          .join('\r\n') + '\r\n';
      }
      return nativeXhr.getAllResponseHeaders.call(this);
    },
  });

}

function deliverVirtualResponse(xhr, replay) {
  const meta = xhr[META];
  if (!meta || meta.aborted || meta.delivered) return;

  let response = replay.text;
  if (String(xhr.responseType || '') === 'json') {
    try { response = JSON.parse(replay.text); } catch (_) { response = null; }
  }

  xhr[VIRTUAL] = {
    readyState: 4,
    status: replay.status,
    statusText: replay.statusText,
    responseText: replay.text,
    response,
    responseURL: replay.url,
    responseXML: null,
    headers: replay.headers || {},
  };

  meta.delivered = true;
  queueMicrotask(() => {
    if (meta.aborted) return;
    const length = replay.text.length;
    try { xhr.dispatchEvent(new Event('readystatechange')); } catch (_) { /* ignore */ }
    try { xhr.dispatchEvent(new ProgressEvent('load', { lengthComputable: true, loaded: length, total: length })); } catch (_) { /* ignore */ }
    try { xhr.dispatchEvent(new ProgressEvent('loadend', { lengthComputable: true, loaded: length, total: length })); } catch (_) { /* ignore */ }
  });

}

  Object.assign(M, { installVirtualXhr, deliverVirtualResponse });
})();
