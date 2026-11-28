import { describe, expect, test } from "bun:test";
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  collectEvidence,
  confirmSend,
  initWorkspace,
  lastProvenDelivery,
  prepareDesk,
  recordDelivery,
  stageIssue,
} from "../engine/workspace";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

describe("end-to-end kami-press workflow and worked example", () => {
  test("CLI verifies both fictional EN and zh-TW Elm Street Gazette worked examples", () => {
    for (const dir of ["elm-street-gazette", "elm-street-gazette-zh-tw"]) {
      const res = Bun.spawnSync(
        [
          process.execPath,
          join(REPO_ROOT, "cli", "kami-press.ts"),
          "verify",
          join(REPO_ROOT, "examples", dir),
          join(REPO_ROOT, "examples", dir, "issue-001.html"),
          "--evidence",
          join(REPO_ROOT, "examples", dir, "evidence", "index.json"),
        ],
        { stdout: "pipe", stderr: "pipe" },
      );
      expect(res.exitCode).toBe(0);
      expect(res.stdout.toString("utf8")).toContain("mayShip=true");
    }
  });

  test("full lifecycle enforces tripwire, 0400 staging, multi-flag confirm, and 3-layer delivery advance", () => {
    const home = mkdtempSync(join(tmpdir(), "kami-press-e2e-"));
    try {
      initWorkspace(home, {
        name: "Maple Block Notes",
        motto: "Keep quotes exact and names consented.",
        language: "en",
      });

      writeFileSync(
        join(home, "inbox", "01-park.md"),
        [
          "---",
          'source_id: "maple-001-park"',
          'author_id: "keeper-primary"',
          'kind: "message"',
          'title: "Bench varnish complete"',
          'arrived_at: "2026-12-01T08:00:00Z"',
          'consent_scope: "community"',
          "verbatim_submission: false",
          "---",
          "The corner bench varnish cured overnight and is ready to sit on.",
        ].join("\n"),
      );
      writeFileSync(
        join(home, "inbox", "02-verse.md"),
        [
          "---",
          'source_id: "maple-001-verse"',
          'author_id: "keeper-backup"',
          'kind: "submission"',
          'title: "First Snow"',
          'arrived_at: "2026-12-01T09:00:00Z"',
          'consent_scope: "submission"',
          "verbatim_submission: true",
          "---",
          "Thin silver frost on the garden gate.",
        ].join("\n"),
      );

      const col1 = collectEvidence(home, { targetDate: "2026-12-01", runId: "r1" });
      expect(col1.issue).toBe(1);
      expect(col1.bundle.items).toHaveLength(2);

      const desk1 = prepareDesk(home, { runId: "r1" });
      expect(readFileSync(desk1.taskPath, "utf8")).toContain("maple-001-park");

      const base = readFileSync(desk1.draftPath, "utf8");
      const validDraft = base
        .replace(
          /<article class="section-block" id="lead">[\s\S]*?<\/article>/u,
          `<article class="section-block" id="lead"><span class="story-kicker">Park</span><h3 class="story-title">Corner Bench Ready</h3><p class="has-dropcap"><span class="dropcap">A</span>lex reported: "The corner bench varnish cured overnight and is ready to sit on."</p></article>`,
        )
        .replace(
          /<blockquote class="literary-quote" data-verbatim-submission="sub-1">[\s\S]*?<\/blockquote>/u,
          `<blockquote class="literary-quote" data-verbatim-submission="maple-001-verse">Thin silver frost on the garden gate.</blockquote>`,
        )
        .replace("2026-12-02 (Wednesday)", "2026-12-02 (Wednesday)");
      writeFileSync(desk1.draftPath, validDraft);

      // Tampering protected CHARTER.md trips stageIssue tripwire guard
      const charterOrig = readFileSync(join(home, "CHARTER.md"), "utf8");
      writeFileSync(join(home, "CHARTER.md"), `${charterOrig}\n# unexpected edit\n`);
      expect(() =>
        stageIssue(home, {
          draftPath: desk1.draftPath,
          targetDate: "2026-12-01",
          issue: 1,
          evidencePath: col1.outPath,
          runId: "r1",
        }),
      ).toThrow(/tripwire triggered/);
      writeFileSync(join(home, "CHARTER.md"), charterOrig);

      const staged = stageIssue(home, {
        draftPath: desk1.draftPath,
        targetDate: "2026-12-01",
        issue: 1,
        evidencePath: col1.outPath,
        runId: "r1",
      });
      expect(statSync(staged.stagedHtmlPath).mode & 0o777).toBe(0o400);

      expect(() =>
        confirmSend(home, { stagedPath: staged.stagedHtmlPath, iAmTheKeeper: false, confirm: "SEND-ISSUE-1" }),
      ).toThrow(/--i-am-the-keeper/);
      expect(() =>
        confirmSend(home, { stagedPath: staged.stagedHtmlPath, iAmTheKeeper: true, confirm: "SEND-ISSUE-9" }),
      ).toThrow(/SEND-ISSUE-1/);

      const approved = confirmSend(home, {
        stagedPath: staged.stagedHtmlPath,
        iAmTheKeeper: true,
        confirm: "SEND-ISSUE-1",
      });
      expect(existsSync(approved.approvalPath)).toBe(true);

      // Unproven 1-layer delivery MUST NOT advance issue counter
      const partial = recordDelivery(home, {
        issue: 1,
        targetDate: "2026-12-01",
        sha256: staged.receipt.sha256,
        sentAt: "2026-12-01T12:00:00Z",
        proof: { send_receipt: "msg-abc" },
        evidencePath: col1.outPath,
      });
      expect(partial.record.status).toBe("sent-unproven");
      expect(lastProvenDelivery(home)).toBeNull();
      expect(collectEvidence(home, { targetDate: "2026-12-02", runId: "r1-retry" }).issue).toBe(1);

      // 3-layer delivery proves issue 1, archives HTML, marks submission spent, advances to issue 2
      const proven = recordDelivery(home, {
        issue: 1,
        targetDate: "2026-12-01",
        sha256: staged.receipt.sha256,
        sentAt: "2026-12-01T12:00:00Z",
        proof: {
          send_receipt: "msg-abc",
          platform_record: "fanout-ok",
          endpoint_confirm: "delivered",
        },
        evidencePath: col1.outPath,
      });
      expect(proven.record.status).toBe("proven");
      expect(lastProvenDelivery(home)?.issue).toBe(1);
      expect(existsSync(join(home, "archive", "issue-001-2026-12-01.html"))).toBe(true);

      const col2 = collectEvidence(home, { targetDate: "2026-12-02", runId: "r2" });
      expect(col2.issue).toBe(2);
      expect(col2.bundle.previous_articles).toEqual([
        "- Lead (Park): Corner Bench Ready",
        "- Second (Submitted Piece): Member Contribution",
      ]);
      expect(col2.bundle.items.every((i) => !i.fresh)).toBe(true);

      // Restore writable bit before cleanup inside tmpdir
      chmodSync(staged.stagedHtmlPath, 0o600);
      chmodSync(approved.approvalPath, 0o600);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});
