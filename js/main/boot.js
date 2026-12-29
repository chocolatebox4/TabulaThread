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
