# CHANGELOG

## 2.1.4 — 註解清理

- 清理提到已移除模式的過期註解。
- 移除覆蓋層拆除時一處已不存在函式的殘留呼叫。

## 2.1.3 — 上架前修復

postMessage 跨 world 通道加 nonce 握手驗證，偽造訊息忽略；
移除 tabs 權限，manifest 只剩 storage + Threads host 權限。
功能不變。

## 2.1.2 — 文案精挑第二批

覆蓋層標題改「初見 Thread」，標籤改「匿名推薦」；使用者可見文案
「原生」改「原版」、「公域流」改匿名模式/匿名版說法、
「逾時」改「超時」、「捲動」改「滾動」。功能與權限不變。

## 2.1.1 — 文案精挑

名稱改為 TabulaThread（初見脆）；純淨模式徽章改「預設 · 全匿名」，
個性模式徽章改「原版」，模式說明與描述更新。
功能與權限不變。

## 2.1.0 — 簡化：只剩純淨與個性兩模式

不再折衷。v2.0 的探索/混合模式、匿名指紋留存、DNR 武裝
與第二層保險全部移除，理由：Threads 所有 GraphQL 共用 URL，DNR
看不到 POST body，分不出 feed 與 mutation；登入與未登入是不同
persisted query，原生 UI 匿名重放不可靠，失敗終究退回覆蓋層。

### 移除清單

- 探索（explore）與混合（mixed）模式，含探索前綴、混合輪替計數。
- 匿名指紋留存：DNR session rule 武裝/解除、設備 cookie 白名單、
  「刷新指紋」按鈕與開關。
- DNR 靜態規則 `rules.json` 與 popup 開關。
- 原生 feed 匿名重放（XHR/fetch 兩條路徑）與探索狀態機。
- popup 進階設定區；popup 只剩純淨/個性切換與狀態。

### 權限變化

- manifest 權限由 `storage`、`tabs`、`cookies`、
  `declarativeNetRequest`、`declarativeNetRequestWithHostAccess`
  縮減為 `storage`、`tabs`（host 權限不變）。
- `declarative_net_request` 區塊與 `rules.json` 一併刪除。

### 保留與遷移

- 純淨模式覆蓋層、換一批、分頁載入、查看原生首頁不變；
  following 與 mutation 不攔；textContent 防 XSS；
  單一 entry 載入與模組拆分不變。
- 舊版儲存的 explore/mixed 設定自動遷移到 pure（background 寫回），
  舊殘留鍵（mixCounter、explorePrefix、fingerprint*、dnrGuardEnabled）
  一併清除。全新安裝預設純淨。

### 驗證

- `node --check` 全部 JS 通過。
- `node --test tests/core.test.js tests/smoke.test.js tests/regression.test.js`
  16 項全過，含 pure 啟動、original 不干預、舊設定遷移、
  manifest 權限最小化。
- 未安裝、未連 Threads；純淨路徑與 v2.0.1 相同（已實測可開
  覆蓋層），建議本機載入再確認一次。

## 2.0.1 — 修復純淨模式卡在「準備中…」與 MAIN world 未啟動

本機實測 v2.0.0：純淨模式 popup 停在「純淨模式準備中…」、
覆蓋層不開；console 有 `feed-config.js / core.js 尚未載入`（MAIN
state.js）、`Cannot read properties of undefined (reading 'feed')` 與
`init failed`。根因三個，都是 v2 模組拆分引入：

1. **識別字誤改**：拆分時把 `feed` 機械改名為 `C.feed`，波及
   `els.feed` 變成 `els.C.feed`（overlay/render/feed-client 共 13 處），
   `ensureOverlay` 開覆蓋層直接 TypeError，`overlayOpen` 永遠 false；
   CSS 類別 `.overlay` 也被改成 `.C.overlay`、`class="overlay"` 改成
   `class="C.overlay"`。全數改回。
2. **跨模組裸引用**：overlay.js 直接用 feed-client.js 的
   `onFeedScroll`（v1 同檔案作用域，拆分後不在同一 scope），
   改為執行期經 `C.onFeedScroll()` 呼叫。
3. **多檔載入順序依賴**：MAIN world 以 manifest js 陣列依序載入
   feed-config → core → state，實測出現 state 執行時全域未就緒。
   改為每個 world 只載入一支 entry 檔（`js/main-entry.js` /
   `js/content-entry.js`），由 `tools/build-entries.js` 依固定順序
   串接模組原始碼；模組仍分檔維護，改完執行
   `node tools/build-entries.js` 重建。

### 驗證

- 新增 `tests/regression.test.js`：manifest 每 world 單一 entry、
  entry 與模組同步且順序正確（feed-config/core 在 state 之前）、
  誤改識別字掃描、pure 模式 stub 啟動路徑（覆蓋層開啟、
  `overlayOpen=true`、送出 `TT_FETCH_GLOBAL`、popup 狀態正確）、
  MAIN entry 單檔載入送出 `TT_READY` 且無「尚未載入」警告。
- `node --check` 全部 JS 通過；
  `node --test tests/core.test.js tests/smoke.test.js tests/regression.test.js`
  19 項全過。
- 仍未在真實 Chrome + 登入態 Threads 實測，需本機載入驗證；
  載入前請先停用 v1，避免兩版同時攔截。

## 2.0.0 — 依 TabulaBili 方向改造（本地版，未上架）

基於 [TabulaBili](https://github.com/tjsky/TabulaBili) 的架構方向：
DNR 網路層處理、前端只做調度、原生 UI 不動、匿名指紋留存 + 手動刷新、
四模式為過濾等級。Threads 與 B 站的條件差異（GraphQL 共用 URL、
feed 走 XHR、登入/未登入是不同 persisted query）決定了哪些能照搬、
哪些只能近似，逐項說明如下。

### 1. 探索模式匿名指紋留存 + 刷新指紋按鈕

- 匿名重放前，MAIN world 經 content 向 background 請求「武裝」；
  background 讀取 threads.com/.net 的非帳號設備 cookie
  （白名單：`ig_did`、`mid`、`ig_nrcb`、`csrftoken`、`datr`、`wd`、`dpr`；
  帳號 cookie `sessionid`、`ds_user_id`、`rur` 等永遠排除），
  安裝只對該分頁、只匹配 GraphQL POST 的 DNR session rule：
  request Cookie 改寫為白名單字串、response `Set-Cookie` 移除
  （避免匿名回應洗掉登入 session）。武裝成功才以
  `credentials: 'include'` 重放，結束立刻解除；另有 10 秒自動解除保險。
  武裝失敗/逾時/無設備 cookie 時退回 v1 的 `credentials: 'omit'`。
- popup 新增「匿名指紋留存」開關（預設開）與「刷新指紋」按鈕：
  移除 `ig_did`/`mid`/`ig_nrcb` cookie 並輪替本機 fingerprintId，
  不動帳號 cookie、不會登出；下次原生請求 Threads 重新下發設備識別。
- 新增權限：`cookies`、`declarativeNetRequest`、
  `declarativeNetRequestWithHostAccess`（host 仍只限 threads.com/.net）。

### 2. 預設探索、原生 UI 優先

- 全新安裝預設模式由純淨改為探索；覆蓋層降為 fallback
  （匿名重放失敗或等不到 feed 請求才開）。
- 已儲存的模式不覆寫：v1 使用者若選了純淨，升級後仍是純淨。

### 3. DNR 第二層保險（預設停用）

- manifest 新增 `declarative_net_request` 靜態 ruleset `tt_guard`
  （`rules.json`，由 core.buildGuardRules 產生）：移除 GraphQL POST 的 Cookie。
- **評估結論：不能預設開啟。** Threads 所有 GraphQL 共用
  `/api/graphql`、`/graphql/query`，DNR 看不到 POST body，
  分不出 feed 與按讚/回覆/發文 mutation，預設開啟會誤傷互動。
  因此 ruleset 預設 `enabled: false`，只能在 popup 明確開啟，
  文案標明實驗性與誤傷風險。指紋武裝的 session rule 是短窗口、
  單分頁版本，是 DNR 在 Threads 上可安全使用的形態。

### 4. 模式定義對齊 TabulaBili

- 探索 = 前 N 則個性化 + 其後公域：popup 可選 0/5/10/20（預設 10）。
  **近似實作**：精確前 N 則需改寫 Relay 回應 edges 並混用原生/公域
  分頁 cursor，無登入環境無法驗證、壞掉會整頁空白；改為第一頁
  原生 feed 原樣放行（則數由 Threads 決定，約 10 則），
  之後分頁請求一律匿名重放。設 0 = 全部匿名（v1 探索行為）。
  每次重新進入首頁（新 session）前綴重新計算。
- 混合 = 交替（一次公域、一次原生，v1 行為保留）；純淨 = 全公域；
  個性 = 不干預。popup 與 README 文案同步更新。

### 5. 架構分工與模組拆分（無打包工具，manifest 順序載入）

- `js/core.js`：四執行環境共用純函數（分類、模式決策、指紋過濾、
  DNR 組裝、公域流正規化、設定編譯），可離線測試。
- MAIN world：`state`（設定橋/指紋通道）/ `tokens` / `virtual-xhr` /
  `intercept`（只做調度）/ `public-feed` / `boot`，取代 1065 行 content-main.js。
- Isolated world：`state` / `render` / `overlay` / `feed-client` /
  `controller`（觸發與狀態機），取代 1455 行 content.js。
- `background.js`：設定編譯器 + 指紋武裝/刷新 + DNR 開關 + badge；
  content/popup 向它要編譯後設定，不各自猜預設值。
- 保留行為：following 不攔、mutation 不攔、textContent 防 XSS、
  Shadow DOM 覆蓋層、虛擬 XHR 只裝在被攔截的 instance 上。

### 驗證

- `node --check`：全部 JS（background/popup/feed-config/core/main/content/tests）通過。
- `node --test tests/core.test.js tests/smoke.test.js`：14 項全過。
  涵蓋分類器（feed 命中、following/mutation/通知不碰）、模式輪替、
  探索前綴決策、指紋白名單（帳號 cookie 排除）、DNR 規則組裝、
  rules.json 與 core 一致、正規化與連結清洗、MAIN/isolated 模組
  載入順序與設定握手（stub 環境）、manifest 引用完整性。
- `innerHTML` 稽核：只剩固定 SVG 圖示與覆蓋層骨架，無網路字串拼接；
  無 `eval` / `new Function`。

### 已知限制 / 未實測

- 本次只做本地改造與靜態/單元驗證：**未安裝擴充功能、未連 Threads
  登入實測**。指紋武裝的 DNR 改寫在真實 Chrome 是否如預期
  （尤其 Cookie header 改寫與 Set-Cookie 移除）、Threads 是否接受
  帶設備 cookie 的匿名重放、探索前綴在登入態的實際則數，
  都需要本機載入後驗證。
- 指紋武裝短窗口內同分頁的 mutation 可能被誤傷（見 README 已知限制）。
- `feed-config.js` 的 docId 仍是 2026-12-16 擷取值，Meta 輪替時
  需依 README 手動更新。
- 只支援 Chrome（MAIN world content script）；Firefox 不適用。

## 1.0.0

原始版本：四模式、MAIN world XHR 攔截、匿名公域流覆蓋層。
