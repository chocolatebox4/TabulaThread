# TabulaThread（初見脆）

保留 Threads 登入與互動，純淨模式把首頁「為你推薦」換成匿名模式；個性模式為原版網頁。

> 本擴充功能與 Meta / Threads 無關，未經其背書，為非官方工具。

## 功能

只做一件事：切換 Threads 網頁版的首頁推薦。

- **純淨模式（預設 · 全匿名）**：匿名狀態取代「為你推薦」，覆蓋一層顯示，每次都是新內容。請求不帶帳號 Cookie，可換一批、向下滾動載入更多。點貼文另開分頁，在登入狀態下按讚、回覆、轉發。
- **個性模式（原版）**：不改變，恢復 Threads 原版個人化推薦。
- 「追蹤中」頁面不受影響；按讚、回覆、發文、通知等操作照常。
- 切換模式後會自動重新整理。

## 預覽

![純淨模式覆蓋層](docs/preview-feed.png)

![Popup 設定面板](docs/preview-popup.png)

## 安裝

### Chrome 線上應用程式商店

上架審核中，通過後在此附上商店連結。

### 本地載入（開發人員模式）

1. 下載本 repo（Code → Download ZIP）並解壓，或 clone：
   `git clone https://github.com/chocolatebox4/TabulaThread.git`
2. Chrome 開啟 `chrome://extensions/`，開啟右上角「開發人員模式」。
3. 點「載入未封裝項目」，選擇解壓後的資料夾（內含 `manifest.json` 的那層）。
4. 開啟 Threads 網頁版首頁，點工具列圖示切換模式。

## 隱私

不蒐集、不儲存、不傳輸使用者資料至開發者或第三方。設定（模式）只存在本機瀏覽器，匿名請求只送往 threads.com。詳見 [PRIVACY.md](PRIVACY.md)。

## 注意

本工具使用 Threads 未公開的公開推薦查詢介面，Meta 可能隨時變更，屆時純淨模式可能暫時失效（可切回個性模式，登入與互動不受影響）。極少數情況下，使用未公開介面可能觸發帳號安全驗證，請自行評估。

## 支援

問題回報與建議請開 [Issues](https://github.com/chocolatebox4/TabulaThread/issues)。

## 致謝與授權

架構概念來自 [TabulaBili](https://github.com/tjsky/TabulaBili)：原作者 wangdaodaodao、增強版作者 tjsky。本專案是針對 Threads 網頁版重新實作的獨立版本，未複製上游原始碼檔案。

本專案採 MIT License，詳見 [LICENSE](LICENSE) 與 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
