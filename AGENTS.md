# undercover-pass 專案規則

此為獨立的 GitHub Pages Web App（誰是臥底・一機傳玩版 / Undercover Pass）。先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文（台灣）溝通。

- 每次施工先依共用開工流程檢查規範更新，再查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。
- 修改交付內容後，先核對 `origin/main`，於首次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置 `offline.html`，再跑 `node --test tools/verify.mjs` 與無頭瀏覽器煙霧測試。
- 正式發布前依共用規範確認版號（`v002` 等三位數版號）、Git 提交、GitHub Pages 推送、Local 測試清單與公開清單 `webApps` 同步。

## 本專案特有需求與例外

- **正式轉正（`v002`）**：已完成 64 組三語內建詞庫、18 語系完整遊戲介面、`？` 自訂詞組匯入與 R037 `from=webApps` 清單入口整合，並自 `v002` 起移除 `Beta` 標記（頁首顯示 `v002 by TaiOne`，公開清單 `webApps` 同步移除 `data-beta`）。
- **多語系範圍**：遊戲 UI（含設定／傳機／討論／處決／結算／戰報海報／自訂詞組／7 段說明）、共用殼層與 `tools/directory-names.json` 完整支援 **18 語系**；內建 64 組詞庫支援 `zh-TW`、`zh-CN`、`en`（其餘 15 語系預設使用英文詞庫，並可於「？」展開自訂詞組匯入任意語言）。
- **R037 清單來源辨識**：`sw.js`、`site.js` 與 `download.js` 支援 `from=webApps` 強制走瀏覽器快取更新語意並清除內部參數，不影響個別安裝版 `:manual` 快取。
- **防偷窺長按選字局部限制**：為避免手機長按牌面看詞時跳出系統選字或右鍵選單，僅在 `.secret-card` 自身啟用 `user-select: none`、`-webkit-touch-callout: none`、`touch-action: none` 與 `contextmenu` 攔截；頁面其他文字一律維持自由選取與複製。
- **R053 分享按鈕配置**：本 App 屬派對互動／戰報海報分享型，分享按鈕置於設定主頁與結算畫面（僅分享乾淨正式網址或離線產生的 9:16 PNG 戰報海報，絕不包含玩家暱稱或秘密詞彙）。
- **R042 離線單檔外連放行**：依 R042 在 `offline.html` 保留唯一且需使用者主動點擊才連線的 `moreApps` 公開清單連結，`tools/history.mjs` 與 `tools/verify.mjs` 精準放行該筆連結。
- **視覺定位**：深夜酒館風格（`#13111C` 深藍紫底、琥珀金 `#F59E0B`、警戒紅 `#F43F5E`、平民綠 `#10B981`），單欄置中 `max-width: 480px`，優先服務 390px 手機一機傳玩與單手拇指操作。
