/*
 * TabulaThreads — MAIN world entry（自動產生，勿手改）
 * 由 tools/build-entries.js 依下列順序串接模組原始碼：
 *   - feed-config.js
 *   - js/core.js
 *   - js/main/state.js
 *   - js/main/tokens.js
 *   - js/main/virtual-xhr.js
 *   - js/main/intercept.js
 *   - js/main/public-feed.js
 *   - js/main/boot.js
 * 單一檔案載入，模組順序不依賴 manifest 多檔載入順序。
 */

/* ===== feed-config.js ===== */
/*
 * TabulaThreads — 匿名公域流請求設定
 * ---------------------------------------------------------------------------
 * 這些是 Threads 網頁版「未登入首頁」自己使用的 GraphQL persisted query。
 * 擴充功能在純淨模式下，會用 credentials: 'omit' 直接向 Threads
 * 請求這條公開流，因此不帶任何帳號 Cookie。
 *
 * 取得日期：2026-12-16（實際從 threads.com 的 /graphql/query 請求擷取）
 * 欄位說明：
 *   friendlyName  GraphQL operation 名稱，同時作為 X-FB-Friendly-Name 標頭
 *   docId         Threads 的 persisted query id（Meta 可能不定期輪替）
 *   rootField     回應根欄位，同時作為 X-Root-Field-Name 標頭
 *   variables     查詢變數；specified_country 會在執行時依語系覆寫
 *
 * 若 Threads 日後更新 query id 導致公域流載入失敗，只需更新這裡的 docId
 * （可從瀏覽器 DevTools 觀察未登入首頁的 BarcelonaLoggedOutFeed* 請求）。
 * ---------------------------------------------------------------------------
 */
(() => {
  'use strict';
  globalThis.__TT_FEED_CONFIG__ = Object.freeze(
{
    endpoint: '/graphql/query',
    appId: '238260118697367',
    asbdId: '359341',
    bloksVersionId: '0e77cf2023a40c41b6a647173a20061856323603ffe8eea3b50986c04dcbc0de',
    container: {
  "friendlyName": "BarcelonaLoggedOutFeedContainerQuery",
  "docId": "29330446116636559",
  "rootField": "xdt_threads_logged_out_feed",
  "variables": {
    "injected_media_ids": null,
    "specified_country": "TW",
    "__relay_internal__pv__BarcelonaIsInternalUserrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsLoggedInrelayprovider": false,
    "__relay_internal__pv__BarcelonaShouldFetchPostAuthorFullNamerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLocalPopularInLabelrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLocalTrendLabelInFeedrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasInlineReplyComposerrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasDearAlgoConsumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasMetaAiContentAttachmentsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMWRConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaMessagesHasLiveChatMessagingrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasEventBadgerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasAMAConsumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaMessagingHasMetaAIBotrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMembersOnlyReplyConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaGenAIRepliesEnabledrelayprovider": false,
    "__relay_internal__pv__BarcelonaQuotedPostParentCaptionEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasNativeIGVideosrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsSearchDiscoveryEnabledrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunitiesrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasGameScoreSharerelayprovider": true,
    "__relay_internal__pv__BarcelonaHasMiddlemistConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasPublicViewCountCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasRankedListsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityEmojiUpdateCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasCommunityEntityCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityIntroCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityChampionCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasCommunityFounderCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasScorecardCommunityrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasSportTeamAllegianceCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasStitchedAttachmentrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasNewspaperLinkStylerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMessagingrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasProfileUpdatePostrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLiveChatHostlessUIrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasLiveChatCardRedesignrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasThreadsFriendsApplicationrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasSpoilersDwellrelayprovider": true,
    "__relay_internal__pv__BarcelonaOptionalCookiesEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaShouldFulfillLightboxQueryrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasUnseenRepliesrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasWebFaviconsrelayprovider": true,
    "__relay_internal__pv__BarcelonaIsCrawlerrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasDearAlgoWebProductionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityTopContributorsrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsDesktoprelayprovider": true,
    "__relay_internal__pv__BarcelonaHasTopLevelSaveButtonrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasUFINotInterestedrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCustomLikesConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasViewerRepliedrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPrivateRepliesDeprecationrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasGhostPostEmojiActivationrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasGhostPostProductionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasKeyboardShortcutsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasNewsletterLinkPreviewrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMiddlemistCreationrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsLoggedOutShareTestEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasAdditionalLikeCountrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPodcastTranscriptConsumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPodcastV2Consumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasInsightsMetricShareCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasPublicViewCountShareCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasScorecardReminderrelayprovider": false,
    "__relay_internal__pv__BarcelonaShouldShowFediverseM075Featuresrelayprovider": false
  }
},
    pagination: {
  "friendlyName": "BarcelonaLoggedOutFeedPaginationQuery",
  "docId": "30398123033113147",
  "rootField": "xdt_threads_logged_out_feed",
  "variables": {
    "after": "GqbqpJ3R8Yz9vXD03ZeR2K29vnCQpZ36y_CZvnCEyv7B06rpvXC4nZjhrNiyvnCgwJj6jrC9v3DarJzChMrHvXDmqpnR1qmTv3CihNCw9biUv3Cq45DJjqTEvnAmvuOH3M9oFApZCBgAGgg6BhkMAA==",
    "before": null,
    "first": 10,
    "injected_media_ids": null,
    "last": null,
    "specified_country": "TW",
    "__relay_internal__pv__BarcelonaIsInternalUserrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsLoggedInrelayprovider": false,
    "__relay_internal__pv__BarcelonaShouldFetchPostAuthorFullNamerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLocalPopularInLabelrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLocalTrendLabelInFeedrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasInlineReplyComposerrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasDearAlgoConsumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasMetaAiContentAttachmentsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMWRConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaMessagesHasLiveChatMessagingrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasEventBadgerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasAMAConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaMessagingHasMetaAIBotrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMembersOnlyReplyConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaGenAIRepliesEnabledrelayprovider": false,
    "__relay_internal__pv__BarcelonaQuotedPostParentCaptionEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasNativeIGVideosrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsSearchDiscoveryEnabledrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunitiesrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasGameScoreSharerelayprovider": true,
    "__relay_internal__pv__BarcelonaHasMiddlemistConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasPublicViewCountCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasRankedListsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityEmojiUpdateCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasCommunityEntityCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityIntroCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityChampionCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasCommunityFounderCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasScorecardCommunityrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasSportTeamAllegianceCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasStitchedAttachmentrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasNewspaperLinkStylerelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMessagingrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasProfileUpdatePostrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasLiveChatHostlessUIrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasLiveChatCardRedesignrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasThreadsFriendsApplicationrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasSpoilersDwellrelayprovider": true,
    "__relay_internal__pv__BarcelonaOptionalCookiesEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaShouldFulfillLightboxQueryrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasUnseenRepliesrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasWebFaviconsrelayprovider": true,
    "__relay_internal__pv__BarcelonaIsCrawlerrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasDearAlgoWebProductionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCommunityTopContributorsrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsDesktoprelayprovider": true,
    "__relay_internal__pv__BarcelonaHasTopLevelSaveButtonrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasUFINotInterestedrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasCustomLikesConsumptionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasViewerRepliedrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPrivateRepliesDeprecationrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasGhostPostEmojiActivationrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasGhostPostProductionrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasKeyboardShortcutsrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasNewsletterLinkPreviewrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasMiddlemistCreationrelayprovider": false,
    "__relay_internal__pv__BarcelonaIsLoggedOutShareTestEnabledrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasAdditionalLikeCountrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPodcastTranscriptConsumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasPodcastV2Consumptionrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasInsightsMetricShareCardrelayprovider": false,
    "__relay_internal__pv__BarcelonaHasPublicViewCountShareCardrelayprovider": true,
    "__relay_internal__pv__BarcelonaHasScorecardReminderrelayprovider": false,
    "__relay_internal__pv__BarcelonaShouldShowFediverseM075Featuresrelayprovider": false
  }
}
  }
  );
})();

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

/* ===== js/main/state.js ===== */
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

/* ===== js/main/tokens.js ===== */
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

/* ===== js/main/virtual-xhr.js ===== */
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

/* ===== js/main/intercept.js ===== */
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

/* ===== js/main/public-feed.js ===== */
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

/* ===== js/main/boot.js ===== */
/*
 * TabulaThreads MAIN — boot.js（MAIN world 最後載入）
 * 通知 isolated world 已安裝完成，讓它重送設定（握手）。
 */
(() => {
  'use strict';
  const M = globalThis.__TT_MAIN__;
  if (!M || M.alreadyInstalled) return;
  M.post('TT_READY', { version: globalThis.TTCore.VERSION });
})();
