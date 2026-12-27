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

## An inspection a reader can repeat

**“I said you could print the words, not the photograph. What stopped you?”**

Start with the person's question, not the number of theorems. Ask a keeper to
show, privately, how they recorded the two permissions. Then inspect the
[shipping law](../LAWS.bend) `material_withheld_unprintable`. It proves that
an input marked unprintable stays on hold. It does not decide who could give
permission, read the person's message, or check the photograph on the page.
An incorrect `printable` flag can satisfy every theorem and still betray the author.

The [replay](opt-in-checks.md) uses no circle data. A keeper can show the rule
that ran, change one condition in a disposable copy and watch a named law fail.
For a real edition, ask separately for its consent check, page inspection,
override record and delivery evidence. Do not publish private traces or
low-entropy fingerprints of personal messages. A proof receipt is neither a
contributor's perspective receipt nor a payment record.

### Which decisions are executable?

The [replay kit](replay.md) separates the press's two production kernels,
the reference models, the Mathlib audit, and the two scripted histories.
The release check is also wired into the [actual host](release-guard.md).
Do not infer from the presence of a reference model that every adapter
implements it.

1. **[Corrections](../kernel/commitments/story_policy/README.md).** A revised story replaces the relevant slot. Adding a link
   to the unchanged text cannot close a correction. Bind the decision to the
   same issue, parent version, request and evidence. Test with a single link
   that points to two successive versions. A person must still judge whether
   the new text actually answers the correction.
2. **[Withdrawals and outstanding requests](../kernel/commitments/standing_word/README.md).** A withdrawn instruction stays
   out of future briefs. A request received during a draft remains outstanding
   unless it actually reached that run. Separately test revocation against
   already staged copies: removing a note from the next brief does not recall
   an edition. Recheck permission at the last point before release.
3. **[Permissions](../kernel/commitments/permit/README.md) and [handover](../kernel/commitments/delivery/README.md).** Share role and scope types, not the identity
   table. Use invented fixtures. A platform fan-out record is not an endpoint
   confirmation. Adapters must preserve that distinction.

For each port publish the statement, its assumptions, a failing example, the
proof receipt and an example of the host reading the right evidence. Start
in shadow mode with no power to send. A local group decides whether to try a
limited release, who can halt it and when the mandate ends.

### Read the six measures together

The [six measures](https://civic.ai/measures/) proposed by Audrey Tang and
Caroline Emmer De Albuquerque Green are public questions. The middle column
describes policy targets. See the individual statements under
[`kernel/commitments/`](../kernel/commitments/) for exactly which implications
and which concrete cases were checked. No theorem establishes field outcomes.

| Question | A rule a community could check | What still needs independent evidence |
|---|---|---|
| 1. Representation gap | Against an agreed roster, report missing groups and preserve dissent. Silence supplies no endorsement. | Who was missing from the roster? Could they participate safely? |
| 2. Promise fidelity | No credit without an assigned, authorised owner, resources and evidence of fulfilment under the agreed terms. | Could the owner really act? Did the remedy reach the person? |
| 3. Verified execution rate | Freeze the sample before inspection. Count each sampled decision once, only with a passed guard, reconstructible trace and release within scope. | Can another person reproduce the decision, stop the system and restore service? Was the sample representative? |
| 4. Trust under loss | Record a contested decision, remedy, regression case and follow-up separately. A closed ticket supplies no testimony. | Ask affected people what changed. Distinguish a resolved appeal from an exhausted appellant. |
| 5. Uncommon ground | Count distinct groups that participated and endorsed the same outcome. Pair the result with the original roster and gap. | Did anyone have to agree to stay in the room? Can dissenters leave with their records? |
| 6. Exit readiness | Expiry blocks new acts, not existing obligations. Handover conserves open cases without copying private histories. | Can the successor keep serving people after the old service is switched off? |

The strongest joint check is on the handovers. If a person contests a decision
just before a mandate expires, the old agent must lose its authority and the
appeal must still have an owner. A trace invariant can forbid dropping it.
Timely resolution additionally needs a clock, available people and resources.
An audit with no eligible observations should return “not measured”, never 100%.

In [Inside the Kami](https://civic.ai/inside-the-kami/), Audrey Tang distinguishes
reported claims from verified facts. Preserve that distinction through every
handover. Require an explicit new warrant to change a claim's status. Check
the whole chain's permitted effects, not just each specialist's permissions:
a reader of confidential data and a sender can together disclose it. A model of
negotiation can test a mathematical assumption; it cannot confer authority on
the negotiators.

### What a proof changes in the story

Consider the fictional flood assistant. The shadow run may recommend a
payment but cannot issue it. A canary may have a stricter rollback threshold
than the wider contract. An uncertain translation goes to a bilingual reviewer.
At sunset, the assistant stops acting and a person inherits unresolved cases.
These are candidate rules over events. The numerical thresholds belong to
the example, not to the proof system. Check that the rules can all hold
together, and that an eligible case actually has a path to help.

Now take ten sampled decisions. Nine pass every check. The tenth has no
trace. A rule can exclude that tenth case from the numerator without letting
it disappear from the denominator: 9/10, not 9/9. If all ten came from the
easiest district, even a correct calculation cannot establish city-wide
competence. A missing district is a finding under Pack 1, not a rounding error
under Pack 3. The community may challenge both the sample and the rule.

## Ready-to-Use Companion Snippets for `civic.ai`

### A companion for people arriving from the book

Keep the book's destinations and existing anchors stable in both languages.
Add a dated panel to Pack 3 next to the bridge inspection label. Link to it
from the other five measures and *Inside the Kami*. Do not silently replace a
claim when a rule changes. Preserve the version a reader encountered, its
counterexample and its corrections, alongside the current result.

> **Check this promise.** What did we promise? What did the rule actually
> check? Try an example that should fail. See what happened in practice.
> If the record is wrong, who can stop the next action and put it right?

> **查查這項承諾。** 當初答應了什麼？程式實際檢查哪一步？試一個應該被擋下的例子，再看現場發生了什麼。紀錄若有誤，誰能叫停下一步、把錯改回來？

Keep three labels independent: **proved under stated assumptions**,
**observed in this deployment**, **still open to challenge**. Put the plain
language claim and a concrete failure first. Offer the statement, replay
command, source version, assumptions and receipt underneath. If there is no
field audit, say so. A downloaded proof must never require private records.

Public repository: `https://github.com/audreyt/kami-press`.

### Rebuild a dated evidence kit

The two repositories do not depend on each other at build time. From this
checkout, with the tools in [the replay guide](replay.md) already installed
and `B2R_SOURCE` and `ANTT_MATHLIB` set to those trusted source directories:

```sh
set -eu
work=$(mktemp -d)
bun scripts/b2r-check.ts --json > "$work/core.json"
bash scripts/mathlib-check.sh "$B2R_SOURCE" "$ANTT_MATHLIB" > "$work/mathlib.json"
for dir in kernel/commitments/*; do
  model=${dir##*/}
  bun scripts/commitments.ts "$model" > "$work/$model.json"
done
bun scripts/replay-bundle.ts "$work" "$work/edition"
```

The assembler checks the inputs and evidence again. Do not accept a partial
run, or treat untrusted JSON as a substitute for replay. Inspect the contents
and attribution, including the generated runtime licences. The site importer
`node scripts/import-commitments.mjs "$work/edition"` runs **from the civic.ai
checkout**, with a new edition date selected there. It refuses to overwrite a
directory. Review the index digest, pin it in `scripts/sync-public.mjs`, update
the dated references and rerun the site checks. Retain earlier published
editions. Import is an explicit local step; it does not authorise publication.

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
