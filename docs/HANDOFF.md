# Undercover Pass 專案交接

## 目標與使用情境
- 產品：**Undercover Pass（誰是臥底・一機傳玩版）**，`v005` 正式版（依 `docs/REVIEW.md` 完成 Top 3 與關鍵體驗修繕）。
- 情境：聚餐、酒館、露營現場只需一支手機即可 3 秒開局的防偷窺「誰是臥底」派對桌遊，零下載、零連線、零廣告、離線可玩。
- 設計藍本：依 `webapp-kit` 最新規範（含 `d6540e5` 四層知識庫、穩健性底線、系列一致性與 GitHub Actions CI）於 `v002` 正式版基礎上升級打磨。

## 使用者已確認的偏好、專案例外及原因
- **當次明確授權（2026-12-25）**：全權委任依最新 `webapp-kit` 規範（`d6540e5`）全面升級、打磨既有 UI／互動、封存舊版、`git commit` 與 `git push`（發布 GitHub Pages）、更新交接與知識庫並釋放鎖（不更動 `webApps` 公開清單，由協調者統一批次同步）。
- **正式版維持（`v003`）**：自 `v002` 起已移除 `Beta` 標記，頁首維持純文字 `v003 by TaiOne`。
- **局部防選字例外**：僅 `.secret-card` 停用選字／長按選單（防長按掀牌誤觸系統選字）；其餘文字自由選取複製。
- **R053 分享按鈕**：歸類為成果／互動／海報分享型，置於設定主頁（`#btnShareApp`）與結算頁（`#btnSharePoster`）；只帶乾淨正式網址或離線 Canvas 海報，絕不含玩家暱稱、自訂詞組或秘密詞彙。
- **裝置定位**：行動裝置優先（390px 單手拇指操作、主要按鈕 ≥ 44×44px），桌面版以 `max-width: 480px` 置中掌上牌盒呈現；`1280×800` 與 `390×844` 首屏無水平溢位且主按鍵與分享鍵首屏完整可見。
- **無聲音訊防休眠**：絕不使用；WebAudio 僅在使用者互動時即時合成短音效。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js`：四畫面（設定／傳機看詞／討論處決／結算海報）＋ 4 彈窗（揭曉／改名／重開防誤觸／自訂詞組）＋ `?` 說明對話框 ＋ 預設隱藏之全域錯誤逃生出口 `#errorBoundary` ＋ Top Layer Toast（`popover="manual"`，支援 Undo）。
- `locales.js`：18 語系共用殼層；`game-data.js`：64 組三語不重複詞庫（`zh-TW`/`zh-CN`/`en`）與完整 18 語系遊戲 UI。
- `version.js`：`const RELEASE = 'v005';`（`index.html` 靜態預設版號亦同步為 `v005`）。
- `sw.js` / `site.js` / `download.js`：瀏覽器與獨立安裝版雙快取隔離（`manual` / `browser`），支援 **R037 `from=webApps`** 清參與強制瀏覽器更新語意，進行中阻止自動重載。
- `localStorage` 鍵名皆具 `undercover-pass:` 前綴（`lang`、`sound`、`setup`、`custom-pairs`），一律透過 `readStore/writeStore/removeStore` 的 `try/catch` 單鍵讀寫以相容歷史版本隔離；`setup` 已帶 `schemaVersion: 1`（向下相容舊格式並安全降級損毀 JSON）；當局詞彙分配僅存記憶體。
- `history/index.json` / `history/v002.html` / `history/v001.html`：已封存 `v002`（來源 `576ccd25f80c1f63b150c1ca612380445e617847`）與 `v001 · Beta`（來源 `48e0a5b270e8512ba6138cc300f0a707df130d8f`）。
- `.github/workflows/verify.yml` / `tools/smoke.mjs`：GitHub Actions CI 自動執行 `node --test tools/verify.mjs`、Playwright Chromium 無頭煙霧測試，以及公開 `main` 推送後遠端 `pages-smoke`（設 `continue-on-error: true`）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/prepare-preview.mjs` 編版並建置 `offline.html`（含完整 MIT `LICENSE`、內嵌樣式與程式、含 `#customWords` 與 `#errorBoundary`、保留 R042 `moreApps` 唯一外連、無 `site.js`/`sw.js`/`goatcounter`/`location.reload`）。
- `tools/verify.mjs` 精準放行 `moreApps` 連結並新增 R2 基準靜態守門；`tools/history.mjs` 正則隔離驗證通過。
- 全數程式、圖示、18 語系文案與 64 組詞庫為專案自製，MIT 授權署名 `TaiOne`。

## 本次更新與歷史變更（`v004` → `v005`）
- 2026-12-26（`v005`，依 `docs/REVIEW.md` 完成 Top 3 與關鍵 Bug 修繕）：
  1. **自訂詞組常駐搬進 `#packGrid`（2×4 齊整佈局）**：將「✨ 自訂詞組」固定放進題包格末格，無詞時顯示私房梗提示、點擊直接開啟獨立 `#customModal`；有詞時提供選取與獨立 44px 編輯鈕（非嵌套 `<button>`），並於清空時提供 5 秒 Toast Undo（R099）。
  2. **結算頁重整與對比度補齊**：`#btnPlayAgain` 改為唯一主強調色 `.btn-gold` 並上移至按鈕列最頂端；`#btnDownloadPoster` 與 `#btnSharePoster` 並排為 2 欄 `.btn-ghost`；將重複的 `#resultRoster` 改為預設收合 `<details id="resultRosterDetails">` 省去 ~400px 捲動；同步修正 `drawPosterCanvas` 頁尾色碼 `#8D86A6` → `#A39CBE`。
  3. **首屏緊湊、防誤觸與質感收斂**：設定頁 `#playerChips` 預設收合為單列 `#btnTogglePlayers`（確保 4–10 人在 390px 首屏可見 `#btnStartGame`）；`startPeek` 加入 `250ms` 長按門檻防止 1ms 手滑誤解鎖下一位（並同步更新 `tools/smoke.mjs`）；倒數歸零改為中性提示音 `SFX.timeUp()` 取代 `SFX.wrongCiv()`；`#btnSound`、`#btnRestartTop` 與雙詞標籤改用單色線條 SVG；白話化 `zh-TW`/`zh-CN`/`en` 的 `guide` 說明；`#toast` 加上 `popover="manual"`（R098）清零 `stability-lint` 警告。
  4. 同步補齊 18 語系 7 組新 UI 鍵值並重建 `offline.html`（`v005`）。
- 2026-12-25（`v004`）：補齊公開回饋連結 `#feedback`（`webApps/feedback/?app=undercover-pass`）與標準 18 語系 `sitemap.xml` / `robots.txt`。
- 2026-12-25（`v003`）：對齊 `webapp-kit` `d6540e5`（新規核對：`aa964bef6207`）：
  1. `docs/KNOWLEDGE.md` 升級為四層黃金結構（願景／憲法／真人原話 → 給人看的技術真相 → 核心決策與踩坑 → 收件區），精簡 ≤ 150 行。
  2. 補齊 Open Graph meta（`og:type`、`og:title`、`og:description`、`og:url`、`og:image`）。
  3. 對齊共用 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）、全部主要互動按鈕 ≥ 44×44px、`:focus-visible`、`@media (prefers-reduced-motion: reduce)`。
  4. 修正 2 項 WCAG AA 對比度問題：`--text-3` 由 `#8D86A6` 提亮至 `#A39CBE`（在卡片 hover 背景達 `5.44:1`）；`.btn-red` 漸層改為 `#E11D48`→`#BE123C`→`#9F1239`（≥ `4.70:1`），`.reveal-role-pill.spy` / 選中投票標籤改為 `#BE123C`（`6.29:1`）。
  5. 統一微互動契約：Toast 改為 1.8s 自動淡出不擠動版面（手動複製失敗提示延長至 3.6s）、`clipboard.writeText` 失敗增加 `execCommand('copy')` 降級；新增 `?` 開說明快捷鍵、完善 `Esc` 關彈窗／推進揭曉／隱藏錯誤列、改名彈窗關閉後焦點精準歸還至玩家膠囊、阿拉伯語 RTL 戰報海報水平對齊修正。
  6. 防禦性前端：`setup` 新增 `schemaVersion: 1`、加入全域 `error` / `unhandledrejection` 逃生出口 `#errorBoundary`（18 語系文案＋「重新載入／重設設定」自救按鈕，採 `location.replace(location.href)` 相容離線版靜態規則）。
  7. 新增 `.github/workflows/verify.yml` 與 `tools/smoke.mjs`。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **GitHub 公開清單（`webApps`）**：本輪依協調者指示未修改，待協調者統一批次同步至 `v003`（並一併補齊先前待辦：移除 `data-beta`、更新簡介、在 `webApps/directory-view.js` R037 白名單加入 `'/undercover-pass/'`）。

## 本機預覽、測試、建置及發布指令
```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/undercover-pass`（公開，`main` 分支，GitHub Pages 根目錄 `/`）。
- 正式網址：`https://peterkuo.github.io/undercover-pass/`。
- `v003` 本機提交與推送狀態：提交後回填至回報檔（依 Git `HEAD` 與 `origin/main` 核對）。

## 如何查核線上版本與本機待發布內容
- 核對 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`，並查 `gh api repos/peterkuo/undercover-pass/pages/builds/latest`。
- 裝置連網開啟 `https://peterkuo.github.io/undercover-pass/version.js` 應顯示 `const RELEASE = 'v003';`，頁首顯示 `v003 by TaiOne`。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`，固定路徑 `/undercover-pass/`（排除參數、離線使用與私人資料）。
- Google Search Console 驗證標籤尚未設定。

## 已測項目與結果、實機待測項目
- 2026-12-26 `v005` 自動化驗收（全部通過）：
  - `node tools/prepare-preview.mjs`：產出 `Preview v005` 並重建 `offline.html`。
  - `node --test tools/verify.mjs`：**21/21 PASS**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs undercover-pass`：**0 error(s), 0 warn(s)**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs undercover-pass`：**5/5 gates PASS**。
- 2026-12-25 `v003` 自動化驗收（全部通過）：
  - `node --test tools/verify.mjs`：**21/21 PASS**（含新增 R2 基準守門、18 語系完整度、64 組詞庫、R037、R042、雙快取、GoatCounter 隱私、`history/v002.html` + `v001.html` 隔離與 `offline.html` 一致性）。
  - `node --check tools/smoke.mjs`：語法檢查 PASS。
  - Microsoft Edge 無頭瀏覽器 CDP 煙霧測試（暫存腳本測完已刪除）：**38/38 PASS** — `1280×800` 零溢位且「發牌開局」／「分享給朋友」首屏完整可見、OG meta 齊全、`--tap-min: 44px`、`?` 開說明與 `Esc` 關說明、R053 分享降級複製 Toast 顯示且 1.8s 後自動淡出零抖動、改名彈窗焦點精準歸還至玩家膠囊、`localStorage` `schemaVersion: 1` 重整還原與毀損 JSON 安全降級、4 人長按掀牌放開蓋牌 → 討論 → 處決 → 結算 `720×1280` Canvas 非空白、全域錯誤邊界 `unhandledrejection` 顯示與關閉、`390×844` 在 `zh-TW`/`zh-CN`/`en`/`ja`/`ar`(RTL)/`id` 全無溢位且全部主互動觸控目標 ≥ 44px、`ar` RTL 結算頁無溢位、`offline.html`（`v003`）與 `history/v002.html`（`v002`）`file://` 獨立開啟可用；0 `console.error`、0 `pageerror`、0 HTTP ≥ 400。
- 實機待測：iPhone/iPad Safari 長按防選字與頂部安全區、Android Chrome 主畫面安裝與 Web Share API 圖片分享、真機靜音鍵與鎖屏音效、以及 `webApps` 白名單同步後之實機 R037 流程。

## 已知限制與下一步
- 下一步：由協調者統一批次同步 `webApps` 公開清單至 `v003`（含移除 `data-beta` 與加入 R037 白名單）；GitHub Actions CI 首次推送後留意遠端執行結果。
- 視聚會需求評估是否為 `ja`/`ko` 另補原生內建詞包（目前可用「？」自訂詞組匯入任意語言）。
