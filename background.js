/*
 * TabulaThreads — service worker（設定編譯器）
 * ---------------------------------------------------------------------------
 * v2.1 起只剩純淨（pure）與個性（original）兩種模式。background 不碰頁面：
 *   1. 設定編譯：storage 原始值經 js/core.js compileSettings 正規化後，
 *      才交給 content / popup。舊版儲存的已移除模式值遷移到 pure，
 *      並寫回 storage，同時清掉舊版殘留鍵。
 *   2. 工具列 badge。
 */
'use strict';

importScripts('js/core.js');
const core = globalThis.TTCore;

// 舊版留下的 storage 鍵，升級時清掉。
const LEGACY_KEYS = [
  'mixCounter', 'explorePrefix', 'fingerprintEnabled', 'dnrGuardEnabled',
  'fingerprintId', 'fingerprintRotatedAt',
];

async function readCompiledSettings() {
  const raw = await chrome.storage.local.get(null);
  return core.compileSettings(raw);
}

async function ensureDefaults() {
  const raw = await chrome.storage.local.get(null);
  const compiled = core.compileSettings(raw);
  // 只補缺漏/非法/舊模式，不覆寫使用者已選的 pure/original。
  if (raw.mode !== compiled.mode) {
    await chrome.storage.local.set({ mode: compiled.mode });
  }
  const stale = LEGACY_KEYS.filter((key) => key in raw);
  if (stale.length > 0) {
    await chrome.storage.local.remove(stale);
  }
  await updateBadge(compiled.mode);
  return compiled;
}

async function updateBadge(mode) {
  const active = mode === 'pure';
  try {
    await chrome.action.setBadgeBackgroundColor({ color: '#0ea472' });
    await chrome.action.setBadgeText({ text: active ? 'ON' : '' });
    await chrome.action.setTitle({
      title: active ? 'TabulaThread — 純淨模式（全匿名）' : 'TabulaThread — 個性模式（原版）',
    });
  } catch (_) {
    // action API is unavailable on some Chromium builds; never break the worker.
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return;
  if (message.type === 'TT_COMPILE_SETTINGS') {
    readCompiledSettings()
      .then((settings) => sendResponse({ ok: true, settings }))
      .catch(() => sendResponse({ ok: false }));
    return true; // async response
  }
});

chrome.runtime.onInstalled.addListener(() => {
  ensureDefaults().catch((error) => console.warn('[TabulaThreads] install init failed', error));
});

chrome.runtime.onStartup.addListener(() => {
  ensureDefaults().catch((error) => console.warn('[TabulaThreads] startup init failed', error));
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.mode) {
    updateBadge(changes.mode.newValue).catch(() => {});
  }
});
