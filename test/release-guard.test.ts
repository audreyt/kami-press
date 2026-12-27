import { expect, test } from "bun:test";
import {
  appendFileSync, chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync,
  realpathSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import {
  collectEvidence, confirmSend, initWorkspace, loadPressConfig, prepareDesk, sha256Hex, stageIssue,
} from "../engine/workspace";

const targetDate = "2026-12-01";
const runId = "morning";
const keeper = { iAmTheKeeper: true, confirm: "SEND-ISSUE-1" };
const sample = join(import.meta.dir, "../examples/elm-street-gazette");

function workspace() {
  const parent = realpathSync(tmpdir());
  const home = mkdtempSync(join(parent, "kami-release-"));
  return {
    home,
    [Symbol.dispose]() {
      if (dirname(realpathSync(home)) !== parent || realpathSync(home) !== home) {
        throw new Error("Unexpected test workspace location");
      }
      rmSync(home, { recursive: true });
    },
  };
}

function prepare(home: string) {
  cpSync(sample, home, { recursive: true });
  initWorkspace(home);
  const { outPath } = collectEvidence(home, { targetDate, runId });
  const desk = prepareDesk(home, { runId });
  return { draftPath: join(home, "issue-001.html"), outPath, desk };
}

function stage(home: string) {
  const { draftPath, outPath, desk } = prepare(home);
  const result = stageIssue(home, { draftPath, issue: 1, targetDate, runId });
  const stagedPath = result.stagedHtmlPath;
  const base = stagedPath.slice(0, -".html".length);
  return {
    home, outPath, desk, stagedPath, receipt: result.stageReceiptPath, approval: `${base}.approved.json`,
    proof: `${base}.release.sha256`, config: join(home, "press.json"),
    confirm: () => confirmSend(home, { stagedPath, ...keeper }),
  };
}

function cli(command: string, home: string, ...args: string[]) {
  return Bun.spawnSync([process.execPath, join(import.meta.dir, "../cli/kami-press.ts"), command, home, ...args], {
    env: process.env, stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 10_000,
  });
}

type Edition = ReturnType<typeof stage>;
const changes: ReadonlyArray<readonly [string, (edition: Edition) => void, RegExp]> = [
  ["a missing member", ({ config, home }) => {
    const cfg = loadPressConfig(home);
    cfg.circle.members.shift();
    writeFileSync(config, JSON.stringify(cfg));
  }, /integrity seal/],
  ["a different consent tier", ({ config, home }) => {
    const cfg = loadPressConfig(home);
    cfg.circle.members[0].consent_tier = "preview-required";
    writeFileSync(config, JSON.stringify(cfg));
  }, /integrity seal/],
  ["a missing consent record", ({ config }) => rmSync(config), /missing protected/],
  ["a changed charter", ({ home }) => appendFileSync(join(home, "CHARTER.md"), "\nPause.\n"), /integrity seal/],
  ["a missing charter", ({ home }) => rmSync(join(home, "CHARTER.md")), /missing protected/],
  ["a missing note", ({ home }) => rmSync(join(home, "inbox/01-garden-watering.md")), /integrity seal/],
  ["an out-of-cycle note", ({ home }) => writeFileSync(join(home, "inbox/late.md"),
    "---\nauthor_id: mele\narrived_at: 1970-01-01T00:00:00Z\nconsent_scope: garden\n---\nHold."), /integrity seal/],
  ["a new nested ledger", ({ home }) => {
    mkdirSync(join(home, "ledgers/holds"));
    writeFileSync(join(home, "ledgers/holds/current"), "pause");
  }, /integrity seal/],
  ["a new delivery", ({ home }) => writeFileSync(join(home, "sent/issue-001.delivery.json"), "{}"), /duplicate send/],
  ["different evidence bytes with unchanged JSON", ({ outPath }) => appendFileSync(outPath, "\n"), /desk evidence/],
  ["a changed desk copy", ({ desk }) => appendFileSync(join(desk.deskDir, "evidence/index.json"), "\n"), /desk evidence/],
  ["a changed desk structure", ({ desk }) => appendFileSync(desk.structurePath, "\n"), /desk structure/],
  ["a replaced run seal", ({ desk }) => appendFileSync(desk.sealPath, "\n"), /stale release proof/],
  ["a missing stage proof", ({ proof }) => rmSync(proof), /missing or invalidated stage proof/],
  ["a substituted receipt identity", ({ receipt }) => {
    const value = JSON.parse(readFileSync(receipt, "utf8"));
    value.artifact_identity = "0".repeat(64);
    writeFileSync(receipt, JSON.stringify(value));
  }, /stage proof/],
  ["a writable copy", ({ stagedPath }) => chmodSync(stagedPath, 0o600), /0400/],
  ["a same-size modified page", ({ stagedPath }) => {
    const bytes = readFileSync(stagedPath);
    bytes[0] ^= 1;
    chmodSync(stagedPath, 0o600);
    writeFileSync(stagedPath, bytes);
    chmodSync(stagedPath, 0o400);
  }, /SHA-256/],
  ["a symlink to matching bytes", ({ stagedPath }) => {
    const other = `${stagedPath}.copy`;
    copyFileSync(stagedPath, other);
    rmSync(stagedPath);
    symlinkSync(other, stagedPath);
  }, /regular file/],
];

for (const [name, change, reason] of changes) {
  test(`confirm refuses ${name} without writing approval`, () => {
    using sandbox = workspace();
    const edition = stage(sandbox.home);
    change(edition);
    expect(edition.confirm).toThrow(reason);
    expect(existsSync(edition.approval)).toBe(false);
  });
}

test("the same staged issue cannot revive after detected withdrawal and byte-for-byte restoration", () => {
  using sandbox = workspace();
  const edition = stage(sandbox.home);
  const original = readFileSync(edition.config);
  expect(edition.confirm().approvalPath).toBe(edition.approval);
  const cfg = loadPressConfig(edition.home);
  cfg.circle.members[0].allowed_scopes = [];
  writeFileSync(edition.config, JSON.stringify(cfg));
  expect(edition.confirm).toThrow(/integrity seal/);
  expect(existsSync(edition.approval)).toBe(false);

  writeFileSync(edition.config, original);
  const retry = cli("confirm-send", edition.home, "--staged", edition.stagedPath, "--i-am-the-keeper", "--confirm", keeper.confirm);
  expect(retry.exitCode).toBe(1);
  expect(retry.stderr.toString()).toContain("invalidated stage proof");
  expect(existsSync(edition.approval)).toBe(false);
  expect(existsSync(edition.stagedPath)).toBe(true);
});

test("withdrawal of per-item permission blocks the stand-alone route, including a later retry", () => {
  using sandbox = workspace();
  const { home } = sandbox;
  cpSync(sample, home, { recursive: true });
  const cfg = loadPressConfig(home);
  cfg.circle.members[0].consent_tier = "explicit-each-time";
  writeFileSync(join(home, "press.json"), JSON.stringify(cfg));
  const path = join(home, "inbox/01-garden-watering.md");
  const note = readFileSync(path, "utf8");
  const permission = note.replace("---\n", "---\nexplicit_consent: true\n");
  writeFileSync(path, permission);
  const staged = stageIssue(home, {
    draftPath: join(home, "issue-001.html"), evidencePath: join(home, "evidence/index.json"), issue: 1, targetDate,
  });
  const confirm = () => confirmSend(home, { ...keeper, stagedPath: staged.stagedHtmlPath });
  const approval = confirm();
  writeFileSync(path, note);
  expect(confirm).toThrow(/consent/);
  writeFileSync(path, permission);
  expect(confirm).toThrow(/invalidated stage proof/);
  expect(existsSync(approval.approvalPath)).toBe(false);
});

test("a newly checksummed receipt still cannot attest a different artifact identity", () => {
  using sandbox = workspace();
  const edition = stage(sandbox.home);
  const value = JSON.parse(readFileSync(edition.receipt, "utf8"));
  value.artifact_identity = "a".repeat(64);
  const raw = JSON.stringify(value);
  writeFileSync(edition.receipt, raw);
  chmodSync(edition.proof, 0o600);
  writeFileSync(edition.proof, `${sha256Hex(raw)}\n`);
  chmodSync(edition.proof, 0o400);
  expect(edition.confirm).toThrow(/stale verification/);
  expect(existsSync(edition.approval)).toBe(false);
});

test("stand-alone evidence has no run seal but still binds the charter and evidence bytes", () => {
  using sandbox = workspace();
  const { home } = sandbox;
  cpSync(sample, home, { recursive: true });
  const evidencePath = join(home, "evidence/index.json");
  const options = { draftPath: join(home, "issue-001.html"), evidencePath, targetDate, issue: 1 };
  const staged = stageIssue(home, options);
  const confirm = () => confirmSend(home, { ...keeper, stagedPath: staged.stagedHtmlPath });
  const approval = confirm();
  expect(approval.sha256).toBe(staged.receipt.sha256);
  appendFileSync(evidencePath, " ");
  expect(confirm).toThrow(/frozen evidence/);
  expect(existsSync(approval.approvalPath)).toBe(false);
  stageIssue(home, options);
  appendFileSync(join(home, "CHARTER.md"), " ");
  expect(confirm).toThrow(/protected/);
});

test("stand-alone frozen printable flags cannot supply missing per-item consent", () => {
  using sandbox = workspace();
  const { home } = sandbox;
  cpSync(sample, home, { recursive: true });
  const cfg = loadPressConfig(home);
  cfg.circle.members[0].consent_tier = "explicit-each-time";
  writeFileSync(join(home, "press.json"), JSON.stringify(cfg));
  expect(() => stageIssue(home, {
    draftPath: join(home, "issue-001.html"), evidencePath: join(home, "evidence/index.json"), issue: 1, targetDate,
  })).toThrow(/consent/);
});

for (const revoke of [false, true]) {
  test(`CLI confirm-send ${revoke ? "denies a revoked scope" : "approves the intact issue"} after stage`, () => {
    using sandbox = workspace();
    const { home } = sandbox;
    const { draftPath } = prepare(home);
    const stage = cli("stage", home, draftPath, "--target", targetDate, "--issue", "1", "--run", runId);
    expect(stage.exitCode, stage.stderr.toString()).toBe(0);
    const base = join(home, ".scheduled", `issue-001-${targetDate}`);
    if (revoke) {
      const config = loadPressConfig(home);
      config.circle.members[0].allowed_scopes = [];
      writeFileSync(join(home, "press.json"), JSON.stringify(config));
    }

    const result = cli("confirm-send", home, "--staged", `${base}.html`, "--i-am-the-keeper", "--confirm", keeper.confirm);
    expect(result.exitCode, result.stderr.toString()).toBe(revoke ? 1 : 0);
    expect(existsSync(`${base}.approved.json`)).toBe(!revoke);
    if (revoke) {
      expect(result.stderr.toString()).toMatch(/consent|protected|integrity seal/i);
      expect(result.stdout.toString()).toBe("");
    } else {
      expect(statSync(`${base}.approved.json`).mode & 0o777).toBe(0o400);
      expect(JSON.parse(readFileSync(`${base}.approved.json`, "utf8")).sha256).toBe(JSON.parse(stage.stdout.toString()).sha256);
    }
  });
}
