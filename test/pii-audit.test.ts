import { describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { auditDirectory, loadDenylist, scanContentForPii } from "../scripts/pii-audit";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("zero-PII repository & content audit", () => {
  test("catches emails, real phones, machine paths, agent state paths, secret prefixes, EXIF, and denylist terms", () => {
    const leakEmail = ["member", "civic-group.invalid"].join("@");
    const leakPhone = ["415", "890", "1234"].join("-");
    const leakHome = ["", "Users", "alice", "private", "doc.txt"].join("/");
    const leakDb = ["openclaw", "agent"].join("-") + "." + "sqlite";
    const leakToken = ["sk", "-", "abcdefghijklmnopqrstuvwxyz"].join("");
    const dirtyJpg = Buffer.from([0xff, 0xd8, 0x45, 0x78, 0x69, 0x66, 0xff, 0xd9]).toString("base64");

    const sample = [
      leakEmail,
      leakPhone,
      leakHome,
      leakDb,
      leakToken,
      `data:image/jpeg;base64,${dirtyJpg}`,
      "secret-codeword-99",
    ].join("\n");

    const findings = scanContentForPii("sample.txt", sample, ["secret-codeword-99"]);
    const rules = new Set(findings.map((f) => f.rule));
    expect(rules.has("non-example-email")).toBe(true);
    expect(rules.has("non-fictional-phone")).toBe(true);
    expect(rules.has("machine-home-path")).toBe(true);
    expect(rules.has("agent-private-state-path")).toBe(true);
    expect(rules.has("credential-token-prefix")).toBe(true);
    expect(rules.has("embedded-image-metadata")).toBe(true);
    expect(rules.has("denylist-term")).toBe(true);

    // Synthetic @example.org and 555-01xx remain allowed
    expect(scanContentForPii("clean.md", "Contact keeper@example.org or 555-0142.\n")).toEqual([]);
  });

  test("loadDenylist skips comments/blank lines and entire kami-press repository is PII-clean", () => {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-deny-"));
    try {
      const denyFile = join(dir, "deny.txt");
      writeFileSync(denyFile, "# comment\n\nprivate-project-token\n");
      expect(loadDenylist(denyFile)).toEqual(["private-project-token"]);
      writeFileSync(join(dir, "proof.antt"), "-- " + ["reader", "private.invalid"].join("@"));
      expect(auditDirectory(dir).map(f => [f.file, f.rule])).toEqual([["proof.antt", "non-example-email"]]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }

    expect(auditDirectory(REPO_ROOT)).toEqual([]);
  });
});
