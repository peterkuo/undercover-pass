# undercover-pass 專案知識庫

> 最後壓縮日期：2026-12-26（`v005` 評審團 Top 3 修繕）
> 本檔為 `undercover-pass` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無；`webApps` 公開清單同步待協調者批次處理）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 聚餐、酒館、露營現場只需一支手機即可 3 秒開局的防偷窺「誰是臥底」派對桌遊：零帳號、零連線、零廣告、離線可玩，並能一鍵產出 9:16 MVP 戰報海報分享給朋友。

### 🏛️ 不可動憲法原則
- 防偷窺卡片必採「長按掀牌、放開／切頁／失焦瞬間蓋牌」，且未看詞鎖定「下一位」；僅 `.secret-card` 停用選字／長按選單，其餘頁面文字自由選取複製。
- 秘密詞彙與當局進行狀態只存記憶體，絕不寫入 `localStorage`、不放進分享網址或統計。
- 不使用無聲音訊防休眠；所有音效僅於使用者互動時由 WebAudio 即時合成。
- 正式版（自 `v002` 移除 `Beta`）維持零外部執行期 CDN 依賴，頁首固定顯示純文字 `vXXX by TaiOne`。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-25`：授權全面升級最新 `webapp-kit` 規範（`d6540e5`）、打磨既有 UI／互動、封存舊版、`git commit` 與 `git push`（發布 GitHub Pages）並留下完整交接與知識庫文件。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 專門用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來升級選項，供使用者隨時據以下決定。

- `2026-12-25`｜`history.mjs` 隔離正則與 `localStorage` 限制｜歷史封存工具用正則把 `localStorage.getItem/setItem/removeItem(` 改寫為帶版本前綴的獨立鍵，若出現 `localStorage.clear()` 或註解提到 `localStorage`／`sessionStorage`／`fetch(` 會直接拒絕封存｜必須一律透過 `readStore/writeStore/removeStore` 單鍵操作。
- `2026-12-25`｜`offline.html` 禁用 `location.reload`｜離線單檔的靜態守門禁止 `location.reload`（防止誤植自動重載更新邏輯），因此全域錯誤逃生出口改用 `location.replace(location.href)` 進行手動自救重整｜線上與 `file://` 均可安全重整而不觸發靜態誤判。
- `2026-12-25`｜詞庫語系範圍｜遊戲 UI、說明與殼層完整支援 18 語系（含 `ar` RTL），但內建 64 組雙詞庫僅提供 `zh-TW`/`zh-CN`/`en`（其餘 15 語系預設英文詞庫，可於「？」展開自訂詞組匯入任何語言）｜未來若聚會需求集中，可評估為 `ja`/`ko` 增補原生詞包。
- `2026-12-25`｜音效與背景計時限制｜手機靜音鍵、鎖屏或切出 App 可能導致倒數音效無聲，且網頁不可用無聲音訊保活；討論倒數採 `Date.now()` 時間差而非 `setInterval` 遞減，切回前景立即校正剩餘秒數。
- `2026-12-25`｜CI 遠端探測與本機網路｜本機環境偶有 `*.github.io` 連線逾時，GitHub Actions（`.github/workflows/verify.yml`）已將遠端 `pages-smoke` 設為 `continue-on-error: true`，實際部署狀態以 `gh api` pages build/deployments 為準。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-26`｜`v005` 評審團 Top 3 修繕｜自訂詞組常駐進 `#packGrid` 末格湊成 2×4 並改由獨立 `#customModal` 編輯（清空附 5 秒 Undo）；結算頁 `#btnPlayAgain` 改為唯一 `.btn-gold` 主鈕置頂、下載／分享並排、重複名單改預設收合 `<details>`；設定頁暱稱膠囊預設收合確保 4–10 人首屏露出發牌鈕；`startPeek` 採 `250ms` 長按門檻防誤觸、`#toast` 升級 `popover="manual"`（R098）。
- `2026-12-25`｜`v003` R2 規範升級與 WCAG AA｜補齊 OG meta、共用 CSS Tokens（`--bg`/`--surface`/`--ink`/`--accent`/`--line`/`--radius`/`--tap-min: 44px`）、`prefers-reduced-motion`、`SETUP_SCHEMA_VERSION = 1`、全域錯誤逃生出口 `#errorBoundary`、1.8s Toast、`?`/`Esc` 快捷鍵與 CI workflow（`tools/smoke.mjs` + `.github/workflows/verify.yml`）。
- `2026-12-25`｜`v002` 轉正與 R037 清單入口｜`sw.js`/`site.js`/`download.js` 辨認 `from=webApps` 強制走 `:browser` 快取並清參，不碰 `:manual` 安裝版；完成 64 組詞庫與 18 語系 UI，自 `v002` 移除 `Beta`。
- `2026-12-25`｜陣營防呆｜4 人局鎖定 1 臥底，調為 2 臥底自動升至 5 人，避免開局即平手死局。
- `2026-12-25`｜R053 分享配置｜設定主頁（`#btnShareApp`）與結算頁（`#btnSharePoster`）優先呼叫 `navigator.share`，不支援時依序降級 `clipboard.writeText` → `execCommand('copy')`，只帶乾淨正式網址或離線海報，失敗提示延至 3.6s 方便手動抄寫。

### 踩坑與解法（防重踩）
- `2026-12-25`｜暗底與紅鈕 WCAG AA 對比度不足｜舊版 `--text-3: #8D86A6` 在 `.pack-card:hover`（`#2D2742`）僅 `4.12:1`，`.btn-red` 中段 `#F43F5E` 配白字僅 `3.67:1`｜升級 `--text-3: #A39CBE`（≥ `5.44:1`）並將 `.btn-red` 漸層改為 `#E11D48`→`#BE123C`→`#9F1239`（≥ `4.70:1`），`.reveal-role-pill.spy` / 選中投票標籤改用 `#BE123C`（`6.29:1`）。
- `2026-12-25`｜`verify.mjs` 檢查外部連結誤報 R042 `moreApps`｜掃描 `index.html` 外部連結時須先呼叫 `stripMoreApps(html)` 精準放行唯一 R042 公開清單外連。
- `2026-12-25`｜`renderGuide()` 粗體索引｜`guide` 陣列為「標題(0) / 內文(1) / 重點(2)...」，修正為 `idx === 0 || idx % 2 === 0` 符合 R034。
- `2026-12-25`｜題包橫向排版與首屏高度｜6 大主題包採橫向緊湊排版，即使升級全部觸控區為 `44px`，仍微調 `.panel`/`.app-shell` 間距確保 `1280×800` 首屏無捲軸完整露出主按鈕與分享鍵。
- `2026-12-25`｜Canvas 長詞溢位與 RTL 海報｜使用 `fitText` / `drawClippedText` 防止長英文詞爆框；`v003` 補上 `ar` RTL 戰報名單左右對齊反轉。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無；`v003` 變更已壓縮整理進上述各層）
