# Periodical Press Methodology

*Abstracted editorial handbook for family gazettes, neighbourhood bulletins, classroom weeklies, and community digests. Principles travel unchanged; language, layout grid, colour palette, and cadence adapt to your circle.*

---

## 0. What This Handbook Solves

A recurring digital paper written for people you actually know, read primarily on phones, has four simultaneous obligations:

1. **Verifiable content** — nothing fabricated, nothing silently altered inside quotes.
2. **Calm, stable layout** — readable at mobile widths without requiring JavaScript.
3. **Hard privacy & consent boundaries** — knowing *what* to leave out is more important than what to print.
4. **Provable delivery & clean failure recovery** — disk files never count as sent editions.

---

## 1. Three Natures of a Community Paper

1. **Specific, bounded readers.** You know the people reading. Rank material accordingly: events directly lived by the circle come first, local civic/weather reality second, and outside news only when genuinely worth a shared morning read.
2. **A paper is a ledger of promises.** Anything teased or left open in an earlier issue (an upcoming event, a question awaiting reply, a missing source link) must be followed up in the next issue: print the outcome, or state plainly that no update arrived — *after* re-checking the newest messages right before freeze so a last-minute arrival is never missed.
3. **Each issue is a complete small world.** Fixed section order builds reading rhythm; one distinct colour family per issue gives each morning its own atmosphere.

---

## 2. Three Laws of Sourcing

### Law 1 — Report Only What Was Heard
No filling gaps, no guessing motive, no turning hedges into certainties. Every factual claim traces to the current frozen `evidence/index.json`. Quotes stay verbatim. If the source says *"likely"* or *"around 3 PM"*, keep that uncertainty intact.

### Law 2 — Consent Has Both Scope and Strength
- One-off permission does not establish blanket consent across unrelated chats.
- Record each circle member's consent tier explicitly in `press.json` (`auto-with-notice`, `preview-required`, `submission-only`, `explicit-each-time`).
- Submissions print verbatim once, clearly labelled in the author's voice, and are logged as spent so they never loop back into future drafts.
- Proxy-submitted pieces (such as student or child artwork/notes) require explicit confirmation from both author/guardian channels defined in the circle's charter.

### Law 3 — Privacy Is Non-Negotiable
Street addresses, apartment floors, personal phone numbers, government IDs, unconsented health details, private correspondence, and identifiable media without consent never enter printable evidence. Metadata ledgers govern *eligibility*; they are never printed to readers.

---

## 3. Writing Discipline

- Distinguish **factual reporting** (bound to frozen source IDs) from **creative corners** (puzzles, jokes, short historical tales, clearly marked and free of invented claims about real circle members).
- When citing an article, name it in prose and link the article itself rather than linking only a social-media teaser post. If a direct article URL cannot yet be opened, say so transparently and invite the sender to share the link next issue.
- Use explicit calendar dates (and matching masthead weekday labels) rather than ambiguous relative labels like *"yesterday"* or *"tomorrow"* computed from the writer's own clock.
- Only print **Corrections** when fixing an actual error printed in a prior issue. If there are no corrections, omit the section entirely instead of printing *"No corrections today."*
- Never repeat the same story across consecutive issues; track used story sources and puzzle answers in machine-readable ledgers.
- Edit, do not log. Before writing, say what today's paper is about, who will care, what gets room and what is left out. Give a time only where the story needs it. [The desk check](docs/desk-check.md) catches a paper that lists every source at the same weight.

---

## 4. Layout Charter

- **Single self-contained HTML, zero JavaScript required, mobile-first.** Keep typography legible at `320px`, `360px`, `375px`, `390px`, and `1280px` desktop widths without horizontal overflow. Where Chrome is installed, `kami-press browser-qa` checks all five ([`docs/opt-in-checks.md`](docs/opt-in-checks.md)).
- **Stable section skeleton.** Keep section IDs and typography tokens consistent across issues; only content, seasonal headline details, and the single accent token family rotate.
- **Omit empty sections cleanly.** Empty slots disappear rather than carrying placeholder filler.
- **One colour family per issue.** Never hardcode last issue's hex/RGB colour literals into templates; derive semantic tokens (`--accent`, `--accent-deep`, `--accent-soft`) and verify minimum distance from recent accents.
- **Clean imagery.** Strip EXIF/IPTC/XMP metadata from embedded photos before base64 encoding; prefer genuine circle artwork/photos over synthetic images; never stamp AI marks onto member-contributed artwork.

---

## 5. Separation of Roles

Core principle: **Writers do not approve; reviewers do not rewrite; senders do not edit.**

1. **Freeze Evidence (`collect`):** Snapshot fresh, consented sources after the last *proven* delivery timestamp.
2. **Isolate Desk (`desk`):** Copy only the current bundle and template into a sandboxed desk protected by a tamper-evident integrity seal over governance files and ledgers.
3. **Verify Separately (`verify`):** Run deterministic static, provenance, colour, metadata, and optional multi-width browser checks before calling an independent reviewer model or human checklist. Never merge writer and reviewer context when checking facts.
4. **Gate Shipping Decisions in Verified Logic (`kernel/`):** Every repair budget, blocker escalation, and finalisation attestation passes through the Bend-proved kernel (`mayFinalize`).
5. **Re-check Late Updates Before Freeze:** Re-poll time-critical alerts (such as weather warnings) shortly before the send window; if an update arrives, re-gate and atomically replace the frozen snapshot before dispatch.

---

## 6. Send Gate & Three-Layer Delivery Proof

**What can a reader check?** If the input marks a note as unprintable, the desk must hold it. The [proofs](docs/opt-in-checks.md) cover that decision for every input of the stated type. Ask the keeper who set that flag, whether the person could change their mind, and what actually went out. A proof of the rule cannot answer those questions.

**Can a failure disappear in a total?** The [batch audit](kernel/mathlib/src/Lib.antt) proves that for any finite list of reviews the blocker total is at least the number of reviews that failed a hard check, even if no reasons were listed. It cannot tell whether every review was included. The live gate processes one review at a time. `proof:mathlib` checks this example separately: the theorems use no axioms, but dependencies use excluded middle. `proof:b2r` still requires zero axioms for both kernels.

- Transmit **only** a read-only (`0400`) staged snapshot verified by SHA-256 right before dispatch. Never send an unverified working draft.
- Keep the time between final staging and scheduled delivery short so time-sensitive items stay fresh.
- **Three layers verify true delivery:**
  1. **Send receipt** (platform accepted outbound message / message ID returned).
  2. **Platform send record** (delivery/fanout entry present in the transport store).
  3. **Endpoint confirmation** (recipient device/group state confirms receipt).
- If any layer is missing, record the run as `sent-unproven`, investigate instead of automatically re-sending, and **never advance the issue counter**.
- Issue `N` is defined strictly as `(highest issue with status === "proven") + 1`. A draft sitting on disk is never an issued edition.

---

## 7. Memory, Override Ledger & Sunset

- Commit an issue to permanent archive and source ledgers **only** after proven delivery.
- Log every human override in `ledgers/overrides.md` using roles (not identifiable names if shared publicly): date, what the assistant proposed, why a human keeper said no, and which rule or setting changed.
- Retain a complete per-issue audit trail (frozen HTML, frozen evidence, consent state, delivery record).
- When the circle dissolves or loses named keepers, pause and retire the press deliberately — an unkept automation outliving its readers becomes noise or risk.

---

## 8. Minimal Viable Practice — Ten Rules

For a small group starting this week with a shared weekly digest or even a plain chat assistant:

1. Fix one cadence, one section order, and one layout skeleton.
2. Trace every factual sentence to a frozen source; quote words verbatim.
3. Confirm consent before quoting; treat consent as scoped to that topic.
4. Omit empty sections instead of printing *"Nothing new today."*
5. Print corrections only for real errors in prior issues.
6. Close every loop promised in an earlier issue.
7. View every draft at mobile width (`390px` or narrower) before sending.
8. Freeze the approved HTML with a SHA-256 digest; send only those exact bytes.
9. Require confirmation before incrementing the issue number; never auto-resend on ambiguity.
10. Keep an archive of issues, consents, overrides, and delivery records.
