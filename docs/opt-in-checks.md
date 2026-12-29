# Opt-in checks: five-width browser QA and a b2r second opinion

`bun run check` is offline and needs no browser and no prover beyond the pinned Bend compiler.
The two checks on this page need software that the kit does not install, so neither is part of
`check`. Run them when that software is on the machine. Both read the repository and a scratch
directory under the system's temporary directory, and write nowhere else.

## Five-width browser QA

```sh
kami-press browser-qa <home> <html-file> [--chrome <path>] [--jobs <1-5>] [--timeout <seconds>] [--json]

# The worked example:
bun cli/kami-press.ts browser-qa examples/elm-street-gazette examples/elm-street-gazette/issue-001.html
```

The command opens the issue at `320x844`, `360x844`, `375x844`, `390x844` and `1280x1000`. Each
width gets its own headless Chrome process with a profile directory that is created for that run
and deleted after it. No window, cache or animation clock is shared between widths. `--jobs` sets
how many browsers run at once: a whole number from 1 to 5, 2 unless set. Verdicts are printed in
the order above whatever order the browsers finish in.

At each width the driver:

1. sets the device metrics (phone emulation for the four narrow widths) and loads the file;
2. scrolls the page half a screen at a time, brings every `<img>` outside a closed `<details>`
   into view, and waits until it has loaded and decoded;
3. waits for `document.fonts.ready`;
4. runs the gate that `emitBrowserGateScript` generates from `press.json` and the archive. The gate
   itself is the one the kit has always generated; this command changes nothing in it.

A width passes only when all of these hold:

- the layout viewport is exactly the size that was asked for. A phone zooms out when a page is
  wider than its screen, or has no viewport meta, and `window.innerWidth` grows with it;
- the document is not wider than its own client width. The generated gate subtracts
  `window.innerWidth`, so on a phone that zoomed out it reports no overflow; the driver measures
  this itself;
- the page was visible, since a hidden page loads no lazy image and runs no motion;
- no font face is in the state `error` or `loading`;
- every image loaded and decoded;
- the page made no `http` or `https` request. Each one is refused and its origin is reported;
- the generated gate returns `PASS`, and the width it reports is the width that was asked for;
- the command line that the browser reports contains no switch that disables its sandbox or web security.

The exit code is `0` when all five widths pass, `1` when any fails, and `2` for a usage error. A
browser that does not start, answers with something other than DevTools messages, or gives no
verdict within `--timeout` seconds (60 unless set) is a failure of that width, and the other widths
still run. In every case the browser's whole process group is killed and its profile directory is
deleted; a profile that cannot be deleted fails the width and is named.

`runBrowserQa` in `engine/browser_qa.ts` is the same check for a program. It refuses, before any
browser starts, a `jobs` that is not a whole number from 1 to 5, a timeout that is not above zero,
an issue path that is not a file, and a browser path that is not an executable file.

### The browser

The driver uses an installed Chrome and never downloads one. It takes `--chrome <path>`, then
`KAMI_PRESS_CHROME`, then `/Applications/Google Chrome.app` or `/Applications/Google Chrome Classic.app`
on macOS, then `google-chrome-stable`, `google-chrome`, `chromium` or `chromium-browser` on `PATH`.
It refuses a browser that sits in a Playwright or Puppeteer download directory. Keep the installed
Chrome updated.

It talks to Chrome over a pipe (`--remote-debugging-pipe`), not a network port, and adds no
dependency: the DevTools messages are written by `engine/browser_qa.ts` itself. If Chrome cannot
start with its sandbox, for example as root in a container, the QA fails. There is no fallback.

The issue itself is unchanged by this. A paper is still one file with no script.

### Limits

- This is Chrome with emulated device metrics, at device scale factor 2 for the phone widths. It is
  not Safari, not a phone's font set, and has no dynamic toolbar. A pass says that the file lays out
  at these five sizes in this Chrome on this machine.
- The font check covers web fonts that the page declares and uses. The starter template uses system
  font stacks, so the result depends on the fonts installed where the QA runs. The check does not
  tell which font drew a glyph, so a machine without a CJK font is not detected.
- Images in CSS (`background-image`) are not checked. Images inside a closed `<details>` are skipped.
- Overflow means horizontal overflow of the document. Overlapping text and clipped text inside a
  box are not detected. There are no screenshots and no pixel comparison.
- Requests other than `http` and `https` are not recorded. Name resolution is switched off for the
  whole browser, so they cannot reach a named host.
- The driver reads the sandbox switches from the browser's own report. It cannot inspect the
  operating system's sandbox state.
- It was run on macOS (arm64) with Chrome 159. Linux should work the same way. Windows was not tried.

## b2r second opinion on the kernels

[b2r](https://github.com/audreyt/bend2rattle) (`bend2rattle`) translates a Bend program and its laws,
has Bend read the translation back, and can ask the AnTT prover about the laws. This check asks it
about both proved kernels:

```sh
b2r setup && b2r setup --antt   # once; these two fetch and build, and need the network
bun run proof:b2r               # or: bun scripts/b2r-check.ts [--b2r <path>] [--json]
```

### What a reader can challenge

Suppose a note is marked **not printable**. Can a deadline or a request for verbatim
copy make it printable? No. See `material_withheld_unprintable` in [the shipping
laws](../LAWS.bend). Did the editor record the author's decision correctly? Ask for
the source and consent record under the circle's access rules. No prover saw either.

Suppose the first attempt passes the hard checks but the desk dislikes its style.
Can more failed attempts leave the editor with no paper? The [desk laws](../kernel/desk-check/LAWS.bend)
say the selection contains one paper. This is a count of **selected candidates**, not
deliveries. It neither certifies the hard checks nor authorises a send.

This is one inspection under [Civic AI, Pack 3](https://civic.ai/3/). A group can
replay it without sharing a single private note. Proof coverage is not the
[verified execution rate](https://civic.ai/measures/#verified-execution-rate):
that denominator is sampled decisions or releases, not theorems. Keep separate
records of who could stop the process, what the editor changed and what arrived.

### Reproduce the result

Install the kit's Bend pin (`bun run setup:bend`) and **b2r 0.5.0** with AnTT
on macOS or Linux. Choose the executable with `--b2r <path>`, `KAMI_PRESS_B2R`
or `PATH`, in that order. The check itself installs nothing. Run
`bun scripts/b2r-check.ts --json` to include the full `b2r-assurance-v1`
receipts at `kernels[].receipt`. Accept only exit 0 and `FULL`. Exit 2 means
a usage or version problem; a failed check exits 1. There is no partial pass.

| Kernel | Functions | Equations read back by Bend core | Generated AnTT proofs | Bound AnTT proofs | Total laws |
|---|---:|---:|---:|---:|---:|
| Shipping | 79 | 207/207 | 118 | 0 | 118/118 |
| Desk check | 70 | 135/135 | 121 | 3 | 124/124 |

1. The wrapper first runs the same offline check as `bun run proof:check`.
   Bend checks both `PROOF.bend` files and regenerates the JavaScript for
   byte comparison. This is separate from `b2r verify`: its `sourceProof`
   field says `unproved-allowed` because it takes the law statements, not the
   Bend proof terms.
2. On frozen sources `b2r verify --proof antt --require-core` checks the
   translation and attempts every law afresh. The wrapper compares the Bend
   and AnTT lock digests, the actual source graph (including invented papers),
   law names, proof assignments and client hashes. No reader fallback, cached
   answer, axiom or hole is accepted. The local tools and native `nat`
   arithmetic are trusted.
3. [Three handwritten proofs](../kernel/desk-check/clients/desk.antt) cover
   matching author keys, keeping a safe candidate through retries, and selecting
   one paper when the first attempt is safe. [Bindings](../kernel/desk-check/clients/clients.json)
   require the exact original statements. `same-self` is a helper, not a fourth law.
4. Each kernel must also fail in a specific way when deliberately changed.
   [Allow ordinary copy from an unknown source](../kernel/mutants/mutations.json)
   and AnTT must refute `material_unknown_kind_held`. [Reject a program lead
   even on a quiet day](../kernel/desk-check/mutants/mutations.json) and it must
   refute `on_a_quiet_day_a_program_may_lead`. Four more desk controls test the
   calendar: forget to roll January forward, roll every month forward in a
   December issue, always print the year, or always leave it out. A December
   2026 issue can say “1月1日” for 1 January 2027 but must say “2027年2月1日”
   for 1 February 2027. Each control has to refute the named law. A crash or
   an unsuccessful proof search does not count.

### Limits

The receipts concern mathematical definitions. They are reproducible local
records, not signatures. They do not check Mathlib, run Rattle or prove the
compiler, generated JavaScript, machine code, page reader, source truth,
consent or actual delivery. The six controls test specific mistakes. The
circle still has to test its own stop button, inspect real decisions and hear appeals.

### Batch audit with AnTT Mathlib

A review fails a hard check but the reviewer lists no reasons. Can its failure
disappear when a keeper totals several reviews? In the [reference audit](../kernel/mathlib/src/Lib.antt),
**every finite list** has at least as many counted blockers as failed reviews.
Consequently a zero total implies no failed review in that list. The induction
uses Mathlib's `Nat.add_native` and the translated kernel's `hardBlockerCount`.
It cannot detect a missing review or a wrongly recorded flag. The live gate
processes one review at a time. These two project theorems are not part of the 242.

Run `bun run proof:mathlib /path/to/bend2rattle /path/to/rattle/antt/mathlib`
with trusted local Git checkouts. The tested b2r revision is
`8621d1be0d4b6b9be4dda3a5e521897d7d5a0671` (v0.5.0); the Mathlib and
`antt/lib` trees are from `f2418174fb19e84671bcca724cf200d141f83dbe`
of `punnerud/rattle`. The [runner](../scripts/mathlib-check.sh) checks the
four source tree IDs, compiler and AnTT pins, and the project fingerprint.
It builds a fresh shipping crate, requires core read-back, and uses
`--kernel` and `--laws` to recheck the 118 shipping laws, not just their headers.

The same project checks [fixed-sample accounting](execution-math.md)
independently. A missing case still costs a slot; a second district cannot
make up for it by submitting extra rows. This is not a proof of equivalence
between the audit model and the Bend implementation.

The project used no axioms. The dependency closure reached `Prim.Axiom.lem`
(excluded middle). The runner explicitly allows only that axiom, refuses any
project use of it, and trusts native `nat`. It checks the five Mathlib modules
reached here, not the whole library. This separate audit does not relax the
zero-axiom checks for either kernel. Run it on a trusted host: the local
executable and its build are not authenticated by a receipt.
