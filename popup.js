/*
 * TabulaThreads — popup controller
 */
(() => {
  'use strict';

  const core = globalThis.TTCore;
  const VALID_MODES = core.VALID_MODES;
  const DEFAULT_HINT = '切換後會自動重新整理';

  const radios = Array.from(document.querySelectorAll('input[name="mode"]'));
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const reloadButton = document.getElementById('reloadButton');
  const modeHint = document.getElementById('modeHint');

  let currentMode = core.DEFAULT_MODE;
  let activeTab = null;
  let isThreadsTab = false;
  let isHomeTab = false;
  let statusLockUntil = 0;
  let hintTimer = null;

  function normalizePath(pathname) {
    const clean = String(pathname || '/').replace(/\/+$/, '');
    return clean || '/';
  }

  function isThreadsUrl(url) {
    try {
      const parsed = new URL(url);
      return /(^|\.)threads\.(com|net)$/i.test(parsed.hostname);
    } catch (_) {
      return false;
    }
  }

  function isHomeUrl(url) {
    try {
      const parsed = new URL(url);
      const path = normalizePath(parsed.pathname).toLowerCase();
      return path === '/' || path === '/for_you' || path === '/global';
    } catch (_) {
      return false;
    }
  }

  function setStatus(kind, text) {
    statusDot.className = `status-dot ${kind}`;
    statusText.textContent = text;
  }

  function setHint(text, temporary) {
    if (hintTimer) {
      clearTimeout(hintTimer);
      hintTimer = null;
    }
    modeHint.textContent = text || DEFAULT_HINT;
    if (temporary) {
      hintTimer = setTimeout(() => {
        modeHint.textContent = DEFAULT_HINT;
        hintTimer = null;
      }, 2600);
    }
  }

  async function getActiveTab() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      return tabs && tabs[0] ? tabs[0] : null;
    } catch (_) {
      return null;
    }
  }

  function genericStatus() {
    switch (currentMode) {
      case 'pure':
        setStatus('busy', '純淨模式已啟用 · 正在載入 Threads 首頁…');
        break;
      case 'original':
      default:
        setStatus('idle', '個性模式：使用 Threads 原版首頁');
        break;
    }
  }

  function renderStatus(status) {
    if (!status || !status.ok) {
      genericStatus();
      return;
    }

    if (!status.home) {
      setStatus('idle', currentMode === 'original' ? '個性模式已啟用' : '模式已啟用 · 回到 Threads 首頁後生效');
      return;
    }

    if (status.mode === 'original' || !status.effectiveClean) {
      if (status.suppressed) {
        setStatus('idle', '本次載入顯示原版首頁 · 重新整理可再次啟用');
      } else if (status.mode === 'original') {
        setStatus('idle', '個性模式：使用 Threads 原版首頁');
      } else {
        setStatus('idle', '目前顯示原版首頁');
      }
      return;
    }

    if (status.mode === 'pure') {
      if (status.overlayOpen && status.loaded) {
        setStatus('active', `純淨模式運作中 · 已匿名載入 ${status.postCount} 則`);
      } else if (status.overlayOpen) {
        setStatus('busy', '純淨模式運作中 · 正在取得匿名模式…');
      } else {
        setStatus('busy', '純淨模式準備中…');
      }
      return;
    }

  }

  async function refreshStatus(force) {
    if (!force && Date.now() < statusLockUntil) return;

    activeTab = await getActiveTab();
    const url = activeTab && activeTab.url ? activeTab.url : '';
    isThreadsTab = isThreadsUrl(url);
    isHomeTab = isThreadsTab && isHomeUrl(url);

    if (!isThreadsTab) {
      reloadButton.textContent = '開啟 Threads 首頁';
      setStatus('idle', '已啟用；開啟 Threads 首頁時自動套用');
      return;
    }

    reloadButton.textContent = isHomeTab ? '重新整理 Threads' : '回到 Threads 首頁';

    if (!isHomeTab) {
      setStatus('idle', currentMode === 'original' ? '個性模式已啟用' : '模式已啟用 · 回到 Threads 首頁後生效');
      return;
    }

    try {
      const response = await chrome.tabs.sendMessage(activeTab.id, { type: 'TT_GET_STATUS' });
      if (Date.now() < statusLockUntil) return;
      renderStatus(response);
    } catch (_) {
      // Content script is not ready yet (page is loading or reloading).
      if (Date.now() >= statusLockUntil) genericStatus();
    }
  }

  async function applyMode(mode) {
    if (!VALID_MODES.includes(mode)) return;
    currentMode = mode;
    statusLockUntil = Date.now() + 2200;
    setHint('已套用，重新整理中…', true);

    try {
      await chrome.storage.local.set({ mode });
    } catch (_) {
      setStatus('idle', '無法儲存設定，請再試一次。');
      return;
    }

    activeTab = await getActiveTab();
    const url = activeTab && activeTab.url ? activeTab.url : '';
    isThreadsTab = isThreadsUrl(url);

    if (!isThreadsTab) {
      setStatus('idle', '已儲存；開啟 Threads 首頁時自動套用');
      return;
    }

    setStatus('busy', '已切換，正在重新整理 Threads…');
    try {
      await chrome.tabs.sendMessage(activeTab.id, { type: 'TT_MODE_CHANGED' });
    } catch (_) {
      try {
        await chrome.tabs.reload(activeTab.id);
      } catch (_) {
        // The tab may have been closed; nothing else to do.
      }
    }
  }

  async function onReloadClick() {
    activeTab = await getActiveTab();
    const url = activeTab && activeTab.url ? activeTab.url : '';
    isThreadsTab = isThreadsUrl(url);
    isHomeTab = isThreadsTab && isHomeUrl(url);

    if (!isThreadsTab) {
      try {
        await chrome.tabs.create({ url: 'https://www.threads.com/' });
        window.close();
      } catch (_) {
        setStatus('idle', '無法開啟 Threads 分頁。');
      }
      return;
    }

    if (!isHomeTab) {
      try {
        await chrome.tabs.update(activeTab.id, { url: 'https://www.threads.com/' });
        window.close();
      } catch (_) {
        setStatus('idle', '無法前往 Threads 首頁。');
      }
      return;
    }

    setStatus('busy', '正在重新整理 Threads…');
    try {
      await chrome.tabs.sendMessage(activeTab.id, { type: 'TT_RELOAD' });
      window.close();
    } catch (_) {
      try {
        await chrome.tabs.reload(activeTab.id);
        window.close();
      } catch (_) {
        setStatus('idle', '無法重新整理目前分頁。');
      }
    }
  }

  async function init() {
    let compiled;
    try {
      const response = await chrome.runtime.sendMessage({ type: 'TT_COMPILE_SETTINGS' });
      compiled = response && response.ok ? response.settings : null;
    } catch (_) {
      compiled = null;
    }
    if (!compiled) {
      let stored = {};
      try { stored = await chrome.storage.local.get(null); } catch (_) { stored = {}; }
      compiled = core.compileSettings(stored);
    }
    currentMode = compiled.mode;
    const radio = radios.find((input) => input.value === currentMode);
    if (radio) radio.checked = true;

    radios.forEach((input) => {
      input.addEventListener('change', () => {
        if (input.checked) applyMode(input.value);
      });
    });

    reloadButton.addEventListener('click', onReloadClick);

    await refreshStatus(true);
    setInterval(() => refreshStatus(false), 1500);
  }

  init().catch((error) => {
    console.warn('[TabulaThreads] popup init failed', error);
    setStatus('idle', '無法讀取擴充功能狀態。');
  });
})();
