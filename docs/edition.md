# Imported editions

[臺灣正體中文](edition.zh-TW.md) · [Invented copy](../examples/editions/README.md) · [Types](../kernel/edition/kernel.generated.d.mts) · [Laws](../kernel/edition/LAWS.bend)

There is no default publication. The two examples have deliberately odd
settings, not operational advice. From the repository root, without network
or a sender:

```sh
d=examples/editions
jq -c . "$d/prism.json" "$d/fold.json" |
  node cli/edition.mjs "$d/requests.jsonl" "$d/measurements.jsonl"
```

Expect `Ship` with keys 73 and 81. These are candidates, not deliveries.
Use `jq -c '.stories.head.primary.body = 0'` in place of `jq -c .` and
both return `Hold(SourceGap,1)`. An index starts at one, or zero for the
whole edition. A hold is a valid result, not a process error.

## Three inputs, three responsibilities

`readEdition(requestJSON, editionJSON, measurementJSON)` in
[`read.mjs`](../kernel/edition/read.mjs) reads one UTF-8 JSON string per
argument. The CLI reads corresponding lines in order. Malformed or unequal
batches fail before writing any verdict. A line is one record, not a
combined envelope. Use unique keys before parsing: JSON decoders can lose
duplicates. Numbers are nonnegative integers below 2^48; lists are `Nil`
or `Con(head,tail)`. Reject exceptions, never use partial output.

1. **Operator** freezes the independent day, profile and expected seal.
   Supply language (`Local` or `Both`), story and claim caps, maximum age,
   minimum weight, incidental clock cap, image and repair caps. Set the reader
   identity, confidence threshold, score floor, choice count and desired
   zero-based choice in advance. Supply the allowed section IDs, required
   flags, fact/interpretation flags and per-block reference cap. No paper
   gets a preset. Use consecutive civil days, not YYYYMMDD.
2. **Intake** builds an `Edition` from independently observed source,
   permission and reading records. It is not a writer's self-report. Keep
   the existing `classify`, `seat` and positive exact coverage check. Submit
   selected ordinary copy in descending weight, ties stable. `slot` uses
   permission, nonzero weight and zero-based ordinal only; it is no approval.
   `inspect` checks the actual list against the profile. Trim text before
   measuring. Each primary needs a page, URL, label, date, successful fetch
   and body. IDs, primary URLs and primary pages are distinct across stories;
   this does not detect similar events. Background may be older and may
   recur as a primary if independently eligible. A block anchors to its
   first reference. Use a positive, unique section key, once per book.
3. **Independent measurement** supplies a record containing `editionSha256`
   (lowercase hex of the exact edition line without CR/LF), `stages` (the
   eight flags of the original kernel) and `receipt` (the typed receipt
   without `stages`). The reader hashes the line and calls the existing
   `mayFinalize`; it does not accept a finalization Boolean on the wire.
   Measure the selected page itself: static QA, offline operation, all
   applicable controls working, no missing, nested, obscured or misplaced
   content, explicit text-only or reviewed pictures within the cap, and
   passing panes at 320/360/375/390/1280 in order.

Protect the two file inputs separately from copy. The CLI cannot authenticate
their origin. If one party controls all inputs it can fabricate a pass.
**The edition digest does not hash the HTML.** Recompute evidence, profile,
HTML and kernel digests at handoff. Assign each distinct complete value
one positive key, with zero reserved for absence. Both sides must share the
same persistent table. `decide` compares corresponding **keys**, not files.

Ask one question about one passage in two orders. Bind both answers to the
same actual prompt and evidence outside the kernel. Both actor keys must
match the writer and the reader. Require confidence in the configured
range through 100. `Confirm` expects raw positions 1 then 0 in `[no,yes]`
and its reverse. `Choice` expects the frozen position and its mirror.
`Score` expects the same numeric label twice, at least the positive frozen
floor and at most 100. Missing or conflicting answers hold. Removing a
supplement requires notice and remeasurement. Hand-set pages get no bypass.

## One owner

Use the [desk check](desk-check.md) for style. `readRework` takes the
profile, count already used and repeated-fault flag. Repetition or exhaustion
stops the attempt. Only safe candidates may enter `settle`. Check the final
bytes again.

* Under the publication lock use `reserveEdition(journal,budget,request,
  edition,measurement)` on JSON strings. It derives the verdict itself.
  `readReserve`, `readRecord`, `readWithdraw`, `readCorrect` and `readRework`
  check types, not authority. `readReserve` is for **trusted** recovery
  records only: it accepts a well-shaped `Ship` even without evidence.
  Never give it a verdict from a writer. Raw generated functions are not
  JSON decoders and may coerce invalid inputs.
* `Open` selects new work only strictly above the time reserve. Every
  candidate hold, even wrong day or revoked story permission, may select
  a separately authorized legacy page. Use zero if none. **For a global
  veto, withdraw first**, before considering either page. An unanswered
  timeout is a worker failure, not a late second sender.
* Atomically persist the returned journal before one transport call.
  `Sending` without a matching receipt means reconcile. `Sent` means
  service acceptance only. `Recalled` preserves the old key, including an
  uncertain send; it cannot retrieve copies. Non-open terminal states do
  not retry. No eligible candidate leaves a terminal `Refused`.
* `correct` returns only an **Action**. It can propose more than once.
  Under the same lock create or load **one** journal keyed by original and
  correction ID, initially `Correction{original}`. Never recreate it as
  `Open`. On this path the kernel refuses an unchanged page and never falls
  back, even if given a legacy key.

**Proved:** the stated equations over typed inputs. Some quantify over all
receipts; the complete successes are concrete witnesses, not a universal
safety theorem. `bun run proof:edition` checks the generated bytes and
fresh b2r 0.6.0 core/AnTT evidence against the frozen sources, targets and
cases. **Tested:** JSON and CLI behavior, named counterexamples and
[three-backend cases](../kernel/edition/cases.json). **Practice, not proof:**
honest evidence, interpretation, rights, identity, independent review,
clock, real rendering, locking, hashes, filesystem, transport and recovery.
No binary-equivalence or exactly-once network guarantee.
