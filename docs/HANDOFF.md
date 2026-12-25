# Undercover Pass 專案交接

## 目標與使用情境
- 產品：**Undercover Pass（誰是臥底・一機傳玩版）**，`v001 · Beta` 首發。
- 情境：聚餐、酒館、露營現場只需一支手機即可 3 秒開局的防偷窺「誰是臥底」派對桌遊，零下載、零連線、零廣告、離線可玩。
- 設計藍本：依據規格書 `14-undercover-pass.md` 與高保真原型 `14-undercover-pass.html` 升級至 `webapp-kit` 標準，並移除原型專用的 `← 總覽看板` 連結。

## 使用者已確認的偏好、專案例外及原因
- **當次全權授權**：一次完成建立、實作、自動化驗收、本機 Git 提交、GitHub 公開 repo 建立推送、GitHub Pages 部署、`webApps` 公開清單與 Local 清單同步，並標記為 `v001 · Beta`。
- **Beta 語言範圍**：遊戲核心介面與 24 組雙語詞庫優先完整支援 `zh-TW`＋`en`；共用殼層文字與 `tools/directory-names.json` 備齊 18 語系。
- **局部防選字例外**：僅 `.secret-card` 停用選字／長按選單（防長按掀牌誤觸系統選字）；其餘文字自由選取複製。
- **R053 分享按鈕**：歸類為互動／海報分享型，置於設定主頁與結算頁（不含玩家暱稱或秘密詞彙）。
- **裝置定位**：行動裝置優先（390px 單手拇指操作、主要按鈕 ≥ 54px），桌面版以 `max-width: 480px` 置中掌上牌盒呈現。
- **無聲音訊防休眠**：絕不使用；WebAudio 僅在使用者互動時即時合成短音效。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：四個畫面（設定 / 傳機看詞 / 討論處決 / 結算海報）＋ 3 個彈窗（揭曉 / 改名 / 重開防誤觸確認）＋ `?` 說明對話框。
- `locales.js`：18 語系共用殼層；`app.js` 內建 `zh-TW`＋`en` 遊戲文案與 24 組不重複雙語詞庫。
- `version.js`：`const RELEASE = 'v001';`（頁首顯示 `v001 · Beta by TaiOne`）。
- `sw.js`：瀏覽器與獨立安裝版雙快取隔離（`manual` / `browser`），使用中 `currentScreen !== 'setup'` 阻止自動重載。
- `localStorage` 鍵名皆具 `undercover-pass:` 前綴（僅存 `lang`、`sound`、`setup`）；秘密詞彙僅存記憶體。
- `tools/icons.mjs`：純 Node zlib 繪製專屬 180/192/512 PNG 圖示。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 產生 `offline.html`（含完整 MIT `LICENSE`、內嵌 CSS/JS、保留 R042 `moreApps` 唯一外連、無 `site.js`/`sw.js`/`goatcounter`）。
- `tools/history.mjs` 與 `tools/verify.mjs` 精準放行 `moreApps` 連結，且 `localStorage` 採直接 `getItem`/`setItem`/`removeItem` 呼叫以相容歷史版本隔離。
- 全數程式、圖示與詞庫為專案自製，MIT 授權署名 `TaiOne`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25：依 `webapp-kit` 最新 `AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 建立，保留 `.webapp-kit` 與 `docs/WEBAPP-RULES.md`。
- 本 App 目前尚未接 `from=webApps` R037 自動導流（待轉正打磨時再評估加入 `webApps/directory-view.js` 放行名單）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 測試清單（`webapp-kit/webApps.html`）**：已登記 `undercover-pass`（顯示名稱 `誰是臥底`，`v001`），並已刷新驗證。
- **GitHub 公開清單（`webApps`）**：已於 `v112`（`9f9a836e0af96c97b2e14bdaa36f0a828379f4f6`）收錄為 `app46`（`data-beta`、18 語系名稱與摘要、雙語 SEO 介紹頁、OG SVG 卡、分類 `fun`、搜尋詞、`sitemap.xml`、離線單檔），`webApps/tools/verify.mjs` 36/36 PASS。
- **R044 Sitemap 同步**：因本機對 `*.github.io` 連線逾時，回條顯示 `state: "pending", reason: "preflight-failed"`，待網路恢復時於 `webApps` 重跑 `node tools/publish.mjs` 即可補完。

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/undercover-pass`（公開，`main` 分支，GitHub Pages 根目錄 `/`）。
- 正式網址：`https://peterkuo.github.io/undercover-pass/`。
- 首發交付提交：`16a0e000e8a10164257be6d8ca4c788d70a9a4eb`（GitHub Pages deployment `8833749654`，`state: "success"`，`status: "built"`）。
- 本機對 `https://peterkuo.github.io/undercover-pass/version.js` 直接 HTTP 探測逾時（本機環境問題，非 Pages 失敗）；建議使用者以手機或瀏覽器實測開啟。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/undercover-pass/`（只統計正式站頂層連線瀏覽，排除參數與離線使用）。
- Google Search Console 驗證標籤尚未設定。

## 已測項目與結果、實機待測項目
- 2026-12-25 自動化驗收（全部通過）：
  - `node --test tools/verify.mjs`：19/19 PASS（18 語系殼層與 `directory-names.json`、R042 純文字 `v001 · Beta by TaiOne` 與 `moreApps`、離線單檔一致性與 MIT 授權、SW 雙快取隔離、GoatCounter 路徑與隱私隔離、歷史版本封存安全檢查、24 組雙語詞庫不重複、無重複 ID 與無寫死根路徑）。
  - Microsoft Edge 無頭瀏覽器煙霧測試（測完已刪除暫存腳本）：桌面 `1280×800` 與手機 `390×844` 均無水平溢位且「發牌開局」主按鈕首屏可見、`zh-TW` / `en` 切換正常、2 臥底防呆自動 4→5 人、改暱稱 `localStorage` 重整還原、完整 5 人長按掀牌放開蓋牌＋討論計時器倒數＋重抽先手＋投票處決揭曉＋結算 `720×1280` Canvas 海報非空白、「？」說明與 SW 離線 `blob:` 下載連結、`offline.html` 獨立 `file://` 開啟可開局、0 `console.error`/`pageerror`、0 HTTP 4xx/5xx。
- 實機待測：iPhone/iPad Safari 長按防選字與頂部安全區清晰度、Android Chrome 主畫面安裝與 Web Share API 圖片分享、真機靜音鍵與鎖屏音效。

## 已知限制與下一步
- Beta 期僅提供 `zh-TW`＋`en` 遊戲介面與詞庫；轉正前建議補齊剩餘 16 語系翻譯、R037 `from=webApps` 清單來源辨識、擴充更多主題詞包（如職場／電影／食物）、以及考慮是否新增自訂詞彙匯入功能。
