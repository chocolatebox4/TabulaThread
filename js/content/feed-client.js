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
