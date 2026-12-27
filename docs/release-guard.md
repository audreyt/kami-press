# What `confirm-send` checks

A keeper stages a page, then a contributor withdraws permission. The page
still matches its SHA-256. That is not enough to approve it.

`stage` and `confirm-send` run the same non-preflight issue gates locally.
Use the existing CLI flags. `stage --run` needs the desk's seal, evidence
copy and structure. `stage --evidence` also works without a desk; keep the
selected file available. With both flags, its bytes must match the sealed
desk copy. The editable draft is **not** the release copy.

The stage receipt binds the issue and target, exact HTML and evidence
bytes, artifact identity, desk findings, selected evidence location and
optional run. A separate read-only `.release.sha256` pins the receipt.
The protected inventory covers `press.json`, a nonempty `CHARTER.md`,
`TRACE.md` if present, and the full `inbox`, `ledgers`, `sent` and `archive`
trees. Even a late note outside the issue's time window changes that
inventory. Keep these records private.

After both keeper flags match the canonical snapshot, the host checks:

- The page is a regular, single-link `0400` file in this workspace's
  `.scheduled` directory, with the recorded length and digest.
- No delivery is already recorded for this issue. The issue number and
  cutoff still follow the last proven delivery.
- The run, evidence, charter and protected inputs still match. Printable
  fresh items must still qualify under the current scope, tier and spent
  ledger. An imported `printable` flag cannot grant per-item permission:
  `explicit-each-time` needs a matching, explicitly authorized inbox note.
- The frozen page passes verification again, with the same artifact
  identity and desk findings. The desk's editorial advice is not a new
  veto. The host checks the inputs and staged files again before writing
  `.approved.json`.

Old receipts without the release proof are not grandfathered in. Rebuild
the desk when its seal is missing or obsolete. Review the current sources
and permissions, then stage and confirm again.

## Withdrawal and handoff

Once a keeper supplies the correct flags for this snapshot, confirmation
retires its previous local approval. If validation fails, it removes the
receipt pin. The HTML and receipt remain for inspection, but restoring
`press.json` or an inbox note byte for byte cannot revive that stage.
Restaging also clears the old approval. A new stage requires fresh review
of authority; restoring files is not a contributor's renewed consent.

This is a point-in-time check, not a watcher. A withdrawal never recorded,
or reversed between observations, is invisible. The hashes are not
signatures: protect the workspace, including the pins, from writers who
could replace the whole record. Serialize edits and confirmations. Neither
the file reads nor a later transport handoff form one atomic transaction.

`confirm-send` writes a local decision only. It never sends, recalls or
proves delivery. A keeper must check preview obligations and any off-system
holds. The external sender must recheck authorization at handoff, use the
exact approved bytes and stop on any failure. A saved approval is not
standing permission, and a local withdrawal cannot recall a copy already
handed off.

## Recording an attempt

The three references are mandatory for `proven`, even in an old workspace
with `require_three_layer_proof: false`. A partial record stays `sent-unproven`.
Reconcile it by supplying the existing references again, with the missing
evidence, for the same edition, bytes, attempt and time. A previously marked
`proven` record missing a layer stops numbering for human reconciliation.
Do not resend to resolve a documentation gap.

The CLI checks for non-blank references and consistency, not authenticity.
Before supplying one, check the platform join and audience as described in
the [delivery reference model](../kernel/commitments/delivery/README.md).
An endpoint confirmation is not a read receipt.

Run the synthetic cases offline with
`bun test ./test/release-guard.test.ts ./test/workflow-e2e.test.ts`.
