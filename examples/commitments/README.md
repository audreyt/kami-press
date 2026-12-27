# Who still owes a reply? 誰還欠一個回覆？

From the repository root, run these two local exercises:

```sh
bun examples/commitments/run.ts
bun test ./test/commitment-traces.test.ts
```

The first command writes one JSON document to stdout. It takes no arguments,
reads no case files and uses no clock or network. Look for `flood.steps` and
`gazette.steps`. Each event has an English and a `zh-TW` label. The command
exits non-zero if a script cannot finish or an advertised counterexample does
not stop at the changed event. The tests check *why* each attempt stopped.

## Flood assistant · 洪水機器人「河守」

This exercise follows the fictional flood-bot in the *6-Pack of Care* by
Audrey Tang and Caroline Emmer De Albuquerque Green. The percentages and
deadlines belong to that story. The roster, desk counts and late appeal are
illustrative inputs. They do not describe a city or set policy.

| Pack | Follow `flood:claim-7` |
| --- | --- |
| 1. Attentiveness · 覺察力 | A renter objects to the lease rule. A group is missing. A priority queue gives the claimant a human review, not a verdict. |
| 2. Responsibility · 負責力 | Record a wrongful denial, the 48-hour decision window and the resources for provisional help. A district rate above 25% calls for a pause. The general appeals trigger is above 20%. |
| 3. Competence · 勝任力 | The replacement rule can recommend but cannot pay in shadow. After a week, a stratified 10% trial has its own brake: 15% appeals fits, 16% requires rollback. |
| 4. Responsiveness · 回應力 | The paid translation test fails. Bilingual reviewers confirm the award after a retest. Check the supplement and other remedies separately. Leave the question of trust open. |
| 5. Solidarity · 團結力 | Renters and homeowners back **bilingual review**, not the original lease rule. Counting the same group twice fails. |
| 6. Symbiosis · 共生力 | Rehearse continuity, take one more appeal, stop at six weeks and transfer the current list. The housing office answers the appeal. The claimant still gets to judge the repair. |

The register predates the kiosk return. Even if every remaining group
endorsed the proposal, dropping a group cannot change what this round
claims. Follow `e:denial` → `e:appeal` → `e:repair` to check the original
rule version, the challenged decision and the named regression on the
candidate version. A green test of the old rule leaves the retest due.

## Elm Street Gazette · 榆樹街報

The [fictional charter](../elm-street-gazette/CHARTER.md) gives readers a
say and names a successor. In this invented sequel a reader corrects the
pantry hours and a poet withdraws a **new** piece before issue 2. Check
`e:rewrite`: the new notice has the same board but a different evidence ID.
The exercise requires the corrected wording in that slot, a matching parent
version, a keeper check and no withdrawn verse. Updating only the citation
fails. Version 1 remains ineligible for review. No edition goes out.

The successor confirms removal to the poet. The readers still need their
correction, and one asks whether the side door closes at noon too.

## Try another objection · 再提一次異議

Join on **`decisionId` and event `id` together**. Both scripts use `e:reply`.
`target` names an earlier event in that decision. Each ledger shows the
owner and origin of each outstanding duty. Expiry ends the machine's mandate.
A failed transfer leaves the people already responsible on the hook. A
successful transfer changes the owner, never the set of outstanding duties.
`complete` means the scripted milestones ran, even if replies are still due.

In a test, insert a `challenge` with a fresh event and duty ID on the
scenario's review route. A challenge before handover must appear in the
successor's list. A challenge afterwards belongs to the new owner.
`counterfactuals` shows the replacement input, first refusal and unchanged
ledger at that step. Replay stops there; nobody gets credit for a later step.

## Evidence boundary · 這能說明什麼？

`rules.ts` and `replay.ts` implement a small TypeScript model over trusted
fixtures, not a general intake validator or an implementation of the
[reference kernels](../../kernel/commitments/). They do not run Bend or b2r.
No theorem about a kernel proves this event order, the specimen inputs, or
this interpreter. The `reviewed`, funding, rehearsal and acceptance fields
stand for assertions by people. A trace cannot establish that they were true.
Ask who was left out, whether help arrived, whether the correction reached
readers and whether anyone could actually reach the successor.

這兩次演練只驗算假設情境。`complete` 代表情節走完，不代表未結事項歸零。
交接若失敗，舊系統仍須停用，原負責人仍要回覆。讀者或申請人可以用決策與
事件編號指出哪一步有誤。補助是否到手、更正是否送達、接班人能否受理異議，
都得另外向當事人查證。
