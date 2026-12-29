/*
 * TabulaThreads — isolated world entry（自動產生，勿手改）
 * 由 tools/build-entries.js 依下列順序串接模組原始碼：
 *   - js/core.js
 *   - js/content/state.js
 *   - js/content/render.js
 *   - js/content/overlay.js
 *   - js/content/feed-client.js
 *   - js/content/controller.js
 * 單一檔案載入，模組順序不依賴 manifest 多檔載入順序。
 */

/* ===== js/core.js ===== */
/*
 * TabulaThreads — core (pure functions, no DOM / no chrome.*)
 * ---------------------------------------------------------------------------
 * 這支檔案被四個執行環境共用，依序載入、無打包工具：
 *   - MAIN world entry（js/main-entry.js 串接，見 tools/build-entries.js）
 *   - isolated world entry（js/content-entry.js 串接）
 *   - background service worker（importScripts）
 *   - popup（<script> 標籤）
 * 以及 Node 單元測試（tests/core.test.js，透過 module.exports）。
 *
 * 只放純函數：請求分類、模式決策、公域流正規化。任何碰 DOM / chrome API / 網路的邏輯都不進來，
 * 這樣分類器與模式輪替可以離線驗證。
 */
(() => {
  'use strict';

  const CHANNEL = 'TABULA_THREADS';
  const VERSION = '2.1.4';
  const VALID_MODES = ['pure', 'original'];
  // 兩種模式：純淨（預設，匿名覆蓋層）與個性（原版首頁）。
  const DEFAULT_MODE = 'pure';
  // 舊版儲存的已移除模式值，升級時一律遷移到純淨。
  const LEGACY_MODES = ['explore', 'mixed'];

  function isValidMode(mode) {
    return VALID_MODES.includes(mode);
  }

  // background 當「設定編譯器」：所有原始 storage 值都經這裡正規化，
  // content / popup 不各自猜預設值；無效或舊模式值一律回到 pure。
  function compileSettings(raw) {
    const source = raw && typeof raw === 'object' ? raw : {};
    return {
      mode: isValidMode(source.mode) ? source.mode : DEFAULT_MODE,
    };
  }

  // -------------------------------------------------------------------------
  // 路徑 / URL
  // -------------------------------------------------------------------------

  function normalizePath(pathname) {
    const clean = String(pathname || '/').replace(/\/+$/, '');
    return clean || '/';
  }

  function isHomePath(pathname) {
    const path = normalizePath(pathname).toLowerCase();
    // Only "For You" home. /following is intentionally excluded.
    return path === '/' || path === '/for_you' || path === '/global';
  }

  function isThreadsHost(hostname) {
    return /(^|\.)threads\.(com|net)$/i.test(String(hostname || ''));
  }

  function isThreadsGraphQL(url) {
    if (!url || !isThreadsHost(url.hostname)) return false;
    const path = url.pathname;
    return path === '/api/graphql' ||
      path === '/graphql/query' ||
      path === '/graphql' ||
      path.startsWith('/api/graphql/');
  }

  // -------------------------------------------------------------------------
  // 模式決策（純函數，可單元測試）
  // -------------------------------------------------------------------------

  // 這次載入/進入首頁是否要「潔淨處理」：只有純淨模式。
  function decideCleanThisLoad(mode) {
    return mode === 'pure';
  }

  // -------------------------------------------------------------------------
  // GraphQL 請求分類（v1 邏輯原樣搬移，行為不退步）
  // -------------------------------------------------------------------------

  const KNOWN_FEED_OPERATIONS = new Set([
    'BarcelonaFeedQuery',
    'BarcelonaFeedPaginationQuery',
    'BarcelonaFeedDirectQuery',
    'BarcelonaFeedPaginationDirectQuery',
    'BarcelonaHomeFeedQuery',
    'BarcelonaHomeFeedPaginationQuery',
    'BarcelonaForYouFeedQuery',
    'BarcelonaFeedTimelineQuery',
    'BarcelonaLoggedOutFeedContainerQuery',
    'BarcelonaLoggedOutFeedPaginationQuery',
  ]);

  const NON_FEED_OPERATION_RE = /(Feedback|FeedKeyCommands|ActivityFeed|CustomFeed|RelatedPost|ExploreFeed|Suggested|Notification|Profile|PostPage|Reply|Search|Composer|Dialog|Viewer|Experiment|Mutation|Delete|Edit|Create|Mark|Users|Follow|Like|Repost|Share|Settings|Insights|Saved|Archive)/i;

  function headerValue(headers, name) {
    if (!headers) return '';
    const wanted = String(name).toLowerCase();
    if (typeof headers.get === 'function') {
      const value = headers.get(wanted);
      if (value != null) return value;
    }
    for (const [key, value] of Object.entries(headers)) {
      if (String(key).toLowerCase() === wanted) return value == null ? '' : String(value);
    }
    return '';
  }

  function headersToObject(headers) {
    const out = {};
    if (!headers) return out;
    try {
      if (typeof headers.forEach === 'function') {
        headers.forEach((value, key) => { out[String(key).toLowerCase()] = String(value); });
        return out;
      }
      for (const [key, value] of Object.entries(headers)) {
        out[String(key).toLowerCase()] = String(value);
      }
    } catch (_) {
      // ignore malformed headers
    }
    return out;
  }

  function isHomeFeedQuery(operationName, variables, headers) {
    const name = String(operationName || '');
    const root = headerValue(headers, 'x-root-field-name');
    const variant = variables && typeof variables === 'object' ? variables.variant : undefined;

    // 絕不碰「追蹤中」時間軸。
    if (variant === 'following') return false;

    // 未登入 / 公域首頁的查詢（公域流查詢）。
    if (/LoggedOutFeed/i.test(name) || /xdt_threads_logged_out_feed/i.test(root)) {
      return !/Related/i.test(name);
    }

    if (NON_FEED_OPERATION_RE.test(name)) return false;
    if (KNOWN_FEED_OPERATIONS.has(name)) return true;

    if (name && /(Feed|ForYou|Home|Timeline)/i.test(name) && /(Query|Timeline)/i.test(name)) {
      if (variant === undefined || variant === null || variant === 'for_you' || variant === 'global') {
        return true;
      }
    }

    if (/feed__text_post_app_timeline__connection/i.test(root) && variant !== 'following') {
      return true;
    }

    if (variables && variables.data && /text_post_feed_threads/i.test(String(variables.data.pagination_source || ''))) {
      return true;
    }

    return false;
  }

  function readGraphQLFields(fields, headers) {
    const operationName = (fields && fields.get && fields.get('fb_api_req_friendly_name')) ||
      headerValue(headers, 'x-fb-friendly-name') || '';
    const variablesRaw = fields && fields.get ? fields.get('variables') : '';
    let variables = null;
    if (variablesRaw) {
      try {
        variables = JSON.parse(variablesRaw);
      } catch (_) {
        variables = null;
      }
    }
    return { operationName, variables };
  }

  function parseGraphQLResponse(text) {
    let raw = String(text == null ? '' : text).trim();
    if (!raw) return null;
    if (raw.startsWith('for (;;);')) raw = raw.slice(9).trim();
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function findFeedConnection(json) {
    const data = json && json.data;
    if (!data || typeof data !== 'object') return null;
    if (data.feedData && typeof data.feedData === 'object' && Array.isArray(data.feedData.edges)) {
      return data.feedData;
    }
    for (const value of Object.values(data)) {
      if (value && typeof value === 'object' && Array.isArray(value.edges)) return value;
    }
    return null;
  }

  function hasFeedData(json) {
    if (!json) return false;
    if (json.error) return false;
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      const critical = json.errors.some((error) => !error || error.severity === 'CRITICAL' || error.code);
      if (critical) return false;
    }
    return !!findFeedConnection(json);
  }

  // -------------------------------------------------------------------------
  // 公域流正規化（v1 simplify* 原樣搬移）
  // -------------------------------------------------------------------------

  function safeUrl(value, base) {
    if (!value || typeof value !== 'string') return '';
    try {
      const url = new URL(value, base || 'https://www.threads.com/');
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
      return url.href;
    } catch (_) {
      return '';
    }
  }

  function numberOrNull(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  function pickImage(candidates) {
    if (!Array.isArray(candidates)) return '';
    const usable = candidates
      .filter((candidate) => candidate && typeof candidate.url === 'string')
      .map((candidate) => ({
        url: candidate.url,
        width: Number(candidate.width) || 0,
        height: Number(candidate.height) || 0,
      }));
    if (!usable.length) return '';
    const target = 720;
    usable.sort((a, b) => Math.abs((a.width || target) - target) - Math.abs((b.width || target) - target));
    return safeUrl(usable[0].url);
  }

  function extractMedia(post) {
    if (!post || typeof post !== 'object') return null;
    const type = Number(post.media_type);
    const carousel = Array.isArray(post.carousel_media) ? post.carousel_media : null;

    if (carousel && carousel.length) {
      const first = carousel[0] || {};
      const image = pickImage(first.image_versions2 && first.image_versions2.candidates) ||
        pickImage(post.image_versions2 && post.image_versions2.candidates);
      if (!image) return null;
      return {
        kind: carousel.length > 1 ? 'carousel' : (first.media_type === 2 ? 'video' : 'image'),
        imageUrl: image,
        count: carousel.length,
        isVideo: first.media_type === 2 || !!(first.video_versions && first.video_versions.length),
      };
    }

    // media_type: 1 photo, 2 video, 8 carousel, 19 text-only.
    if ((type === 1 || type === 2) && post.image_versions2 && Array.isArray(post.image_versions2.candidates)) {
      const image = pickImage(post.image_versions2.candidates);
      if (!image) return null;
      return {
        kind: type === 2 ? 'video' : 'image',
        imageUrl: image,
        count: 1,
        isVideo: type === 2,
      };
    }

    return null;
  }

  function buildPermalink(post, user) {
    const candidates = [post.canonical_url, post.permalink];
    for (const candidate of candidates) {
      const safe = safeUrl(candidate);
      if (safe) return safe;
    }
    const username = user && user.username;
    const code = post && post.code;
    if (username && code) {
      return `https://www.threads.com/@${encodeURIComponent(username)}/post/${encodeURIComponent(code)}`;
    }
    return '';
  }

  function simplifyPost(post) {
    if (!post || typeof post !== 'object') return null;
    const user = post.user && typeof post.user === 'object' ? post.user : {};
    const info = post.text_post_app_info && typeof post.text_post_app_info === 'object' ? post.text_post_app_info : {};
    const username = typeof user.username === 'string' ? user.username : '';
    const fullName = typeof user.full_name === 'string' && user.full_name ? user.full_name : (username || 'Threads 使用者');
    const captionText = post.caption && typeof post.caption.text === 'string' ? post.caption.text : '';

    return {
      id: post.pk != null ? String(post.pk) : (post.id != null ? String(post.id) : null),
      code: typeof post.code === 'string' ? post.code : null,
      text: captionText,
      takenAt: numberOrNull(post.taken_at),
      likeCount: numberOrNull(post.like_count),
      replyCount: numberOrNull(info.direct_reply_count),
      repostCount: numberOrNull(info.repost_count),
      quoteCount: numberOrNull(info.quote_count),
      isReply: !!info.is_reply,
      author: {
        username,
        fullName,
        avatar: safeUrl(user.profile_pic_url),
        verified: !!user.is_verified,
      },
      media: extractMedia(post),
      permalink: buildPermalink(post, user),
    };
  }

  function simplifyFeed(connection) {
    const edges = Array.isArray(connection && connection.edges) ? connection.edges : [];
    const threads = [];

    for (const edge of edges) {
      if (!edge || typeof edge !== 'object') continue;
      const rawThread = edge.text_post_app_thread || edge.node || edge.thread || null;
      if (!rawThread) continue;
      const rawItems = Array.isArray(rawThread.thread_items) ? rawThread.thread_items : [];
      const items = [];
      for (const item of rawItems.slice(0, 4)) {
        if (!item || typeof item !== 'object') continue;
        const simplified = simplifyPost(item.post);
        if (simplified) items.push(simplified);
      }
      if (!items.length) continue;

      threads.push({
        id: rawThread.id != null ? String(rawThread.id) : (items[0].id || items[0].code || ''),
        items,
        cursor: typeof edge.cursor === 'string' ? edge.cursor : null,
      });
    }

    const pageInfo = connection && connection.page_info && typeof connection.page_info === 'object' ? connection.page_info : {};
    return {
      posts: threads,
      pageInfo: {
        endCursor: typeof pageInfo.end_cursor === 'string' ? pageInfo.end_cursor : null,
        hasNextPage: !!pageInfo.has_next_page,
      },
    };
  }

  const api = {
    CHANNEL,
    VERSION,
    VALID_MODES,
    LEGACY_MODES,
    DEFAULT_MODE,
    isValidMode,
    compileSettings,
    normalizePath,
    isHomePath,
    isThreadsHost,
    isThreadsGraphQL,
    decideCleanThisLoad,
    headerValue,
    headersToObject,
    isHomeFeedQuery,
    readGraphQLFields,
    parseGraphQLResponse,
    findFeedConnection,
    hasFeedData,
    safeUrl,
    numberOrNull,
    simplifyPost,
    simplifyFeed,
  };

  globalThis.TTCore = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();

/* ===== js/content/state.js ===== */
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

/* ===== js/content/render.js ===== */
/*
 * TabulaThreads content — render.js
 * 覆蓋層內的卡片渲染與狀態畫面。所有動態文字以 textContent / 文字節點
 * 插入；innerHTML 只用於固定 SVG 圖示（C.ICONS），不含網路字串（v1 保留）。
 * 依賴：js/content/state.js；requestPage/openNativeOnce 由 feed-client.js /
 * overlay.js 註冊到 C 上，執行期才呼叫。
 */
(() => {
  'use strict';
  const C = globalThis.__TT_CONTENT__;
  if (!C || C.alreadyInstalled) return;

// -------------------------------------------------------------------------
// Feed UI states
// -------------------------------------------------------------------------

function makeEl(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function makeButton(label, className, onClick) {
  const button = makeEl('button', className, label);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function buildCenterState({ spinner, title, description, buttons }) {
  const wrap = makeEl('div', 'center-state');
  if (spinner) {
    const spin = makeEl('div', 'spinner');
    spin.setAttribute('aria-hidden', 'true');
    wrap.append(spin);
  }
  if (title) wrap.append(makeEl('div', 'state-title', title));
  if (description) wrap.append(makeEl('p', 'state-desc', description));
  if (buttons && buttons.length) {
    const actions = makeEl('div', 'state-actions');
    for (const button of buttons) {
      actions.append(makeButton(button.label, button.className || 'btn-ghost', button.onClick));
    }
    wrap.append(actions);
  }
  return wrap;
}

function showInitialLoading() {
  if (!C.overlay) return;
  const wrap = buildCenterState({
    spinner: true,
    title: '正在取得匿名模式…',
    description: '以未登入身份向 Threads 請求公開推薦，這個請求不會帶上你的帳號 Cookie。',
  });
  C.overlay.els.feed.replaceChildren(wrap);
  C.overlay.els.footer.textContent = '正在取得匿名模式…';
}

function buildErrorState(message) {
  return buildCenterState({
    spinner: false,
    title: '無法取得匿名版',
    description: `${message} Threads 可能更新了查詢識別碼；你仍然可以回到原版首頁，登入與互動都不受影響。`,
    buttons: [
      { label: '再試一次', className: 'btn-primary', onClick: () => C.requestPage(null, { reset: true }) },
      { label: '查看原版首頁', className: 'btn-ghost', onClick: () => C.openNativeOnce() },
    ],
  });
}

function buildEmptyState() {
  return buildCenterState({
    spinner: false,
    title: '目前沒有新的公開貼文',
    description: 'Threads 的公開流這次沒有回傳內容。換一批試試看。',
    buttons: [
      { label: '換一批', className: 'btn-primary', onClick: () => C.requestPage(null, { reset: true }) },
      { label: '查看原版首頁', className: 'btn-ghost', onClick: () => C.openNativeOnce() },
    ],
  });
}

function removeLoadMore() {
  if (!C.overlay) return;
  const existing = C.overlay.els.feed.querySelector('.load-more');
  if (existing) existing.remove();
}

function showLoadMore(message, options) {
  if (!C.overlay) return;
  removeLoadMore();
  const box = makeEl('div', 'load-more');
  const row = makeEl('div', 'load-more-row');
  if (!options) {
    const spin = makeEl('div', 'spinner small');
    spin.setAttribute('aria-hidden', 'true');
    row.append(spin);
  }
  row.append(makeEl('span', null, message));
  box.append(row);
  if (options && options.buttonLabel && typeof options.onClick === 'function') {
    box.append(makeButton(options.buttonLabel, 'load-more-btn', options.onClick));
  }
  C.overlay.els.feed.append(box);
}

// -------------------------------------------------------------------------
// Client-side feed shape validation & rendering
// -------------------------------------------------------------------------

function asString(value) {
  return typeof value === 'string' ? value : '';
}

function asNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function safeHttpUrl(value) {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value, location.origin);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
    return url.href;
  } catch (_) {
    return '';
  }
}

function normalizeClientFeed(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const posts = [];
  const rawPosts = Array.isArray(source.posts) ? source.posts : [];
  for (const rawThread of rawPosts) {
    if (!rawThread || typeof rawThread !== 'object') continue;
    const items = [];
    const rawItems = Array.isArray(rawThread.items) ? rawThread.items : [];
    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const author = rawItem.author && typeof rawItem.author === 'object' ? rawItem.author : {};
      const media = rawItem.media && typeof rawItem.media === 'object' ? rawItem.media : null;
      const item = {
        id: asString(rawItem.id) || null,
        code: asString(rawItem.code) || null,
        text: asString(rawItem.text),
        takenAt: asNumber(rawItem.takenAt),
        likeCount: asNumber(rawItem.likeCount),
        replyCount: asNumber(rawItem.replyCount),
        repostCount: asNumber(rawItem.repostCount),
        quoteCount: asNumber(rawItem.quoteCount),
        isReply: !!rawItem.isReply,
        author: {
          username: asString(author.username),
          fullName: asString(author.fullName) || asString(author.username) || 'Threads 使用者',
          avatar: safeHttpUrl(author.avatar),
          verified: !!author.verified,
        },
        media: null,
        permalink: safeHttpUrl(rawItem.permalink),
      };
      if (media) {
        const imageUrl = safeHttpUrl(media.imageUrl);
        if (imageUrl) {
          item.media = {
            kind: asString(media.kind),
            imageUrl,
            count: asNumber(media.count) || 1,
            isVideo: !!media.isVideo,
          };
        }
      }
      items.push(item);
    }
    if (!items.length) continue;
    posts.push({
      id: asString(rawThread.id) || items[0].id || items[0].code || '',
      items,
    });
  }

  const rawPageInfo = source.pageInfo && typeof source.pageInfo === 'object' ? source.pageInfo : {};
  return {
    posts,
    pageInfo: {
      endCursor: asString(rawPageInfo.endCursor) || null,
      hasNextPage: !!rawPageInfo.hasNextPage,
    },
  };
}

function threadKey(thread) {
  if (!thread) return '';
  if (thread.id) return `thread:${thread.id}`;
  const first = thread.items && thread.items[0];
  if (first && first.id) return `post:${first.id}`;
  if (first && first.code) return `code:${first.code}`;
  return '';
}

const compactNumber = new Intl.NumberFormat('zh-Hant', { notation: 'compact', maximumFractionDigits: 1 });
const fullNumber = new Intl.NumberFormat('zh-Hant');

function formatCount(value) {
  if (value == null) return '';
  if (value >= 10000) return compactNumber.format(value);
  return fullNumber.format(value);
}

function formatTime(unixSeconds) {
  if (!unixSeconds) return '';
  const timestamp = unixSeconds * 1000;
  const difference = Date.now() - timestamp;
  if (!Number.isFinite(difference)) return '';
  if (difference >= 0) {
    if (difference < 60 * 1000) return '剛剛';
    if (difference < 60 * 60 * 1000) return `${Math.floor(difference / 60000)} 分鐘`;
    if (difference < 24 * 60 * 60 * 1000) return `${Math.floor(difference / 3600000)} 小時`;
    if (difference < 7 * 24 * 60 * 60 * 1000) return `${Math.floor(difference / 86400000)} 天`;
  }
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  const options = { month: 'short', day: 'numeric' };
  if (date.getFullYear() !== new Date().getFullYear()) options.year = 'numeric';
  try {
    return date.toLocaleDateString('zh-Hant', options);
  } catch (_) {
    return date.toLocaleDateString();
  }
}

function profileUrl(username) {
  if (!username) return '';
  return `https://www.threads.com/@${encodeURIComponent(username)}`;
}

function applyExternalLink(anchor, href) {
  if (!href) return false;
  anchor.href = href;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return true;
}

function appendRichText(parent, text) {
  if (!text) return;
  const tokenRe = /(https?:\/\/[^\s<>"']+)|((?:^|(?<=\s))@[A-Za-z0-9._]{1,64})/g;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parent.append(document.createTextNode(text.slice(lastIndex, match.index)));
    }

    if (match[1]) {
      let url = match[1];
      let trailing = '';
      while (/[.,;:!?)\]}，。；：！？）】》]$/.test(url)) {
        trailing = url.slice(-1) + trailing;
        url = url.slice(0, -1);
      }
      if (url) {
        const link = document.createElement('a');
        if (applyExternalLink(link, url)) {
          link.textContent = url;
          parent.append(link);
        } else {
          parent.append(document.createTextNode(url));
        }
      }
      if (trailing) parent.append(document.createTextNode(trailing));
    } else if (match[2]) {
      const handle = match[2].slice(1);
      const link = document.createElement('a');
      if (applyExternalLink(link, profileUrl(handle))) {
        link.textContent = `@${handle}`;
        parent.append(link);
      } else {
        parent.append(document.createTextNode(match[2]));
      }
    }

    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < text.length) {
    parent.append(document.createTextNode(text.slice(lastIndex)));
  }
}

function createAvatar(author) {
  const wrap = document.createElement('a');
  wrap.className = 'avatar-wrap';
  wrap.setAttribute('aria-label', `開啟 ${author.fullName || author.username || '使用者'} 的個人檔案`);
  const href = profileUrl(author.username);
  if (href) applyExternalLink(wrap, href);

  const fallback = () => {
    const initial = (author.fullName || author.username || '?').trim().charAt(0).toUpperCase() || '?';
    const node = makeEl('div', 'avatar-fallback', initial);
    node.setAttribute('aria-hidden', 'true');
    return node;
  };

  if (author.avatar) {
    const image = document.createElement('img');
    image.className = 'avatar';
    image.src = author.avatar;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      image.replaceWith(fallback());
    }, { once: true });
    wrap.append(image);
  } else {
    wrap.append(fallback());
  }
  return wrap;
}

function createMedia(item, permalink) {
  const media = item.media;
  if (!media || !media.imageUrl) return null;
  const wrap = document.createElement(permalink ? 'a' : 'div');
  wrap.className = 'media-wrap';
  if (permalink) {
    applyExternalLink(wrap, permalink);
    wrap.setAttribute('aria-label', '在 Threads 查看媒體');
  }

  const image = document.createElement('img');
  image.src = media.imageUrl;
  image.alt = item.text ? item.text.slice(0, 160) : '貼文媒體';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => {
    wrap.remove();
  }, { once: true });
  wrap.append(image);

  let badgeText = '';
  if (media.isVideo) badgeText = '影片';
  else if (media.kind === 'carousel' && media.count > 1) badgeText = `共 ${media.count} 張`;
  if (badgeText) {
    const badge = makeEl('span', 'media-badge');
    const icon = document.createElement('span');
    icon.innerHTML = media.isVideo ? C.ICONS.play : C.ICONS.photo;
    badge.append(icon, document.createTextNode(badgeText));
    wrap.append(badge);
  }
  return wrap;
}

function createAction(iconName, count, label, href) {
  const anchor = document.createElement(href ? 'a' : 'span');
  anchor.className = 'action';
  if (href) applyExternalLink(anchor, href);
  anchor.setAttribute('aria-label', label);
  anchor.title = label;

  const icon = document.createElement('span');
  icon.className = 'icon';
  icon.innerHTML = C.ICONS[iconName] || '';
  anchor.append(icon);

  if (count != null) anchor.append(document.createTextNode(formatCount(count)));
  return anchor;
}

function buildPostPart(item, fallbackPermalink) {
  const part = makeEl('div', 'thread-part');
  const permalink = item.permalink || fallbackPermalink;
  const head = makeEl('div', 'post-head');
  const author = item.author || {};

  head.append(createAvatar(author));

  const who = makeEl('div', 'who');
  const whoLine = makeEl('div', 'who-line');

  const name = makeEl('a', 'name', author.fullName || author.username || 'Threads 使用者');
  const profileHref = profileUrl(author.username);
  if (profileHref) applyExternalLink(name, profileHref);
  whoLine.append(name);

  if (author.verified) {
    const verified = makeEl('span', 'verified', '✓');
    verified.title = '已驗證帳號';
    verified.setAttribute('aria-label', '已驗證帳號');
    whoLine.append(verified);
  }

  if (author.username) {
    whoLine.append(makeEl('span', 'handle', `@${author.username}`));
  }
  who.append(whoLine);
  if (item.takenAt) {
    const metaLine = makeEl('div', 'meta-line', formatTime(item.takenAt));
    who.append(metaLine);
  }
  head.append(who);
  part.append(head);

  const body = makeEl('div', 'post-body');
  if (item.text) {
    const text = makeEl('p', 'post-text');
    appendRichText(text, item.text);
    body.append(text);
  }

  const media = createMedia(item, permalink);
  if (media) body.append(media);

  const actions = makeEl('div', 'post-actions');
  actions.append(createAction('heart', item.likeCount, '在 Threads 上按讚', permalink));
  actions.append(createAction('comment', item.replyCount, '在 Threads 上回覆', permalink));
  actions.append(createAction('repost', item.repostCount, '在 Threads 上轉發', permalink));
  actions.append(makeEl('span', 'flex-spacer'));

  if (permalink) {
    const open = makeEl('a', 'action permalink', '查看貼文');
    applyExternalLink(open, permalink);
    actions.append(open);
  }
  body.append(actions);
  part.append(body);

  return part;
}

function buildPostCard(thread) {
  if (!thread || !Array.isArray(thread.items) || thread.items.length === 0) return null;
  const card = makeEl('article', 'post');
  card.setAttribute('role', 'article');
  const fallbackPermalink = thread.items[0].permalink || '';

  for (const item of thread.items) {
    card.append(buildPostPart(item, fallbackPermalink));
  }

  if (fallbackPermalink) {
    card.style.cursor = 'pointer';
    card.title = '在 Threads 開啟貼文';
    card.addEventListener('click', (event) => {
      if (event.target && event.target.closest && event.target.closest('a, button')) return;
      window.open(fallbackPermalink, '_blank', 'noopener,noreferrer');
    });
  }
  return card;
}

  Object.assign(C, {
    makeEl, makeButton, buildCenterState, showInitialLoading, buildErrorState,
    buildEmptyState, removeLoadMore, showLoadMore, normalizeClientFeed,
    threadKey, buildPostCard,
  });
})();

/* ===== js/content/overlay.js ===== */
/*
 * TabulaThreads content — overlay.js
 * Shadow DOM 覆蓋層外殼（CSS + 骨架 + 開/關/拆除）。
 * 純淨模式開啟時顯示覆蓋層，個性模式不干預。
 */
(() => {
  'use strict';
  const C = globalThis.__TT_CONTENT__;
  if (!C || C.alreadyInstalled) return;

// -------------------------------------------------------------------------
// Overlay shell
// -------------------------------------------------------------------------

const OVERLAY_CSS = `
:host { all: initial; }
:host([hidden]) { display: none !important; }
*, *::before, *::after { box-sizing: border-box; }
.overlay {
--tt-panel: #ffffff;
--tt-text: #0f1419;
--tt-sub: #536471;
--tt-line: #e8eef0;
--tt-soft: #f5f8f8;
--tt-soft-2: #edf2f2;
--tt-mint: #0ea472;
--tt-mint-strong: #059669;
--tt-mint-soft: rgba(14, 164, 114, .09);
--tt-mint-line: rgba(14, 164, 114, .26);
--tt-link: #1d4ed8;
--tt-shadow: 0 30px 80px rgba(2, 12, 20, .38), 0 2px 8px rgba(2, 12, 20, .1);
position: fixed;
inset: 0;
z-index: 2147483647;
display: flex;
align-items: center;
justify-content: center;
padding: 20px;
background: rgba(7, 12, 16, .58);
-webkit-backdrop-filter: blur(12px);
backdrop-filter: blur(12px);
color: var(--tt-text);
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang TC", "PingFang SC", "Microsoft JhengHei", sans-serif;
font-size: 14px;
line-height: 1.45;
text-align: left;
letter-spacing: normal;
}
@media (prefers-color-scheme: dark) {
.overlay {
  --tt-panel: #0f151c;
  --tt-text: #eef3f6;
  --tt-sub: #95a6b3;
  --tt-line: #1e2b35;
  --tt-soft: #141d25;
  --tt-soft-2: #1a2530;
  --tt-mint: #35d39a;
  --tt-mint-strong: #6ee7b7;
  --tt-mint-soft: rgba(53, 211, 154, .11);
  --tt-mint-line: rgba(53, 211, 154, .28);
  --tt-link: #7cb7ff;
  --tt-shadow: 0 30px 90px rgba(0, 0, 0, .6), 0 2px 10px rgba(0, 0, 0, .35);
}
}
.overlay button { font: inherit; }
.panel {
width: min(720px, 100%);
height: min(90vh, 940px);
max-height: 100%;
display: flex;
flex-direction: column;
overflow: hidden;
background: var(--tt-panel);
border: 1px solid var(--tt-line);
border-radius: 26px;
box-shadow: var(--tt-shadow);
animation: tt-rise .24s cubic-bezier(.2, .85, .25, 1);
outline: none;
}
@keyframes tt-rise {
from { opacity: 0; transform: translateY(14px) scale(.985); }
to { opacity: 1; transform: none; }
}
@keyframes tt-spin { to { transform: rotate(360deg); } }
.topbar {
display: flex;
align-items: center;
justify-content: space-between;
gap: 12px;
padding: 17px 18px 15px 20px;
border-bottom: 1px solid var(--tt-line);
flex: 0 0 auto;
}
.brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.logo {
width: 42px;
height: 42px;
border-radius: 13px;
display: block;
flex: 0 0 auto;
box-shadow: 0 6px 18px rgba(14, 164, 114, .22);
}
.titles { min-width: 0; }
.title-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
h1 { margin: 0; font-size: 17px; line-height: 1.2; font-weight: 800; letter-spacing: .2px; }
.pill {
display: inline-flex;
align-items: center;
padding: 3px 8px;
border-radius: 999px;
border: 1px solid var(--tt-mint-line);
background: var(--tt-mint-soft);
color: var(--tt-mint-strong);
font-size: 10px;
font-weight: 700;
letter-spacing: .3px;
white-space: nowrap;
}
.subtitle { margin: 4px 0 0; color: var(--tt-sub); font-size: 11.5px; line-height: 1.35; }
.top-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.icon-btn {
width: 36px;
height: 36px;
border-radius: 999px;
border: 1px solid var(--tt-line);
background: transparent;
color: var(--tt-sub);
display: inline-grid;
place-items: center;
cursor: pointer;
transition: color .15s ease, background .15s ease, border-color .15s ease;
}
.icon-btn:hover { color: var(--tt-mint-strong); background: var(--tt-mint-soft); border-color: var(--tt-mint-line); }
.icon-btn:disabled { opacity: .55; cursor: default; }
.icon-btn svg { width: 17px; height: 17px; display: block; }
.icon-btn.spinning svg { animation: tt-spin .85s linear infinite; }
.native-btn {
padding: 8px 12px;
border-radius: 999px;
border: 1px solid var(--tt-line);
background: transparent;
color: var(--tt-sub);
font-size: 12px;
font-weight: 600;
white-space: nowrap;
cursor: pointer;
transition: color .15s ease, background .15s ease, border-color .15s ease;
}
.native-btn:hover { color: var(--tt-text); background: var(--tt-soft); border-color: var(--tt-soft-2); }
.feed {
flex: 1 1 auto;
min-height: 0;
overflow-y: auto;
overscroll-behavior: contain;
scrollbar-width: thin;
scrollbar-color: rgba(128, 128, 128, .35) transparent;
background: var(--tt-panel);
outline: none;
}
.feed::-webkit-scrollbar { width: 10px; }
.feed::-webkit-scrollbar-thumb { background: rgba(128, 128, 128, .35); border-radius: 999px; border: 3px solid var(--tt-panel); }
.feed::-webkit-scrollbar-track { background: transparent; }
.post {
padding: 17px 20px 11px;
border-bottom: 1px solid var(--tt-line);
transition: background .15s ease;
}
.post:hover { background: var(--tt-soft); }
.thread-part + .thread-part { margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--tt-line); }
.post-head { display: flex; align-items: flex-start; gap: 10px; }
.avatar-wrap { display: block; flex: 0 0 auto; text-decoration: none; }
.avatar { display: block; width: 42px; height: 42px; border-radius: 50%; object-fit: cover; background: var(--tt-soft-2); }
.avatar-fallback {
display: grid;
place-items: center;
width: 42px;
height: 42px;
border-radius: 50%;
border: 1px solid var(--tt-mint-line);
background: var(--tt-mint-soft);
color: var(--tt-mint-strong);
font-size: 16px;
font-weight: 800;
line-height: 1;
}
.who { flex: 1 1 auto; min-width: 0; }
.who-line { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
.name {
max-width: 62%;
color: var(--tt-text);
font-size: 14px;
font-weight: 700;
text-decoration: none;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
}
.name:hover { text-decoration: underline; }
.verified {
display: inline-grid;
place-items: center;
width: 14px;
height: 14px;
border-radius: 50%;
background: var(--tt-mint);
color: #ffffff;
font-size: 10px;
font-weight: 800;
line-height: 1;
flex: 0 0 auto;
}
.handle {
max-width: 46%;
color: var(--tt-sub);
font-size: 12.5px;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
}
.meta-line { margin-top: 2px; color: var(--tt-sub); font-size: 11.5px; }
.post-body { margin: 9px 0 0 52px; }
.post-text {
margin: 0;
color: var(--tt-text);
font-size: 14.5px;
line-height: 1.58;
white-space: pre-wrap;
overflow-wrap: anywhere;
word-break: break-word;
}
.post-text a { color: var(--tt-link); text-decoration: none; }
.post-text a:hover { text-decoration: underline; }
.media-wrap {
position: relative;
display: block;
margin-top: 10px;
border-radius: 16px;
overflow: hidden;
border: 1px solid var(--tt-line);
background: var(--tt-soft-2);
text-decoration: none;
}
.media-wrap img { display: block; width: 100%; max-height: 430px; object-fit: cover; }
.media-badge {
position: absolute;
top: 10px;
right: 10px;
display: inline-flex;
align-items: center;
gap: 4px;
padding: 4px 9px;
border-radius: 999px;
background: rgba(8, 12, 16, .72);
color: #ffffff;
font-size: 11px;
font-weight: 700;
line-height: 1.2;
-webkit-backdrop-filter: blur(8px);
backdrop-filter: blur(8px);
}
.media-badge svg { width: 11px; height: 11px; display: block; }
.post-actions {
display: flex;
align-items: center;
gap: 2px;
flex-wrap: wrap;
margin-top: 10px;
margin-left: -8px;
}
.action {
display: inline-flex;
align-items: center;
gap: 5px;
padding: 6px 8px;
border-radius: 999px;
color: var(--tt-sub);
font-size: 12px;
line-height: 1.2;
text-decoration: none;
white-space: nowrap;
transition: color .15s ease, background .15s ease;
}
a.action:hover { color: var(--tt-mint-strong); background: var(--tt-mint-soft); }
.action .icon { display: inline-flex; width: 15px; height: 15px; }
.action svg { display: block; width: 15px; height: 15px; }
.action.permalink { margin-left: auto; padding-right: 2px; color: var(--tt-mint-strong); font-weight: 700; }
.flex-spacer { flex: 1 1 auto; }
.center-state {
min-height: 380px;
height: 100%;
display: flex;
flex-direction: column;
align-items: center;
justify-content: center;
gap: 12px;
padding: 44px 28px;
text-align: center;
}
.spinner {
width: 30px;
height: 30px;
flex: 0 0 auto;
border: 3px solid var(--tt-line);
border-top-color: var(--tt-mint);
border-radius: 50%;
animation: tt-spin .82s linear infinite;
}
.spinner.small { width: 18px; height: 18px; border-width: 2px; }
.state-title { margin: 2px 0 0; color: var(--tt-text); font-size: 15px; font-weight: 800; }
.state-desc { max-width: 430px; margin: 0; color: var(--tt-sub); font-size: 12.5px; line-height: 1.65; overflow-wrap: anywhere; }
.state-actions { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
.btn-primary, .btn-ghost {
padding: 9px 15px;
border-radius: 999px;
border: 1px solid transparent;
font-size: 12.5px;
font-weight: 700;
cursor: pointer;
transition: background .15s ease, border-color .15s ease, color .15s ease;
}
.btn-primary { background: var(--tt-mint); color: #ffffff; }
.btn-primary:hover { background: var(--tt-mint-strong); }
.btn-ghost { background: transparent; border-color: var(--tt-line); color: var(--tt-sub); }
.btn-ghost:hover { background: var(--tt-soft); color: var(--tt-text); }
.load-more {
display: flex;
flex-direction: column;
align-items: center;
gap: 8px;
padding: 16px 20px 20px;
color: var(--tt-sub);
font-size: 12px;
text-align: center;
}
.load-more-row { display: flex; align-items: center; gap: 8px; }
.load-more button {
padding: 7px 13px;
border-radius: 999px;
border: 1px solid var(--tt-line);
background: transparent;
color: var(--tt-mint-strong);
font-size: 12px;
font-weight: 700;
cursor: pointer;
}
.load-more button:hover { background: var(--tt-mint-soft); border-color: var(--tt-mint-line); }
.feed-footer {
display: flex;
align-items: center;
justify-content: space-between;
gap: 10px;
flex: 0 0 auto;
flex-wrap: wrap;
padding: 11px 20px;
border-top: 1px solid var(--tt-line);
background: var(--tt-panel);
color: var(--tt-sub);
font-size: 11px;
}
.footer-text { min-width: 0; }
.footer-brand { color: var(--tt-mint-strong); font-weight: 700; white-space: nowrap; }
@media (max-width: 620px) {
.overlay { padding: 0; }
.panel { width: 100%; height: 100%; max-height: none; border-radius: 0; border-left: 0; border-right: 0; }
.topbar { padding: 12px 14px; }
.logo { width: 34px; height: 34px; border-radius: 10px; }
h1 { font-size: 15px; }
.subtitle { display: none; }
.native-btn { padding: 7px 9px; font-size: 11px; }
.post { padding: 14px 14px 10px; }
.post-body { margin-left: 0; margin-top: 10px; }
.avatar, .avatar-fallback { width: 36px; height: 36px; }
.avatar-fallback { font-size: 14px; }
.feed-footer { padding: 9px 14px; }
.footer-brand { display: none; }
}
`;

function buildShellHtml() {
  return `
<style>${OVERLAY_CSS}</style>
<div class="overlay">
<section class="panel" role="dialog" aria-modal="true" aria-label="TabulaThread 初見 Thread 純淨首頁" tabindex="-1">
  <header class="topbar">
    <div class="brand">
      <img class="logo" src="${C.LOGO_URL}" alt="">
      <div class="titles">
        <div class="title-line"><h1>初見 Thread</h1><span class="pill" id="tt-pill">匿名推薦</span></div>
        <p class="subtitle" id="tt-subtitle">保持登入 · 只切換首頁推薦</p>
      </div>
    </div>
    <div class="top-actions">
      <button class="icon-btn" id="tt-refresh" type="button" aria-label="換一批" title="換一批">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/></svg>
      </button>
      <button class="native-btn" id="tt-native" type="button" title="重新載入並暫時顯示原版首頁">查看原版首頁</button>
    </div>
  </header>
  <div class="feed" id="tt-feed" tabindex="0" role="feed" aria-busy="false" aria-label="匿名推薦"></div>
  <footer class="feed-footer">
    <span class="footer-text" id="tt-footer-text">準備載入…</span>
    <span class="footer-brand">匿名取得 · 不帶帳號 Cookie</span>
  </footer>
</section>
</div>`;
}

function ensureOverlay() {
  if (C.overlay) return C.overlay;

  const host = document.createElement('div');
  host.id = 'tabula-threads-root';
  host.hidden = true;
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = buildShellHtml();
  document.documentElement.appendChild(host);

  const els = {
    panel: shadow.querySelector('.panel'),
    feed: shadow.querySelector('#tt-feed'),
    footer: shadow.querySelector('#tt-footer-text'),
    refresh: shadow.querySelector('#tt-refresh'),
    native: shadow.querySelector('#tt-native'),
    pill: shadow.querySelector('#tt-pill'),
    subtitle: shadow.querySelector('#tt-subtitle'),
  };

  els.refresh.addEventListener('click', () => {
    if (C.feed.loading) return;
    C.requestPage(null, { reset: true });
  });
  els.native.addEventListener('click', openNativeOnce);
  els.feed.addEventListener('scroll', () => C.onFeedScroll(), { passive: true });

  C.overlay = { host, shadow, els, open: false };
  return C.overlay;
}

function openOverlayAndLoad() {
  if (!C.state.home || !C.state.effectiveClean) return;
  const ensured = ensureOverlay();
  const wasOpen = ensured.open;

  ensured.host.hidden = false;
  ensured.open = true;
  C.overlayOpen = true;

  if (!wasOpen) {
    // Fresh opening: reset feed state and fetch. If a previous request is
    // still in flight from a hidden overlay, cancel it first.
    if (C.feed.loading) {
      C.cancelPendingRequests();
      C.feed.loading = false;
    }
    C.requestPage(null, { reset: true });
  } else if (!C.feed.loading && !C.feed.loaded) {
    C.requestPage(null, { reset: true });
  }
}

function hideOverlay() {
  if (!C.overlay) return;
  C.overlay.host.hidden = true;
  C.overlay.open = false;
  C.overlayOpen = false;
}

function tearDownOverlay() {
  C.cancelPendingRequests();
  if (C.overlay) {
    try { C.overlay.host.remove(); } catch (_) { /* ignore */ }
  }
  C.overlay = null;
  C.overlayOpen = false;
  C.resetFeedState();
}

function openNativeOnce() {
  try {
    sessionStorage.setItem(C.SKIP_ONCE_KEY, '1');
  } catch (_) { /* ignore */ }
  location.reload();
}

  Object.assign(C, {
    ensureOverlay, openOverlayAndLoad, hideOverlay, tearDownOverlay, openNativeOnce,
  });
})();

/* ===== js/content/feed-client.js ===== */
/*
 * TabulaThreads content — feed-client.js
 * 公域流請求狀態機：向 MAIN world 要資料（TT_FETCH_GLOBAL）、逾時/重送、
 * 去重、分頁與 footer 狀態。渲染交給 render.js。
 */
(() => {
  'use strict';
  const C = globalThis.__TT_CONTENT__;
  if (!C || C.alreadyInstalled) return;

// -------------------------------------------------------------------------
// Feed fetching / state
// -------------------------------------------------------------------------

function resetFeedState() {
  C.feed.posts = [];
  C.feed.seen = new Set();
  C.feed.cursor = null;
  C.feed.hasNext = false;
  C.feed.loaded = false;
  C.feed.loading = false;
  C.feed.error = null;
  C.feed.requestSeq += 1;
  C.feed.currentRequestId = null;
}

function cancelPendingRequests() {
  for (const pending of C.pendingRequests.values()) {
    if (pending && pending.timer) globalThis.clearTimeout(pending.timer);
    if (pending && pending.retryTimer) globalThis.clearTimeout(pending.retryTimer);
  }
  C.pendingRequests.clear();
  C.feed.currentRequestId = null;
  C.feed.loading = false;
}

function requestPage(cursor, { reset }) {
  if (!C.overlay) return;
  if (C.feed.loading) return;

  const isReset = !!reset;
  if (isReset) {
    // Drop any stale in-flight marker before starting a new first page.
    cancelPendingRequests();
    C.feed.posts = [];
    C.feed.seen = new Set();
    C.feed.cursor = null;
    C.feed.hasNext = false;
    C.feed.loaded = false;
    C.feed.error = null;
    C.feed.requestSeq += 1;
    C.feed.currentRequestId = null;
    C.overlay.els.feed.replaceChildren();
    C.overlay.els.feed.scrollTop = 0;
    C.showInitialLoading();
  } else {
    if (!C.feed.loaded || !C.feed.hasNext || !C.feed.cursor) return;
    C.removeLoadMore();
    C.showLoadMore('正在載入更多…');
  }

  C.feed.loading = true;
  C.overlay.els.feed.setAttribute('aria-busy', 'true');
  C.overlay.els.refresh.disabled = true;
  C.overlay.els.refresh.classList.add('spinning');
  updateFooter();

  const requestId = ++C.feed.requestSeq;
  C.feed.currentRequestId = requestId;
  const pending = { reset: isReset, timer: null, retryTimer: null, acked: false, cursor: cursor || null };
  pending.timer = globalThis.setTimeout(() => {
    if (!C.pendingRequests.has(requestId)) return;
    // Treat a missing response as an error so the UI never spins forever.
    handleFeedResponse({
      requestId,
      ok: false,
      error: '等待 Threads 回應超時，請再試一次。',
    });
  }, 16000);
  // The page-side listener may not have been installed yet when the first
  // C.overlay opens. content-main acknowledges every request; resend once if
  // that acknowledgement never arrives.
  pending.retryTimer = globalThis.setTimeout(() => {
    if (!C.pendingRequests.has(requestId) || pending.acked) return;
    C.postToPage('TT_FETCH_GLOBAL', { requestId, cursor: cursor || null });
  }, 700);
  C.pendingRequests.set(requestId, pending);

  C.postToPage('TT_FETCH_GLOBAL', { requestId, cursor: cursor || null });
}

function onFetchAck(data) {
  const requestId = data && data.requestId;
  if (requestId == null) return;
  const pending = C.pendingRequests.get(requestId);
  if (!pending) return;
  pending.acked = true;
  if (pending.retryTimer) {
    globalThis.clearTimeout(pending.retryTimer);
    pending.retryTimer = null;
  }
}

function handleFeedResponse(data) {
  const requestId = data && data.requestId;
  if (requestId == null) return;
  const pending = C.pendingRequests.get(requestId);
  if (!pending) return;
  C.pendingRequests.delete(requestId);
  if (pending.timer) globalThis.clearTimeout(pending.timer);
  if (pending.retryTimer) globalThis.clearTimeout(pending.retryTimer);

  if (!C.overlay) return;
  if (requestId !== C.feed.currentRequestId) return;

  C.feed.loading = false;
  C.feed.currentRequestId = null;
  C.overlay.els.feed.setAttribute('aria-busy', 'false');
  C.overlay.els.refresh.disabled = false;
  C.overlay.els.refresh.classList.remove('spinning');

  if (!data.ok) {
    onFeedError(String(data.error || '取得匿名版失敗。'));
    return;
  }

  const nextFeed = C.normalizeClientFeed(data.feed);
  const wasReset = !!pending.reset;
  C.removeLoadMore();

  if (wasReset) {
    C.overlay.els.feed.replaceChildren();
    C.overlay.els.feed.scrollTop = 0;
    C.feed.posts = [];
    C.feed.seen = new Set();
  }

  let added = 0;
  for (const thread of nextFeed.posts) {
    const key = C.threadKey(thread);
    if (key && C.feed.seen.has(key)) continue;
    if (key) C.feed.seen.add(key);
    const card = C.buildPostCard(thread);
    if (!card) continue;
    C.overlay.els.feed.append(card);
    C.feed.posts.push(thread);
    added += 1;
  }

  C.feed.cursor = nextFeed.pageInfo.endCursor;
  C.feed.hasNext = !!nextFeed.pageInfo.hasNextPage && !!C.feed.cursor;
  C.feed.loaded = true;
  C.feed.error = null;

  if (C.feed.posts.length === 0) {
    C.overlay.els.feed.replaceChildren(C.buildEmptyState());
  } else if (added === 0 && !wasReset) {
    C.showLoadMore('這一頁都是已載入過的貼文。', {
      buttonLabel: '繼續載入',
      onClick: () => requestPage(C.feed.cursor, { reset: false }),
    });
  }

  updateFooter();
}

function onFeedError(message) {
  C.feed.error = message;
  if (C.feed.posts.length > 0) {
    // Keep what is already on screen and offer an inline retry.
    C.showLoadMore(`載入更多失敗：${message}`, {
      buttonLabel: '重試',
      onClick: () => requestPage(C.feed.cursor, { reset: false }),
    });
    updateFooter();
    return;
  }

  C.feed.loaded = false;
  C.overlay.els.feed.replaceChildren(C.buildErrorState(message));
  updateFooter();
}

function onFeedScroll() {
  if (!C.overlay || C.feed.loading || !C.feed.loaded || !C.feed.hasNext || !C.feed.cursor) return;
  const el = C.overlay.els.feed;
  if (el.scrollTop + el.clientHeight >= el.scrollHeight - 600) {
    requestPage(C.feed.cursor, { reset: false });
  }
}

function updateFooter() {
  if (!C.overlay) return;
  const footer = C.overlay.els.footer;
  if (C.feed.loading) {
    footer.textContent = C.feed.loaded && C.feed.posts.length > 0 ? '正在載入更多…' : '正在取得匿名模式…';
    return;
  }
  if (C.feed.error) {
    footer.textContent = C.feed.posts.length > 0 ? '載入更多時發生錯誤' : '載入失敗';
    return;
  }
  if (!C.feed.loaded) {
    footer.textContent = '準備載入…';
    return;
  }
  if (C.feed.posts.length === 0) {
    footer.textContent = '目前沒有可顯示的貼文';
    return;
  }
  footer.textContent = `已載入 ${C.feed.posts.length} 則${C.feed.hasNext ? ' · 向下滾動載入更多' : ' · 已到底'}`;
}

  Object.assign(C, {
    resetFeedState, cancelPendingRequests, requestPage, onFetchAck,
    handleFeedResponse, onFeedError, onFeedScroll, updateFooter,
  });
})();

/* ===== js/content/controller.js ===== */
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
