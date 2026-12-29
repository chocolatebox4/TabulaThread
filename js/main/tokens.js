/*
 * TabulaThreads MAIN — tokens.js
 * 從真實 Threads GraphQL 請求收割請求 metadata（LSD/CSRF/App ID 等標頭），
 * 以及匿名公域流需要的 LSD/CSRF 讀取。不保存 cookie、不保存 feed 內容。
 * 依賴：js/core.js、js/main/state.js（M.sleep）。
 */
(() => {
  'use strict';
  const M = globalThis.__TT_MAIN__;
  if (!M || M.alreadyInstalled) return;

// Harvest tokens/headers from real Threads GraphQL requests.
// We only keep request metadata (no cookies, no feed content).
// -------------------------------------------------------------------------

const harvested = {
  lsd: '',
  csrf: '',
  bloks: '',
  appId: '',
  asbd: '',
  webSession: '',
};

function remember(value, key, minLength) {
  if (typeof value === 'string' && value.length >= (minLength || 1)) harvested[key] = value;
}

function harvestTokens(fields, headers) {
  const h = headersToObject(headers);

  const lsd = (fields && fields.get && fields.get('lsd')) || h['x-fb-lsd'] || '';
  remember(lsd, 'lsd', 8);
  remember(h['x-csrftoken'], 'csrf', 8);
  remember(h['x-bloks-version-id'], 'bloks', 8);
  remember(h['x-ig-app-id'], 'appId', 4);
  remember(h['x-asbd-id'], 'asbd', 3);
  remember(h['x-web-session-id'], 'webSession', 4);

}

function readLsdNow() {
  try {
    if (window.require) {
      const module = window.require('LSD');
      if (module && typeof module.token === 'string' && module.token) return module.token;
    }
  } catch (_) { /* continue */ }

  try {
    if (typeof window.lsd === 'string' && window.lsd) return window.lsd;
  } catch (_) { /* continue */ }

  if (harvested.lsd) return harvested.lsd;
  return '';
}

async function waitForLsd(maxWaitMs) {
  const deadline = Date.now() + (maxWaitMs || 8000);
  let lsd = readLsdNow();
  while (!lsd && Date.now() < deadline) {
    await M.sleep(150);
    lsd = readLsdNow();
  }
  return lsd;
}

function readCsrfNow() {
  try {
    const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    if (match && match[1]) return decodeURIComponent(match[1]);
  } catch (_) { /* continue */ }
  return harvested.csrf || '';
}

function jazoest(value) {
  let sum = 0;
  for (let i = 0; i < value.length; i++) sum += value.charCodeAt(i);
  return '2' + String(sum);
}

function countryCode() {
  try {
    const locale = new Intl.Locale(navigator.language || 'en-US');
    if (locale.region && /^[A-Z]{2}$/i.test(locale.region)) return locale.region.toUpperCase();
    const maximized = locale.maximize && locale.maximize();
    if (maximized && maximized.region && /^[A-Z]{2}$/i.test(maximized.region)) return maximized.region.toUpperCase();
  } catch (_) { /* ignore */ }
  return 'TW';
}

  Object.assign(M, { harvested, harvestTokens, readLsdNow, waitForLsd, readCsrfNow, jazoest, countryCode });
})();
