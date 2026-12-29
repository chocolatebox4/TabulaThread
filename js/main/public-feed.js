/*
 * TabulaThreads MAIN — public-feed.js
 * 以未登入首頁的 persisted query 取得匿名公域流（credentials: 'omit'，
 * 永遠不帶 cookie）。
 * 正規化在 js/core.js simplifyFeed。
 */
(() => {
  'use strict';
  const M = globalThis.__TT_MAIN__;
  if (!M || M.alreadyInstalled) return;
  const core = globalThis.TTCore;

  const IDENTITY_FLAGS = new Set([
    '__relay_internal__pv__BarcelonaIsLoggedInrelayprovider',
    '__relay_internal__pv__BarcelonaIsInternalUserrelayprovider',
    '__relay_internal__pv__BarcelonaIsCrawlerrelayprovider',
  ]);

async function fetchPublicFeed({ cursor }) {
  const cfg = M.FEED_CONFIG;
  const isPagination = !!cursor;
  const template = isPagination ? cfg.pagination : cfg.container;

  const lsd = await M.waitForLsd(8000);
  if (!lsd) throw new Error('找不到 Threads 的匿名請求權杖（LSD），請重新整理頁面後再試。');
  const csrf = M.readCsrfNow();
  if (!csrf) throw new Error('找不到 Threads 的 CSRF 權杖，請重新整理頁面後再試。');

  const variables = JSON.parse(JSON.stringify(template.variables));
  variables.specified_country = M.countryCode();

  // 使用擷取當下的 logged-out 查詢旗標，確保與 persisted query 的
  // 編譯結果一致；身份相關旗標一律強制為匿名。
  for (const key of IDENTITY_FLAGS) {
    if (Object.prototype.hasOwnProperty.call(variables, key)) variables[key] = false;
  }

  if (isPagination) {
    variables.after = cursor;
    variables.before = null;
    variables.first = 10;
    variables.last = null;
  }

  const body = new URLSearchParams();
  try {
    if (window.require) {
      const asyncParams = window.require('getAsyncParams')('POST');
      if (asyncParams && typeof asyncParams === 'object') {
        for (const [key, value] of Object.entries(asyncParams)) {
          if (value == null || typeof value === 'object') continue;
          body.set(key, String(value));
        }
      }
    }
  } catch (_) { /* optional */ }

  // Anonymous request: never carry our account identifier.
  body.set('av', '0');
  body.set('__user', '0');
  body.set('__a', '1');
  body.set('lsd', lsd);
  body.set('jazoest', M.jazoest(lsd));
  body.set('fb_api_caller_class', 'RelayModern');
  body.set('fb_api_req_friendly_name', template.friendlyName);
  body.set('variables', JSON.stringify(variables));
  body.set('server_timestamps', 'true');
  body.set('doc_id', template.docId);

  const headers = {
    'Content-Type': 'application/x-www-form-urlencoded',
    'X-FB-Friendly-Name': template.friendlyName,
    'X-IG-App-ID': M.harvested.appId || cfg.appId,
    'X-FB-LSD': lsd,
    'X-LOGGED-OUT-THREADS-MIGRATED-REQUEST': 'true',
    'X-Root-Field-Name': template.rootField,
    'X-CSRFToken': csrf,
    'X-ASBD-ID': M.harvested.asbd || cfg.asbdId,
    'X-BLOKS-VERSION-ID': M.harvested.bloks || cfg.bloksVersionId,
  };

  let response;
  try {
    response = await M.nativeFetch(cfg.endpoint, {
      method: 'POST',
      credentials: 'omit', // ← 關鍵：匿名，不帶帳號 Cookie
      headers,
      body: body.toString(),
      cache: 'no-store',
      mode: 'cors',
    });
  } catch (_) {
    throw new Error('無法連線到 Threads 取得公開推薦流。');
  }

  const text = await response.text();
  if (!response.ok) throw new Error(`Threads 回應 HTTP ${response.status}。`);

  let json = core.parseGraphQLResponse(text);
  if (!json) throw new Error('Threads 回傳的公開推薦流格式無法解析。');

  if (json.error) {
    const detail = json.errorSummary || json.errorDescription || '';
    throw new Error(`Threads 拒絕公開推薦流請求（${json.error}${detail ? '：' + detail : ''}）。`);
  }
  if (Array.isArray(json.errors) && json.errors.length) {
    const first = json.errors[0] || {};
    throw new Error(`Threads 公開推薦流回傳錯誤：${first.message || '未知錯誤'}`);
  }

  const connection = core.findFeedConnection(json);
  if (!connection) throw new Error('Threads 的公開推薦流回應中沒有貼文資料。');

  return core.simplifyFeed(connection);
}

async function handleGlobalFeedRequest(data) {
  const requestId = data.requestId;
  M.post('TT_FETCH_ACK', { requestId });
  try {
    const feed = await fetchPublicFeed({ cursor: data.cursor || null });
    M.post('TT_GLOBAL_FEED', { requestId, ok: true, feed });
  } catch (error) {
    M.post('TT_GLOBAL_FEED', {
      requestId,
      ok: false,
      error: error && error.message ? error.message : '取得公開推薦流時發生未知錯誤。',
    });
  }
}

  Object.assign(M, { fetchPublicFeed, handleGlobalFeedRequest });
})();
