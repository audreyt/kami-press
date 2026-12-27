import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initWorkspace, lastProvenDelivery, loadPressConfig, recordDelivery } from "../engine/workspace";

const edition = { issue: 1, targetDate: "2026-12-01", sha256: "c".repeat(64), sentAt: "2026-12-01T09:00:00Z" };
const attempt = { send_receipt: "delivery-A", platform_record: "fanout-A" };

test("a legacy receipt-only preference cannot advance on fan-out or switch attempts during reconciliation", () => {
  const dir = mkdtempSync(join(tmpdir(), "kami-delivery-"));
  try {
    initWorkspace(dir);
    const config = loadPressConfig(dir);
    config.delivery.require_three_layer_proof = false;
    writeFileSync(join(dir, "press.json"), JSON.stringify(config));
    const partial = recordDelivery(dir, { ...edition, proof: attempt });
    expect(partial.record.status).toBe("sent-unproven");
    expect(lastProvenDelivery(dir)).toBeNull();
    expect(() => recordDelivery(dir, { ...edition, proof: {
      ...attempt, send_receipt: "delivery-B", endpoint_confirm: "arrival-B",
    } })).toThrow(/attempt/);
    expect(JSON.parse(readFileSync(partial.recordPath, "utf8"))).toEqual(partial.record);
    recordDelivery(dir, { ...edition, proof: { ...attempt, endpoint_confirm: "arrival-A" } });
    expect(lastProvenDelivery(dir)?.issue).toBe(1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("an old proven label without endpoint evidence stops numbering rather than inviting a resend", () => {
  const dir = mkdtempSync(join(tmpdir(), "kami-delivery-"));
  try {
    initWorkspace(dir);
    const partial = recordDelivery(dir, { ...edition, proof: attempt });
    writeFileSync(partial.recordPath, JSON.stringify({ ...partial.record, status: "proven" }));
    expect(() => lastProvenDelivery(dir)).toThrow(/reconcile/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
