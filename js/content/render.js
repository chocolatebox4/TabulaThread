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
