# kami-press

A shipping-decision kernel proved in [Bend](https://bend-lang.com) and executed as generated JavaScript — the pattern for putting a formally verified state machine inside an agent pipeline without trusting the model, the launcher, or the network at gate time.

Direction is Bend→JS: `kernel/press_kernel.bend` is the sole executable source of every shipping decision. `kernel/press_kernel.ts` is a typed adapter (public API, string codecs, integer validation) with no decision branches. `kernel/press_kernel.generated.mjs` is compiler output, never hand-edited.

## Layout

- `kernel/press_kernel.bend` — the decision kernel: routes, verdicts, budgets, QA rounds, repair loop, evidence completeness, finalize gates. Pure decisions over already-observed values; no I/O, no clock.
- `LAWS.bend` — stated claims about the kernel (codec round-trips, budget monotonicity, fail-closed precedence).
- `PROOF.bend` — discharges every law. Zero holes, zero unsafe definitions, or the gate refuses.
- `kernel/press_kernel.ts` — TypeScript boundary adapter + historical API.
- `kernel/press_kernel.generated.{mjs,d.mts}` — Bend-emitted runtime and its hand-written ABI declarations.
- `bend-kernel.ts` — the gate. `--setup` fetches the checksum-pinned compiler once; `--check` proves and verifies byte-identical output; `--write` regenerates atomically.
- `bend-compiler.lock.json` — pins the exact compiler revision (sources + per-file hashes).
- `test/kernel-hardening.test.ts` — adapter boundary tests: blocker precedence, escalation, clamps, Nat/list codecs, invalid numerics.
- `docs/bend-idioms.md` — the Bend checker idioms this kernel paid for.

## Workflow

```sh
bun install                  # typescript + bun types for the adapter/tests
bun run setup:bend           # one network fetch of the pinned compiler into the user cache
bun run proof:check          # prove + verify generated runtime byte-identical (the gate)
bun test && bun run typecheck
```

To change decision logic: edit `kernel/press_kernel.bend` (and `LAWS.bend`/`PROOF.bend`), run `bun run build:kernel`, re-prove. The gate freezes one byte-set for proof and codegen, rejects nonlocal/foreign imports, pins the import graph to kernel/LAWS/PROOF/Base, and refuses a stale artifact rather than rebuilding it. Invoke it by path (`bun bend-kernel.ts --check`), never via an npm script name a tampered manifest could rewrite.

## Trust boundary (not proved)

Filesystem, wall clock, child processes, model output, external delivery. Proofs cover the kernel's decisions only; the adapter validates the JS/Bend boundary (safe integers before BigInt, string codecs, JS arrays → Bend lists).

## Provenance

Extracted from a private automated-publishing pipeline; the kernel vocabulary (pass/rewrite/repair/stop, PASS/FAIL, QA rounds) is the worked example. No product data, credentials, or personal information in this tree — verified by the owner-path / product-name / family-name sweep in acceptance.

## Licensing

All files are dedicated to the public domain under CC0-1.0 (see LICENSE) — **except** `kernel/press_kernel.generated.mjs`, which embeds the Bend compiler runtime and remains under Apache-2.0 per the license block in its header.
