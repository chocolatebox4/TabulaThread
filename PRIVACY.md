# 隱私政策 — TabulaThread（初見脆）

最後更新：2026-12-27

TabulaThread（初見脆）是非官方瀏覽器擴充功能，與 Meta / Threads 無關，未經其背書。

## 我們蒐集什麼

不蒐集任何使用者資料。沒有帳號系統、沒有分析追蹤、沒有廣告、沒有第三方服務。

## 本機儲存

擴充功能只在你的瀏覽器本機儲存一項設定：你選擇的首頁模式（純淨模式或個性模式）。這項設定不會同步、不會傳輸到任何伺服器。

## 網路請求

純淨模式下，擴充功能會以未登入身份向 threads.com 請求公開推薦內容。這個請求不帶你的帳號 Cookie。組裝請求時，擴充功能會在本機讀取 Threads 頁面既有的請求權杖（LSD / CSRF），只用於向 threads.com 發出該請求，不儲存、不傳輸至開發者或任何第三方。

除 threads.com / threads.net 外，擴充功能不向任何網站發出請求。

## 權限

- storage：儲存模式設定（本機）。
- threads.com / threads.net 存取：只在 Threads 網頁版運作，用於切換首頁推薦流。

## 聯絡

問題回報：https://github.com/chocolatebox4/TabulaThread/issues

## 變更

本政策如有變更，會更新本頁面與日期。
