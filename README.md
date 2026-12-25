# kami-press

A portable, zero-PII periodical press kit powered by a formally verified [Bend](https://bend-lang.com) shipping-decision kernel (`kernel/press_kernel.bend`).

Designed so any group — from two keepers using **Muse** or **Grok Bot** in a private project, to an open coding agent (**OpenClaw**, **Hermes Agent**, **OpenCode**, **Pi**, Codex, Claude Code), to a scheduled unattended press server — can run the same disciplined workflow:

- **Heard-only evidence & verbatim quotes** ([`METHODOLOGY.md`](METHODOLOGY.md) / [`METHODOLOGY.zh-TW.md`](METHODOLOGY.zh-TW.md))
- **Scoped consent & hard privacy floor** (external `$KAMI_PRESS_HOME`; zero circle data in the repository)
- **Zero-JS mobile-first HTML** with OKLab accent-decay contrast checks, scrubbed rasters, and aligned calendar weekdays
- **Formally verified shipping decisions** compiled from Bend (`LAWS.bend` + `PROOF.bend` → `kernel/press_kernel.generated.mjs`)
- **Endoskeletal desk** — before any copy is written, proved kernel rules assign each frozen evidence item its material (`copy`, `verbatim`, `calendar`, `hold`) and seat (`lead`, `second`, `brief`, `verbatim`, `calendar`). The writer fills plain-text slots in a typed `copy.json`; the controller composes links, dates, verbatim text and markup, and the usual gates still verify the issue
- **The desk check** — a second proved kernel ([`kernel/desk-check/`](kernel/desk-check/LAWS.bend)) reads the finished page and returns one that is a log: a program change that leads over the circle's own news, item after item that opens with a clock time, a story that outgrows its source, somebody's work told as another's. After two returns the lightest version goes out with its faults named, so a rule about style never costs the readers their paper ([`docs/desk-check.md`](docs/desk-check.md))
- **Three-layer delivery accounting** (`send_receipt`, `platform_record`, `endpoint_confirm`) so files on disk never masquerade as sent editions

---

## Three Progressive Tiers

1. **Tier 0 — Chat Assistants (Muse, Grok Bot, ChatGPT/Claude Projects):** Paste [`prompts/chat-project.en.md`](prompts/chat-project.en.md) or [`prompts/chat-project.zh-TW.md`](prompts/chat-project.zh-TW.md) to draft `CHARTER.md`, `CONSENT.md`, and `EDITION.md`. Zero installation required; the prompt includes a plain Keeper Pre-Send Checklist for limits that software in a chat window cannot enforce.
2. **Tier 1 — Portable Agent Skill & CLI:** Follow [`SKILL.md`](SKILL.md) and drive `kami-press init | collect | desk | compose | verify | stage | confirm-send | record-delivery` against an external `$KAMI_PRESS_HOME`.
3. **Tier 2 — Always-On Autonomous Server:** Combine WAL-safe SQLite snapshot retries (`engine/sqlite_snapshot.ts`), standard CAP 1.2 alert feeds (`engine/cap_alerts.ts`), the multi-width headless browser gate (`emitBrowserGateScript`), and automated Bend-kernel verification loops.

For *personalised per-recipient relational letters* (identical shared layers plus a labelled `<aside class="for-you">`), see sibling skill **`kami-paper`**. See [`docs/civic-ai-integration.md`](docs/civic-ai-integration.md) for how both sit on [`civic.ai/kami`](https://civic.ai/kami/).

---

## Repository Layout

- `SKILL.md`, `METHODOLOGY.md`, `METHODOLOGY.zh-TW.md` — portable charter, three laws of sourcing, role separation, and Ten Rules / 十條守則.
- `prompts/` — Tier 0 standing instructions (`chat-project.en.md`, `chat-project.zh-TW.md`).
- `schemas/` & `templates/` — Draft 2020-12 schemas (`press`, `evidence`, `delivery`, `structure`, `copy`) and zero-JS HTML starter.
- `kernel/` + `LAWS.bend` + `PROOF.bend` + `bend-kernel.ts` — Bend-proved shipping decision state machine, the endoskeletal desk seating rules, and offline byte-identity compiler gate.
- `kernel/desk-check/` + `engine/desk_check.ts` — the desk check: its laws, its proofs, invented papers, and the reader that takes facts from a finished page.
- `engine/` — zero-dependency TypeScript engine (`types.ts`, `sqlite_snapshot.ts`, `cap_alerts.ts`, `color.ts`, `media.ts`, `html_utils.ts`, `provenance.ts`, `structure.ts`, `gates.ts`, `workspace.ts`).
- `cli/kami-press.ts` — local CLI entrypoint (`bun cli/kami-press.ts`).
- `scripts/pii-audit.ts` — two-layer zero-PII and secrets scanner (`--denylist` supports external private filters without storing private terms in git).
- `examples/` — synthetic worked examples aligned with `civic.ai/kami`'s fictional Elm Street circle (`elm-street-gazette/` in English and `elm-street-gazette-zh-tw/` in Traditional Chinese).

---

## Quickstart & Verification

```sh
git clone https://github.com/audreyt/kami-press.git && cd kami-press
bun install
bun run setup:bend         # one offline-pinned Bend 2.0.41 setup
bun run check              # proof:check + typecheck + bun test + audit:pii
# Optional: `bun link` to expose `kami-press` on PATH (matches SKILL.md examples)

# Verify the synthetic worked example end-to-end:
bun cli/kami-press.ts verify \
  examples/elm-street-gazette \
  examples/elm-street-gazette/issue-001.html \
  --evidence examples/elm-street-gazette/evidence/index.json

# Endoskeletal desk on an isolated copy: collect freezes evidence, desk assigns seats,
# the writer fills plain-text copy.json, compose emits the issue, verify checks it
work=$(mktemp -d) && cp -R examples/elm-street-gazette/. "$work/" && rm -rf "$work/runs"
bun cli/kami-press.ts collect "$work" --target 2026-12-01 --run r1
bun cli/kami-press.ts desk "$work" --run r1        # writes desk/structure.json + copy.template.json
bun cli/kami-press.ts compose "$work" --run r1 --copy "$work/copy.json"
bun cli/kami-press.ts verify "$work" "$work/runs/r1/desk/issue-001.html" --run r1
rm -rf "$work"
```

---

## Licensing

All files in this repository are dedicated to the public domain under **CC0-1.0** (`LICENSE`), **except** `kernel/press_kernel.generated.mjs` and `kernel/desk-check/kernel.generated.mjs`, which embed the Bend runtime and carry the **Apache-2.0** license block in their headers.
