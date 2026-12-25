# Undercover Pass 專案交接

## 目標與使用情境
- 產品：**Undercover Pass（誰是臥底・一機傳玩版）**，`v002` 正式轉正版。
- 情境：聚餐、酒館、露營現場只需一支手機即可 3 秒開局的防偷窺「誰是臥底」派對桌遊，零下載、零連線、零廣告、離線可玩。
- 設計藍本：依據規格書 `14-undercover-pass.md` 與高保真原型 `14-undercover-pass.html` 升級至 `webapp-kit` 標準，並於 `v002` 完成轉正打磨。

## 使用者已確認的偏好、專案例外及原因
- **當次明確授權（2026-12-25）**：授權依專業判斷落實微調優化（擴充內建雙語詞庫、簡易自訂詞組匯入、補齊 16 語系遊戲介面、接入 R037 `from=webApps`、評估轉正升版），並完成測試、本機提交、GitHub Pages 部署、`webApps` 與 Local 清單同步與交接。
- **轉正（GA `v002`）決定**：已完成 64 組三語詞庫（`zh-TW`/`zh-CN`/`en`）、18 語系完整遊戲介面與 RTL 排版、`？` 自訂詞組匯入、R037 `from=webApps` 清單入口整合與 R034 粗體修正，自 `v002` 起移除 `Beta` 標記（頁首顯示 `v002 by TaiOne`）；實機待測項另列下方供聚會實測核對。
- **局部防選字例外**：僅 `.secret-card` 停用選字／長按選單（防長按掀牌誤觸系統選字）；其餘文字自由選取複製。
- **R053 分享按鈕**：歸類為互動／海報分享型，置於設定主頁與結算頁（不含玩家暱稱、自訂詞組或秘密詞彙）。
- **裝置定位**：行動裝置優先（390px 單手拇指操作、主要按鈕 ≥ 54px），桌面版以 `max-width: 480px` 置中掌上牌盒呈現；6 大主題包採橫向緊湊排版，確保 `1280×800` 與 `390×844` 首屏無溢位且主按鈕可見。
- **無聲音訊防休眠**：絕不使用；WebAudio 僅在使用者互動時即時合成短音效。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：四個畫面（設定 / 傳機看詞 / 討論處決 / 結算海報）＋ 3 個彈窗（揭曉 / 改名 / 重開防誤觸確認）＋ `?` 說明對話框（含 `<details id="customWords">` 自訂詞組匯入）。
- `locales.js`：18 語系共用殼層；`game-data.js`：64 組不重複詞庫（`zh-TW`、`zh-CN`、`en`，6 大主題包＋隨機混合）與完整 18 語系遊戲 UI（含 `{token}` 模板、7 段說明、題包名稱與自訂詞組提示）。
- `version.js`：`const RELEASE = 'v002';`（頁首顯示 `v002 by TaiOne`）。
- `sw.js` / `site.js` / `download.js`：瀏覽器與獨立安裝版雙快取隔離（`manual` / `browser`），快取納入 `./game-data.js`；支援 **R037 `from=webApps`** 強制走 `:browser` 快取、清理內部參數並保留 `lang`，使用中 `currentScreen !== 'setup'` 阻止自動重載。`download.js` 依 `document.documentElement.dataset.assets` 對齊對應快取版本。
- `localStorage` 鍵名皆具 `undercover-pass:` 前綴（`lang`、`sound`、`setup`、`custom-pairs`）；當局秘密詞彙分配僅存記憶體，重新整理即清空。
- `history/index.json` / `history/v001.html`：已自動封存 `v001 · Beta`（來源提交 `48e0a5b270e8512ba6138cc300f0a707df130d8f`，日期 `2026-12-25`）。
- `tools/icons.mjs`：純 Node zlib 繪製專屬 180/192/512 PNG 圖示。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 產生 `offline.html`（265,752 bytes，含完整 MIT `LICENSE`、內嵌 CSS/`version.js`/`locales.js`/`game-data.js`/`app.js`、包含 `#customWords` 離線自訂詞組功能、保留 R042 `moreApps` 唯一外連、無 `site.js`/`sw.js`/`goatcounter`）。
- `tools/history.mjs` 與 `tools/verify.mjs` 精準放行 `moreApps` 連結，且 `localStorage` 採直接 `getItem`/`setItem`/`removeItem` 呼叫以相容歷史版本隔離。
- 全數程式、圖示、18 語系遊戲文案與 64 組詞庫為專案自製，MIT 授權署名 `TaiOne`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25：核對 `webapp-kit` 規範摘要 `b580bef6604c`（`check.mjs` 無需 `--sync-rules`），維持 `.webapp-kit` 與 `docs/WEBAPP-RULES.md`。
- 本體已完成 **R037 `from=webApps`** 接入（`sw.js`、`site.js`、`download.js`）與 **R034** 說明粗體修正（`renderGuide()` 由誤植奇數索引改為 `idx === 0 || idx % 2 === 0`）；`webApps/directory-view.js` 白名單待下節鎖釋放後補入。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **Local 測試清單（`webapp-kit/webApps.html`）**：已於 `2026-12-25T01:45:59.221Z` 刷新完成，顯示 `undercover-pass`（`誰是臥底`）為 **`v002`**（`http://192.168.1.25:4417/undercover-pass/`）；線上狀態欄位因本機 DNS 逾時顯示 `未能核對`。
- **GitHub 公開清單（`webApps`）**：**待同步**（本次排隊 `undercover-pass,webApps` 鎖逾時，因其他專案正在寫入 `webApps`）。目前 `webApps` 仍停留在 `v001 · Beta`（`app46`）。待鎖空閒後補做以下 3 項：
  1. 將 `app46` 版號更新為 `v002`（公開修改日期取 `6b4bb386622719bafb98c1674eaf0abefc810693` 提交時間），同步更新簡介（64 組詞庫、自訂詞組匯入、18 語系遊戲介面）。
  2. **移除 `data-beta`**（`v002` 已正式轉正）。
  3. 在 `webApps/directory-view.js` R037 白名單（第 64 行）加入 `'/undercover-pass/'`。
- **R044 Sitemap 同步**：仍為 `state: "pending", reason: "preflight-failed"`（本機對 `*.github.io` 連線逾時），待網路恢復後於 `webApps` 重跑 `node tools/publish.mjs` 補完。

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/undercover-pass`（公開，`main` 分支，GitHub Pages 根目錄 `/`）。
- 英文 About 已更新為：`One-phone pass-and-play Undercover party game. Hold to peek, release to hide, 64 word pairs, custom word import, 18 UI languages, timer & 9:16 MVP poster. Free, ad-free, offline-ready.`
- 正式網址：`https://peterkuo.github.io/undercover-pass/`。
- `v002` 交付提交：`56eb1fa`（功能與文案）／`6b4bb386622719bafb98c1674eaf0abefc810693`（`release: v002` 封存 `history/v001.html`）；GitHub Pages build `built`、deployment `state: "success"`。
- 本機對 `https://peterkuo.github.io/undercover-pass/` 直接 HTTP 探測仍逾時（環境限制，非 Pages 失敗）。

## 如何查核線上版本與本機待發布內容
- 核對 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`，並查 `gh api repos/peterkuo/undercover-pass/pages/builds/latest` 與 `/deployments`。
- 裝置連網開啟 `https://peterkuo.github.io/undercover-pass/version.js` 應顯示 `const RELEASE = 'v002';`，頁首顯示 `v002 by TaiOne`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/undercover-pass/`（只統計正式站頂層連線瀏覽，排除 `from=webApps` 與其他參數、離線使用與自訂詞組）。
- Google Search Console 驗證標籤尚未設定。

## 已測項目與結果、實機待測項目
- 2026-12-25 `v002` 自動化驗收（全部通過）：
  - `node --test tools/verify.mjs`：20/20 PASS（18 語系殼層＋18 語系遊戲 UI 完整性、64 組 `zh-TW`/`zh-CN`/`en` 詞庫零重複、R042 正式版純文字 `v002 by TaiOne` 與 `moreApps`、R037 `from=webApps` 強制瀏覽器語意與 `:manual` 隔離、離線單檔一致性與 MIT 授權、SW 雙快取隔離、GoatCounter 隱私隔離、歷史版本封存安全檢查、無重複 ID 與無寫死根路徑）。
  - 模板佔位符一致性檢查（18 語系 `{token}` 與 `random` `{n}`）：0 errors。
  - Microsoft Edge 無頭瀏覽器煙霧測試（暫存腳本測完已刪除）：37/37 PASS — `1280×800` 無溢位（`1280/1280`）且「發牌開局」首屏可見；`390×844` 在 `zh-TW`/`zh-CN`/`en`/`ja`/`ar`(RTL)/`id` 全無溢位；語言下拉含自動＋18 語系共 19 項；R034 說明重點粗體修正（3 處）；R037 `?lang=ja&from=webApps&__launch=browser` 清參保留 `?lang=ja`；`？` 自訂詞組匯入去重（6 行過濾成 3 組有效詞組、2×4 平衡排版、重整保留、清空回退 7 卡）；5 人／2 臥底防呆、長按掀牌放開蓋牌、討論倒數、重抽先手、處決至結算 `720×1280` Canvas 海報非空白、阿拉伯語 RTL 結算頁無溢位、`offline.html` 獨立 `file://` 開啟可用且含 `#customWords`；0 `console.error`、0 `pageerror`、0 HTTP 4xx/5xx。
- 實機待測：iPhone/iPad Safari 長按防選字與頂部安全區清晰度、Android Chrome 主畫面安裝與 Web Share API 圖片分享、真機靜音鍵與鎖屏音效、以及從主畫面 `webApps` 開啟的實機 R037 流程（待 `webApps` 白名單同步後）。

## 已知限制與下一步
- 下一步：待 `webApps` 鎖空閒時補齊上述 3 項同步（`app46` 升 `v002`、移除 `data-beta`、加入 R037 白名單 `'/undercover-pass/'`），並於可連 `*.github.io` 之環境重跑 R044 sitemap 補漏。
- 實機聚會遊玩時可順手核對上述 iOS/Android 項目，並視需要評估是否為 `ja`/`ko` 另補原生內建詞包（目前可先透過 `？` 自訂詞組匯入）。
