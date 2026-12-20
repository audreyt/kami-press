# 否決與覆核紀錄（虛構示範範例）

- **共同守護者：** 蔡美雅、陳大偉；接班人：林若瑜。
- **紀錄範例：**
  - `志工協調員` — 要求對外文章直接附上官方公告頁面連結（`https://example.org/elm-street/tw/pantry-winter-hours`），不以社群轉貼文代替。
  - `班長` — 要求排班表預先考量接送孩子的時段，側門增設便箱。
- **本機驗證：**
  ```sh
  bun cli/kami-press.ts verify examples/elm-street-gazette-zh-tw examples/elm-street-gazette-zh-tw/issue-001.html \
    --evidence examples/elm-street-gazette-zh-tw/evidence/index.json
  ```
- **內骨架路徑（選用）：** `collect` → `desk` → 複製 `desk/copy.template.json` 當 `copy.json` 只填純文字 → `compose` → `verify`。已提交的 `copy.json` 綁定 `evidence/index.json` 的結構版本；連結、逐字投稿原文、日期和 HTML 標記都由控制器提供。
