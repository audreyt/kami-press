# 0.6.0

* Add an optional imported-edition kernel, typed slots, two-order reading
  checks, final-page receipts and single-owner handoff decisions. No
  built-in profiles. Run `node cli/edition.mjs REQUESTS MEASUREMENTS`
  with edition JSON Lines on stdin. See [the guide](docs/edition.md).
* Keep the original CLI, two generated modules and two-receipt API unchanged.
  `proof:check` additionally checks the new module. Verification now requires
  b2r 0.6.0 with `--release`; previous receipts are not accepted. The separate
  historical Mathlib experiment retains its own source pins.
* 新增可選的整期匯入、雙問、製版收據與單一交接規則，不內建設定檔。原指令與兩個生成模組
  不變。發行驗證改用 b2r 0.6.0，不沿用舊收據。[正體中文說明](docs/edition.zh-TW.md)
