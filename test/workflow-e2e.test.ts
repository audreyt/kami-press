import { describe, expect, test } from "bun:test";
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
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
  test("CLI verifies both fictional EN and zh-TW Elm Street Gazette worked examples and completes collect->desk->verify->stage", () => {
    const cliPath = join(REPO_ROOT, "cli", "kami-press.ts");
    for (const dir of ["elm-street-gazette", "elm-street-gazette-zh-tw"]) {
      const staticVerify = Bun.spawnSync(
        [
          process.execPath,
          cliPath,
          "verify",
          join(REPO_ROOT, "examples", dir),
          join(REPO_ROOT, "examples", dir, "issue-001.html"),
          "--evidence",
          join(REPO_ROOT, "examples", dir, "evidence", "index.json"),
        ],
        { stdout: "pipe", stderr: "pipe" },
      );
      expect(staticVerify.exitCode).toBe(0);
      expect(staticVerify.stdout.toString("utf8")).toContain("mayShip=true");

      const tmp = mkdtempSync(join(tmpdir(), `kami-press-ex-${dir}-`));
      let stagedHtml = "";
      try {
        cpSync(join(REPO_ROOT, "examples", dir), tmp, { recursive: true });
        rmSync(join(tmp, "runs"), { recursive: true, force: true });
        rmSync(join(tmp, ".scheduled"), { recursive: true, force: true });

        const collectRes = Bun.spawnSync(
          [process.execPath, cliPath, "collect", tmp, "--target", "2026-12-01", "--run", "r1"],
          { stdout: "pipe", stderr: "pipe" },
        );
        expect(collectRes.exitCode).toBe(0);

        const deskRes = Bun.spawnSync([process.execPath, cliPath, "desk", tmp, "--run", "r1"], {
          stdout: "pipe",
          stderr: "pipe",
        });
        expect(deskRes.exitCode).toBe(0);

        const deskHtml = join(tmp, "runs", "r1", "desk", "issue-001.html");
        copyFileSync(join(tmp, "issue-001.html"), deskHtml);

        const verifyRes = Bun.spawnSync([process.execPath, cliPath, "verify", tmp, deskHtml, "--run", "r1"], {
          stdout: "pipe",
          stderr: "pipe",
        });
        expect(verifyRes.exitCode).toBe(0);
        expect(verifyRes.stdout.toString("utf8")).toContain("mayShip=true");

        const stageRes = Bun.spawnSync(
          [process.execPath, cliPath, "stage", tmp, deskHtml, "--run", "r1", "--target", "2026-12-01", "--issue", "1"],
          { stdout: "pipe", stderr: "pipe" },
        );
        expect(stageRes.exitCode).toBe(0);
        const stageJson = JSON.parse(stageRes.stdout.toString("utf8")) as { ok: boolean; staged: string };
        expect(stageJson.ok).toBe(true);
        stagedHtml = stageJson.staged;
      } finally {
        if (stagedHtml && existsSync(stagedHtml)) chmodSync(stagedHtml, 0o600);
        rmSync(tmp, { recursive: true, force: true });
      }
    }
  });

  test("full lifecycle enforces integrity seal, 0400 staging, multi-flag confirm, and 3-layer delivery advance", () => {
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

      // Modifying protected CHARTER.md breaks stageIssue integrity seal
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
      ).toThrow(/integrity seal broken/);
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

  test("enforces consent tiers, fail-closed stage/delivery monotonicity, and CLI verify --run integrity seal", () => {
    const cliPath = join(REPO_ROOT, "cli", "kami-press.ts");
    const home = mkdtempSync(join(tmpdir(), "kami-press-guards-"));
    try {
      initWorkspace(home, {
        name: "Cedar Block Digest",
        motto: "Keep quotes exact and names consented.",
        language: "en",
      });

      const cfgPath = join(home, "press.json");
      const cfg = JSON.parse(readFileSync(cfgPath, "utf8")) as {
        circle: { members: Array<{ id: string; display_name: string; role: string; consent_tier: string; allowed_scopes: string[] }> };
      };
      cfg.circle.members.push({
        id: "preview-member",
        display_name: "Jordan Lee",
        role: "neighbor",
        consent_tier: "preview-required",
        allowed_scopes: ["community"],
      });
      writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`);

      // submission-only member sending a casual message (not submission) -> printable: false
      writeFileSync(
        join(home, "inbox", "01-casual-from-sub-only.md"),
        [
          "---",
          'source_id: "cedar-casual"',
          'author_id: "keeper-backup"',
          'kind: "message"',
          'title: "Casual chat note"',
          'arrived_at: "2026-12-01T08:00:00Z"',
          'consent_scope: "garden"',
          "verbatim_submission: false",
          "---",
          "Offhand chat remark that is not a formal submission.",
        ].join("\n"),
      );
      // submission-only member sending an actual submission -> printable: true
      writeFileSync(
        join(home, "inbox", "02-sub-from-sub-only.md"),
        [
          "---",
          'source_id: "cedar-poem"',
          'author_id: "keeper-backup"',
          'kind: "submission"',
          'title: "Porch Lantern"',
          'arrived_at: "2026-12-01T08:10:00Z"',
          'consent_scope: "submission"',
          "verbatim_submission: true",
          "---",
          "Warm lantern glow by the steps.",
        ].join("\n"),
      );
      // preview-required member -> printable: true + preview_required: true
      writeFileSync(
        join(home, "inbox", "03-preview-item.md"),
        [
          "---",
          'source_id: "cedar-preview"',
          'author_id: "preview-member"',
          'kind: "message"',
          'title: "Bench painting update"',
          'arrived_at: "2026-12-01T08:20:00Z"',
          'consent_scope: "community"',
          "verbatim_submission: false",
          "---",
          "Jordan Lee reported the benches finished drying before noon.",
        ].join("\n"),
      );

      const col = collectEvidence(home, { targetDate: "2026-12-01", runId: "r1" });
      const casualItem = col.bundle.items.find((i) => i.source_id === "cedar-casual")!;
      const poemItem = col.bundle.items.find((i) => i.source_id === "cedar-poem")!;
      const previewItem = col.bundle.items.find((i) => i.source_id === "cedar-preview")!;
      expect(casualItem.printable).toBe(false);
      expect(poemItem.printable).toBe(true);
      expect(previewItem.printable).toBe(true);
      expect(previewItem.preview_required).toBe(true);

      const desk = prepareDesk(home, { runId: "r1" });
      const taskMd = readFileSync(desk.taskPath, "utf8");
      expect(taskMd).not.toContain("cedar-casual");
      expect(taskMd).toContain("`cedar-preview` (message, author `preview-member`, scope `community`) [PREVIEW REQUIRED before send]");

      const validDraft = readFileSync(desk.draftPath, "utf8")
        .replace(
          /<article class="section-block" id="lead">[\s\S]*?<\/article>/u,
          `<article class="section-block" id="lead"><span class="story-kicker">Block</span><h3 class="story-title">Bench Painting Complete</h3><p class="has-dropcap">Jordan Lee shared: "Jordan Lee reported the benches finished drying before noon."</p></article>`,
        )
        .replace(
          /<blockquote class="literary-quote" data-verbatim-submission="sub-1">[\s\S]*?<\/blockquote>/u,
          `<blockquote class="literary-quote" data-verbatim-submission="cedar-poem">Warm lantern glow by the steps.</blockquote>`,
        );
      writeFileSync(desk.draftPath, validDraft);

      // stageIssue fail-closed checks: missing evidence, non-sequential issue, bogus run seal
      expect(() =>
        stageIssue(home, {
          draftPath: desk.draftPath,
          targetDate: "2026-12-01",
          issue: 1,
        }),
      ).toThrow(/missing frozen evidence bundle/);

      expect(() =>
        stageIssue(home, {
          draftPath: desk.draftPath,
          targetDate: "2026-12-01",
          issue: 2,
          evidencePath: col.outPath,
          runId: "r1",
        }),
      ).toThrow(/expected next issue 1/);

      expect(() =>
        stageIssue(home, {
          draftPath: desk.draftPath,
          targetDate: "2026-12-01",
          issue: 1,
          evidencePath: col.outPath,
          runId: "typo-run",
        }),
      ).toThrow(/Missing integrity seal/);

      // recordDelivery refuses skipping issue 1
      expect(() =>
        recordDelivery(home, {
          issue: 2,
          targetDate: "2026-12-01",
          sha256: "abc",
          proof: { send_receipt: "r", platform_record: "p", endpoint_confirm: "e" },
        }),
      ).toThrow(/expected next issue 1/);

      // CLI verify --run detects modified CHARTER.md and exits 1
      const charterPath = join(home, "CHARTER.md");
      writeFileSync(charterPath, `${readFileSync(charterPath, "utf8")}\n# modified\n`);
      const tamperedVerify = Bun.spawnSync([process.execPath, cliPath, "verify", home, desk.draftPath, "--run", "r1"], {
        stdout: "pipe",
        stderr: "pipe",
      });
      expect(tamperedVerify.exitCode).toBe(1);
      expect(tamperedVerify.stderr.toString("utf8")).toContain("integrity seal broken");
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  });
});
