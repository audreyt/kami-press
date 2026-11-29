# Integrating `kami-press` with `civic.ai/kami`

`civic.ai/kami` teaches small groups to keep an AI helper accountable across three concentric boundaries:

1. **Asked of the model** (standing instructions / prompts),
2. **Enforced by software** (tool permissions, tamper-evident integrity seals, deterministic verification gates, formally proved shipping rules), and
3. **Kept by people** (Four Questions charter, override ledger, human send approval, and sunset).

Within that progression (**Pack 2 → Pack 6**):

- **`uncommon-ground`** serves ephemeral assemblies finding consensus once.
- **`kami-paper`** serves ongoing circles sending personalised N-recipient letters (shared common floor + counterfactual `<aside class="for-you">`).
- **`kami-press`** (this repository) serves ongoing circles publishing a **shared one-sheet HTML periodical** (family daily, neighbourhood gazette, classroom weekly, civic digest) where every reader sees the exact same edition, using:
  - Tier 0 plain-text prompts for **Muse**, **Grok Bot**, ChatGPT/Claude Projects (`prompts/chat-project.{en,zh-TW}.md`),
  - Tier 1 agent CLI + zero-PII verification harness (`SKILL.md`, `cli/kami-press.ts`), and
  - Tier 2 Bend-verified autonomous loop (`kernel/press_kernel.bend`) with 3-layer delivery verification.

---

## Ready-to-Use Companion Snippets for `civic.ai`

Public repository: `https://github.com/audreyt/kami-press`.

### Suggested route endpoints under `civic.ai`
Mirror the existing pattern in `src/pages/kami/prompt-v1.md.ts`:
- `/kami/press-prompt.md` ← serves `prompts/chat-project.en.md`
- `/tw/kami/press-prompt.md` ← serves `prompts/chat-project.zh-TW.md`

### Suggested bullet under `#what-are-you-here-for` in `kami.md`
```markdown
- **Fork the architecture.** For people who want to build: the steps below, from [choosing what to run it on](#choose-what-to-run-it-on); [the portable instructions](/kami/prompt-v1.md) the Kami itself reads; the [JDD Kami repository](https://github.com/jdd-kami/jdd-kami); and [Kami Press](https://github.com/audreyt/kami-press) (a zero-PII periodical press kit with [chat-assistant prompt](/kami/press-prompt.md), `SKILL.md`, worked Elm Street example and Bend kernel).
```

### Suggested bullet under `#what-are-you-here-for` in `tw-kami.md`
```markdown
- **分叉這套架構。** 給想動手打造的人：從[選擇用什麼來跑它](#choose-what-to-run-it-on)開始的步驟、Kami 自己要讀的[通用指示](/tw/kami/prompt-v1.md)、[JDD Kami 程式庫](https://github.com/jdd-kami/jdd-kami)，以及 [Kami Press](https://github.com/audreyt/kami-press)（零個資報刊工具組，含[聊天助理編採指示](/tw/kami/press-prompt.md)、`SKILL.md`、榆樹街示範與 Bend 核心）。
```

### Alignment with Existing `civic.ai/kami` Family Newsletter Example (`line 210`)
- "writes only what was heard" → Law 1 (`engine/provenance.ts`)
- "checks each quote word for word against that issue's source list" → Verbatim substring gate (`checkProvenance`)
- "treats each person's consent as covering that topic only" → Law 2 (`press.json` member consent scopes + per-item `consent_scope`)
- "numbers each issue from the last one actually delivered; a file saved on disk does not count" → `lastProvenDelivery` (`status === "proven"`, three-layer delivery record)
