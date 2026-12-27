# Check a promise · 查查這項承諾

**27 December 2026, revision 2 · 2026 年 12 月 27 日，第二版**

This is a proof kit, not a copy of a deployment. It contains no personal
records. The flood assistant and the Elm Street Gazette are fictional. Do
not supply real claims or messages. The examples cannot send anything.

這是驗算包，不是服務部署。洪水機器人和《榆樹街報》都是虛構案例，
不需要任何真實申請、通訊或授權紀錄。範例不會寄出訊息。

Revision 2 keeps the [first edition](https://civic.ai/assets/commitments/2026-12-27/replay.zip)
available unchanged. Try removing a group from the frozen roster, or
presenting a passing regression for a different rule version. Neither earns
credit. The delivery notes also correct the account of the 0.5.0 recorder:
a send receipt alone never proves delivery, including in a legacy workspace.

第一版保留原檔。第二版可以試兩件事：從原名冊抽掉一個群體，或拿另一版
規則通過的測試來結案。兩者都不算數。遞送說明也已更正：即使沿用舊設定，
0.5.0 也不會只憑寄件收據就認定已送達。

## Follow one decision · 跟著一件決定走

Open `evidence/traces.json` without installing anything, or use Bun 1.4.4:

```sh
bun examples/commitments/run.ts
bun test ./test/commitment-traces.test.ts
```

In `flood.steps`, find the last appeal. Who inherits it when authority ends?
In `gazette.steps`, find the withdrawn verse and the correction to the opening
hours. Why does the successor still owe two replies? Read the `counterfactuals`
beside each example. They change one event at a time. `complete` ends the
exercise; it does not close every duty. This TypeScript exercise is not a
theorem. See `examples/commitments/README.md`.

只想閱讀，打開 `evidence/traces.json` 就好。每一步都有雙語說明。
在 `flood.steps` 找出最後一件申訴，看看權限到期後誰接手。
在 `gazette.steps` 找撤回的詩和更正的時間。為什麼接班人還欠兩個回覆？
對照 `counterfactuals`，每次只改一件事。`complete` 代表演練結束，
不是所有義務都已履行。這份演練用 TypeScript 寫成，不是數學定理。

## Replay a rule · 重跑規則

Use a trusted installation of **bend2rattle 0.5.0** (`b2r`), Bun 1.4.4,
Git, Clang and Rust with the `wasm32-unknown-unknown` target. The setup
commands fetch the pinned dependencies if absent. They need a network on
first use. Subsequent checks use local tools. Review the source before running.

先備妥可信任的 b2r 0.5.0、Bun、Git、Clang 和 Rust，含上述 Wasm 目標。
首次安裝可能連網下載相依工具。請先檢查程式碼，再執行。

```sh
b2r setup
b2r setup --antt
bun bend-kernel.ts --setup
bun scripts/commitments.ts attention
```

Read `kernel/commitments/attention/LAWS.bend` and `mutants/mutations.json`.
One edit counts a documented objection as support. Another revives an old
yes after a correction. The check requires the specified statement to be
refuted on each changed copy. A crash, a timeout or a failed search for a
proof is not a counterexample. Compare `evidence/attention.json` with the new
output. Look at law names, assumptions and results, not machine-dependent timings.

先看第一力的 `LAWS.bend` 和 `mutants/mutations.json`。一個改動把反對
算成贊成，另一個在更正後仍沿用舊的贊成。兩次都必須反駁指定的命題，
程式當掉、逾時、找不到證明都不算。請比對命題、前提和結果，不必比執行時間。

```sh
bun scripts/commitments.ts
bun scripts/b2r-check.ts --json
```

The first command checks all the reference models, or supply one or more
directory names under `kernel/commitments`. The second checks the two press
kernels and requires byte-identical generated JavaScript. Both check Bend
proofs separately from AnTT. `unproved-allowed` in a `verify` receipt refers
to the statement-only *input to that second checker*. Require exit zero.
AnTT checks the mathematical definitions. No cache, holes or axioms are
allowed for these laws. The local tools and native natural arithmetic are
trusted. Finite Bend, Wasm and Rust-projection comparisons are examples,
not a proof of machine code. A receipt is not a signature.

第一行檢查所有參考模型，也可指定目錄名。第二行驗兩個編報核心，
並逐位元比對重新產生的 JavaScript。Bend 和 AnTT 分開檢查。
收據中的 `unproved-allowed` 只表示第二個檢查器從命題開始獨立驗證。
兩者都須正常結束。這些命題不接受公理、證明缺口或快取結果，
仍信任本機工具和自然數原生運算。有限次執行比對不能證明機器碼等價。
收據也不是數位簽章。

## Separate Mathlib audit · 另驗 Mathlib

Use trusted local source checkouts of `audreyt/bend2rattle` at
`8621d1be0d4b6b9be4dda3a5e521897d7d5a0671` and `punnerud/rattle` at
`f2418174fb19e84671bcca724cf200d141f83dbe`. Substitute the local paths:

```sh
bash scripts/mathlib-check.sh /path/to/bend2rattle /path/to/rattle/antt/mathlib
```

Read `kernel/mathlib/src/Lib.antt` and `Execution.antt`. One proof uses the
shipping kernel's hard-blocker count. The other is an independent mathematical
model of a frozen sample. It does not prove that a real auditor drew a fair
sample, nor that every implementation agrees with this model. The project
uses no axioms; the dependencies reach excluded middle (`Prim.Axiom.lem`).

請把路徑換成本機的原始碼目錄。第一份證明引用出刊核心的阻擋項目計數，
第二份獨立處理固定抽查名單。這不證明抽樣公平，也不證明其他實作與模型相同。
專案本身未用公理，相依模組用到排中律。

`Exchange.antt` adds two finite illustrations for *Inside the Kami*.
Given two states with integer masses and feasible offers, accept the smaller
offer in each direction and retain the rest. The flows agree and the masses
stay fixed. Both offers may be zero: balance alone guarantees no mixing.
In a separate example two choices cost zero if they agree and one otherwise.
The four costs cannot be written as two individual integer costs added
together, even after a common shift: the two diagonal sums would have to
equal the two off-diagonal sums. This is a fact about a particular table,
not a proof of any research programme or a mandate for consensus.

`Exchange.antt` 的兩個小例子補充〈地神之內〉。兩個狀態各有整數份額，
各自提出不超過持有量的交換量。雙向都取較小者，其餘留在原處，份額就不變。
雙方都不提議交換也符合平衡，所以平衡不保證交流。另一例把兩人選擇相同的
成本訂為零、不同訂為一。這張二乘二表格無法拆成兩個人的整數成本相加，
即使允許共同平移也不行。這只證明這個例子，不替人決定是否要追求共識。

## Contest the record · 提出修正

The six measures are proposals by Audrey Tang and Caroline Emmer De Albuquerque
Green. *Inside the Kami* is by Audrey Tang. The rules here are examples, not
the only interpretation. Name the edition, model, law and smallest fictional
case that exposes the problem. Use **The Trace** on the relevant civic.ai page
to contact the stewards. Do not post private evidence.

關懷六力各項衡量方式由唐鳳與 Caroline Emmer De Albuquerque Green 提出，
〈地神之內〉作者為唐鳳。這裡的規則是一種實作，並非唯一解讀。
提出修正時請註明版本、模型、命題，以及能重現問題的最小虛構案例。
請從 civic.ai 該頁的「紀錄」聯繫守護者，不要公開私人證據。
