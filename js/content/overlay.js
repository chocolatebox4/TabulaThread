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
