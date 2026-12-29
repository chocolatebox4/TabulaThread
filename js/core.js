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
