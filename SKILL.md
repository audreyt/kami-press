---
name: kami-press
version: 0.5.0
description: Portable, zero-PII community and family periodical press powered by a formally verified Bend shipping kernel. Works across zero-code chat assistants (Muse, Grok Bot, ChatGPT/Claude Projects), coding/agent CLIs (OpenClaw, Hermes Agent, OpenCode, Pi), and autonomous servers. Use when a bounded circle wants a shared single-sheet periodical; for personalised per-recipient letters with an individual aside, use kami-paper.
---

# kami-press: Portable Periodical Press for Known Circles

To audit the rules, run `bun run proof:b2r` with b2r 0.5.0 and its pinned AnTT installation.
The [two receipts](docs/opt-in-checks.md) cover decisions on supplied inputs. Never treat them as consent, proof of a story, permission to send, or evidence of delivery.

> Motto rule: keep one fixed editorial motto verbatim in both header and footer. Let layout structure stay calm while content, seasonal note, and a single issue accent colour turn cleanly each edition.

**kami-press** turns small-circle notes, group messages, public links, calendar items, and official alerts into a calm, mobile-first, single-file HTML periodical without inventing facts, stretching consent, reusing yesterday's quotes silently, or losing delivery accountability.

Its shipping state machine (`kernel/press_kernel.bend`) is formally proved in [Bend](https://bend-lang.com) and compiled to offline JavaScript (`kernel/press_kernel.generated.mjs`). Decisions over review blockers, repair loop termination, and finalisation attestation live in that proved kernel, not in an LLM prompt. The same kernel also carries the **endoskeletal desk** rules: before copy exists, it assigns each frozen evidence item its material (`copy` / `verbatim` / `calendar` / `hold`, consent and freshness first) and seat (`lead` / `second` / `brief` / `verbatim` / `calendar`), and the controller composes the HTML from the writer's plain-text `copy.json`. A second proved kernel, the **desk check** (`kernel/desk-check/`), reads the finished page and returns one that lists its sources instead of telling what the day was about.

---

## Route First: Which Skill Fits?

| Need | Use | Why |
|---|---|---|
| One shared periodical sheet read identically by everyone in a family, neighbourhood, club, or classroom | **kami-press** (this skill) | One shared issue HTML (`1 -> N` shared edition), provenance & quote gates, single-accent rotation, delivery proof |
| Recurring letter with a shared opening plus a personalised per-recipient `<aside class="for-you">` and counterfactual attribution | **`kami-paper`** | Enforces identical shared folds outside the declared personal block and Five Rights reply handling |
| Broadcast newsletter, growth funnel, or anonymous public subscriber list | *Not this skill* | Refuses subscriber profiling and ungrounded copy |

---

## Three Progressive Tiers from One Package

Start at the lightest tier that meets your harm model:

1. **Tier 0 — Chat Assistants (`Muse`, `Grok Bot`, ChatGPT/Claude Projects, Gemini Gems)**
   - Copy [`prompts/chat-project.en.md`](prompts/chat-project.en.md) (or [`prompts/chat-project.zh-TW.md`](prompts/chat-project.zh-TW.md)) + [`templates/charter.md`](templates/charter.md) into project standing instructions.
   - No terminal or connectors needed: reads only what keepers paste/upload, drafts a zero-JS HTML sheet, and prints a **Keeper Pre-Send Checklist**.
   - **Honesty rule:** in a plain chat interface without sandboxed tools, software cannot lock files or verify delivery; the human keeper enforces cutoff dates, visually inspects mobile rendering, and optionally validates saved HTML locally via `kami-press verify`.

2. **Tier 1 — Portable Agent Skill (`OpenClaw`, `Hermes Agent`, `OpenCode`, `Pi`, `Codex`, `Claude Code`)**
   - Uses the included TypeScript engine + `kami-press` CLI operating strictly inside an external `$KAMI_PRESS_HOME` workspace directory (never inside the skill repo).
   - Freezes an `evidence/index.json` bundle, creates a sandboxed editorial desk with a protected-state integrity seal, runs deterministic static + provenance + Bend-kernel gates, stages a read-only (`0400`) snapshot, requires multi-flag human approval before send, and advances issue numbers **only** on proven delivery.

3. **Tier 2 — Always-On Autonomous Server**
   - Adds scheduled intake with WAL-safe SQLite snapshot stability checks and torn-snapshot retries (`engine/sqlite_snapshot.ts`), standard **CAP 1.2** XML regional alert feeds with fail-closed fallback (`engine/cap_alerts.ts`), five-width browser QA in an isolated installed Chrome (`kami-press browser-qa`, running the gate of `emitBrowserGateScript`; see [`docs/opt-in-checks.md`](docs/opt-in-checks.md)), and 3-layer delivery verification (`sent/*.delivery.json`).

---

## Governance Before Automation

### 1. The Four Questions Gate
Before collecting material or setting up any schedule, the circle answers four questions together in `CHARTER.md`:

1. **Who keeps it?** Named accountable individuals (with named backups), not just a handle or committee title.
2. **What harm could a breach cause?** Count broken trust and leaked private context as seriously as credentials.
3. **Who can override or stop it?** Any circle member may challenge copy or withhold consent; at least two keepers must be able to shut the automation down independently.
4. **When does it pause, review, or sunset?** Explicit review date and retirement handover.

### 2. Three Laws of Sourcing
1. **Heard only, quoted verbatim:** Print only what appears in the current issue's frozen `evidence/index.json`. Keep "probably / estimated" uncertain. Every quotation inside quotes (`"..."` / `「...」`) must be a verbatim substring of a fresh, consented source.
2. **Consent is scoped and one-time:** Permission for one topic never transfers to private side chats. Submissions print verbatim once, in `.literary-quote`, and never silently reappear.
3. **Hard privacy floor:** Home addresses, personal IDs, unconsented medical/legal details, private letters, and unconsented children's identifiable media never enter `evidence/index.json` or an issue.

### 3. Separation of Roles (*Writer != Reviewer != Sender*)
- **Collector (`collect`)** freezes immutable evidence after the last *proven* delivery timestamp.
- **Structure (`desk`)** runs the proved kernel seating rules over that frozen evidence *before* any copy is written: unprintable or stale material is held, a verbatim submission sits only in a verbatim blockquote, a calendar item sits in the schedule, and the first two copy items open lead and second (later copy is brief). `desk` writes `structure.json` plus a blank `copy.template.json` bound to its edition digest, and `TASK.md` lists the seats; a seat with no source is declared as a gap and must not be invented.
- **Writer (`desk` + `compose`)** fills only plain text into the seats of `copy.json` (no markup, links, dates or seat choices); `compose` validates the copy against the structure, supplies links, verbatim text, calendar weekdays, palette and masthead, emits the issue HTML, and then verifies it. It edits only the candidate HTML in an isolated desk directory with a protected-state integrity seal guarding charters, consent ledgers, and prior issues.
- **Desk check (`compose`)** reads the finished page with the frozen evidence, uses no model, and hands its lines to the writer in the same message as the other gates' findings (`desk_check` in the output). `went: "returned"` (exit code 1) asks for another version. After two returns of pages that could be sent, `goesOut` names the lightest one and the exit code is 0; tell the keeper which faults are left. Never edit the page to satisfy a number: choose what to leave out.
- **Reviewer (`verify` + Bend `kernel/`)** checks provenance, verbatim quotes, media EXIF/XMP scrub, WCAG contrast, accent rotation, calendar weekday alignment, and (when a structure is present) that the issue matches its endoskeletal structure without rewriting writer prose on the fly.
- **Sender (`stage` -> `confirm-send` -> `record-delivery`)** freezes `0400` bytes by SHA-256 and never edits issue prose or advances the issue counter without delivery proof.

### 4. Three-Tier Enforcement Boundary
| Boundary | Requested in Prompt (`SKILL.md` / Chat) | Enforced by Software (`engine/` + `kernel/`) | Kept by People (Keepers) |
|---|---|---|---|
| Sourcing & quotes | Stay inside pasted/frozen evidence | Exact substring + consent + freshness gates | Answer overrides & disputes |
| Issue structure | Fill the seats, do not invent copy for a gap | Bend seating rules + edition-bound copy + structure binding check | Choose the circle's sections in CHARTER |
| Editing | Say what today's paper is about; leave the rest out | Bend desk check: a log goes back twice, then the lightest version goes out marked | Set `desk_check.limits` from issues the readers liked; judge whether the paper is any good |
| Ledger & charter integrity | Do not modify prior issues or ledgers | Protected-state integrity seal refuses altered runs | Review `CHARTER.md` & `overrides.md` |
| Delivery safety | Ask before sending | Multi-flag `--confirm SEND-ISSUE-N` + SHA match; `0400` freeze; no network send inside CLI | Verify external platform receipt & hold the off-switch |

---

## CLI Lifecycle (`$KAMI_PRESS_HOME`)

Never store rosters, inbox items, archives, or secrets inside `/path/to/kami-press`. Point `KAMI_PRESS_HOME` (or pass the directory path) to an instance workspace outside the skill repository:

```sh
# Invoke via `bun cli/kami-press.ts` from a clone, or `bun link` once to put `kami-press` on PATH.
export KAMI_PRESS_HOME="$HOME/press-data/elm-street"

# 1. Initialise workspace (press.json, CHARTER.md, templates/, inbox/, ledgers/)
kami-press init "$KAMI_PRESS_HOME" --name "Elm Street Gazette"

# 2. Freeze fresh, consented evidence since last PROVEN delivery
kami-press collect "$KAMI_PRESS_HOME" --target 2026-12-01 --run run-001

# 3. Prepare isolated editor desk + protected-state integrity seal
#    (also writes desk/structure.json, desk/copy.template.json and the seats in TASK.md)
kami-press desk "$KAMI_PRESS_HOME" --run run-001

# 3a. Endoskeletal path: copy the template, fill plain-text copy only, compose, then verify.
#     compose validates copy against the structure edition, supplies links / dates / verbatim text
#     and emits runs/run-001/desk/issue-001.html, then prints the gate report.
cp "$KAMI_PRESS_HOME/runs/run-001/desk/copy.template.json" "$KAMI_PRESS_HOME/runs/run-001/desk/copy.json"
# edit copy.json: kicker/title/paragraphs/verbatim titles/calendar what — no HTML, no URLs
kami-press compose "$KAMI_PRESS_HOME" --run run-001

# 4. Run static, provenance, media, accent, integrity-seal, and Bend-kernel verification
kami-press verify "$KAMI_PRESS_HOME" "$KAMI_PRESS_HOME/runs/run-001/desk/issue-001.html" \
  --run run-001

# 4a. Optional, needs an installed Chrome: lay the issue out at 320, 360, 375, 390 and 1280 wide.
#     Exit code 0 only when all five widths pass; the issue file is not changed.
kami-press browser-qa "$KAMI_PRESS_HOME" "$KAMI_PRESS_HOME/runs/run-001/desk/issue-001.html"

# 5. Freeze read-only (0400) candidate once verify passes cleanly
kami-press stage "$KAMI_PRESS_HOME" "$KAMI_PRESS_HOME/runs/run-001/desk/issue-001.html" \
  --run run-001 \
  --target 2026-12-01 --issue 1

# 6. Human keeper explicitly confirms send hash & issue number (still stages approval only)
kami-press confirm-send "$KAMI_PRESS_HOME" \
  --staged "$KAMI_PRESS_HOME/.scheduled/issue-001-2026-12-01.html" \
  --i-am-the-keeper --confirm SEND-ISSUE-1

# 7. Record 3-layer transport proof (send_receipt + platform_record + endpoint_confirm)
kami-press record-delivery "$KAMI_PRESS_HOME" --issue 1 --target 2026-12-01 \
  --sha256 "<hex>" --send-receipt "<id>" --platform-record "<ok>" --endpoint-confirm "<ok>"

# 8. Mechanical zero-PII audit before publishing skill/code/example updates
kami-press audit-pii .
```

See [`METHODOLOGY.md`](METHODOLOGY.md) (English) or [`METHODOLOGY.zh-TW.md`](METHODOLOGY.zh-TW.md) (Traditional Chinese) for the complete editorial handbook, and [`examples/elm-street-gazette/`](examples/elm-street-gazette/) for a runnable synthetic fixture issue.
