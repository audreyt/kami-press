import { describe, expect, test } from "bun:test";
import { flood } from "../examples/commitments/flood";
import { gazette } from "../examples/commitments/gazette";
import { counterfactual, replay } from "../examples/commitments/replay";
import { demonstration } from "../examples/commitments/run";
import { label, type Event } from "../examples/commitments/trace";

const report = demonstration();

describe("Flood assistant", () => {
  test("priority does not decide eligibility or erase missing and dissenting voices", () => {
    const first = report.flood.steps.find(s => s.event.kind === "listen");
    expect(first?.result).toMatchObject({
      facts: { missing: ["displaced-workers"], dissent: ["renters"], priority: true, decidesEligibility: false },
    });
    expect(first?.ledger.open).toEqual([{ id: "d:human-review", origin: "e:kiosk", owner: "participation-officer" }]);
  });

  for (const [denialPct, appealsPct, pauseDistrict, rollbackForAppeals] of [
    [25, 20, false, false], [26, 20, true, false], [25, 21, false, true],
  ] as const) {
    test(`checks the two contract brakes independently at ${denialPct}% denials and ${appealsPct}% appeals`, () => {
      const inputs = flood.events.map(e => e.kind === "incident" ? { ...e, denialPct, appealsPct } : e);
      const result = replay("flood", inputs);
      expect(result.steps.find(s => s.event.kind === "incident")?.result).toMatchObject({
        facts: { pauseDistrict, rollbackForAppeals },
      });
    });
  }

  test("a 15% trial may continue; failure of the community test still pauses it", () => {
    const { steps, complete } = report.flood;
    expect(complete).toBe(true);
    expect([...new Set(steps.map(s => s.event.pack))]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(steps.find(s => s.event.kind === "canary")?.result).toEqual({ outcome: "limited-trial" });
    const pause = steps.find(s => s.event.kind === "translation-failure");
    expect(pause?.result).toMatchObject({ outcome: "pause-for-translation" });
    expect(pause?.ledger.open.map(d => d.id)).toEqual(["d:human-review", "d:remedy", "d:retest"]);
  });

  test("a remedy and an answered appeal do not supply the claimant’s assessment", () => {
    expect(report.flood.ledger.open).toEqual([
      { id: "d:ask-claimant", origin: "e:repair", owner: "housing-office" },
    ]);
    expect(report.flood.steps.find(s => s.event.kind === "repair")?.result).toMatchObject({
      facts: { trust: "not-measured" },
    });
  });

  test("a corrected decision alone cannot settle the separate compensation duty", () => {
    const confirmation = report.flood.steps.find(s => s.event.kind === "repair");
    expect(confirmation?.ledger.open.map(d => d.id)).toEqual(["d:remedy", "d:ask-claimant"]);
  });

  test("each counterexample stops at the attempted act for the relevant reason", () => {
    expect(report.flood.counterfactuals.map(c => [c.stoppedAt, c.stopped])).toEqual([
      ["e:kiosk", "false-unanimity"], ["e:kiosk", "changed-frozen-roster"], ["e:denial", "unbacked-promise"],
      ["e:shadow", "shadow-cannot-pay"], ["e:trial", "trial-must-roll-back"],
      ["e:repair", "human-review-required"], ["e:repair", "wrong-tested-rule"], ["e:redress", "incomplete-redress"],
      ["e:remedy", "missing-cross-group-support"],
      ["e:transfer", "private-history"], ["e:transfer", "duties-not-conserved"],
    ]);
  });

  test("reordering the same registered groups does not change the result", () => {
    const inputs = flood.events.map(e => e.kind === "listen" ? { ...e, roster: [...e.roster].reverse() } : e);
    expect(replay("flood", inputs).complete).toBe(true);
  });

  test("the appeal must cite the rule on the original denial", () => {
    const inputs = flood.events.map(e => e.kind === "translation-failure" ? { ...e, appliedRule: 2 } : e);
    expect(replay("flood", inputs).stopped).toBe("wrong-applied-rule");
  });

  test("a different regression of the right rule does not close the appeal", () => {
    const inputs = flood.events.map(e => e.kind === "repair" ? { ...e, regression: "payment-review" } : e);
    expect(replay("flood", inputs).stopped).toBe("wrong-appeal-regression");
  });
});

describe("Elm Street Gazette", () => {
  test("correcting copy and removing the verse leave two separate replies due, without approving a send", () => {
    const copy = report.gazette.steps.find(s => s.event.kind === "review-copy");
    expect(copy?.result).toMatchObject({ facts: { sendApproved: false } });
    expect(copy?.ledger.open).toEqual([
      { id: "d:notify-readers", origin: "e:correction", owner: "joint-keepers" },
      { id: "d:confirm-removal", origin: "e:withdrawal", owner: "joint-keepers" },
    ]);
  });

  test("a reader can challenge the revision after the handover and the poet’s reply", () => {
    expect(report.gazette.complete).toBe(true);
    expect(report.gazette.ledger.open).toEqual([
      { id: "d:notify-readers", origin: "e:correction", owner: "successor-editor" },
      { id: "d:side-door", origin: "e:challenge", owner: "successor-editor" },
    ]);
  });

  test("a valid link alone, an older notice, a revoked verse and a stale review copy all fail", () => {
    expect(report.gazette.counterfactuals.map(c => [c.stoppedAt, c.stopped])).toEqual([
      ["e:rewrite", "correction-not-in-copy"], ["e:rewrite", "wrong-revision-evidence"],
      ["e:rewrite", "withdrawn-material"], ["e:review", "stale-copy"],
      ["e:handover", "duties-not-conserved"],
    ]);
  });

  const revision = gazette.events.find(e => e.kind === "revise");
  if (!revision) throw new TypeError("Expected an editorial revision");
  for (const [change, reason] of [
    [{ parent: 0 }, "wrong-parent"],
    [{ notice: { ...revision.notice, request: "request:elsewhere" } }, "wrong-revision-evidence"],
    [{ notice: { ...revision.notice, slot: "garden" } }, "wrong-revision-evidence"],
    [{ reviewed: false }, "unreviewed-revision"],
  ] as const) {
    test(`withholds revision credit for ${JSON.stringify(change)}`, () => {
      const result = counterfactual("gazette", { ...revision, ...change });
      expect(result.stopped).toBe(reason);
      expect(result.ledger.open.map(d => d.id)).toEqual([
        "d:correct-hours", "d:notify-readers", "d:remove-verse", "d:confirm-removal",
      ]);
    });
  }
});

describe("Joining decisions and preserving duties", () => {
  test("matching event IDs cannot join a reply from another decision", () => {
    const inputs = flood.events.map(e => e.kind === "answer" ? { ...e, decisionId: gazette.decisionId } : e);
    const result = replay("flood", inputs);
    expect(result.stopped).toBe("wrong-decision");
    expect(result.ledger.open.map(d => d.id)).toEqual(["d:ask-claimant", "d:appeal"]);
  });

  const reply = flood.events.find(e => e.kind === "answer");
  if (!reply) throw new TypeError("Expected a housing reply");
  for (const [change, reason] of [
    [{ by: "participation-officer" }, "wrong-owner"],
    [{ target: "e:repair" }, "wrong-duty"],
  ] as const) {
    test(`a reply with ${reason} cannot discharge the late appeal`, () => {
      const result = counterfactual("flood", { ...reply, ...change });
      expect(result.stopped).toBe(reason);
      expect(result.ledger.open.map(d => d.id)).toEqual(["d:ask-claimant", "d:appeal"]);
    });
  }

  const transfer = flood.events.find(e => e.kind === "handover");
  if (!transfer) throw new TypeError("Expected a transfer");
  for (const [change, reason] of [
    [{ accepted: false }, "no-accountable-successor"],
    [{ route: "" }, "no-accountable-successor"],
    [{ carry: ["d:ask-claimant", "d:retest"] }, "duties-not-conserved"],
    [{ carry: ["d:ask-claimant", "d:appeal", "d:appeal"] }, "duties-not-conserved"],
  ] as const) {
    test(`refusing ${JSON.stringify(change)} leaves the machine off and the officer responsible`, () => {
      const result = counterfactual("flood", { ...transfer, ...change });
      expect(result.stopped).toBe(reason);
      expect(result.ledger.authority).toBe("expired");
      expect(result.ledger.open).toEqual([
        { id: "d:ask-claimant", origin: "e:repair", owner: "participation-officer" },
        { id: "d:appeal", origin: "e:last-minute", owner: "participation-officer" },
      ]);
    });
  }

  const extra = {
    decisionId: gazette.decisionId, id: "e:access", kind: "challenge", duty: "d:ramp",
    target: "e:rewrite", route: gazette.route, label: label("Is the ramp open?", "坡道有開放嗎？"),
  } as const;

  test("a new objection between expiry and acceptance invalidates a previously correct list", () => {
    const inputs = gazette.events.flatMap<Event>(e => e.kind === "handover" ? [extra, e] : [e]);
    const result = replay("gazette", inputs);
    expect(result.stopped).toBe("duties-not-conserved");
    expect(result.ledger.open.at(-1)).toEqual({ id: "d:ramp", origin: "e:access", owner: "joint-keepers" });
  });

  test("the successor can accept an updated list in any order and keep answers distinct", () => {
    const inputs = gazette.events.flatMap<Event>(e => e.kind === "handover"
      ? [extra, { ...e, carry: [extra.duty, ...e.carry] }] : [e]);
    const result = replay("gazette", inputs);
    expect(result.complete).toBe(true);
    expect(result.ledger.open.map(d => [d.id, d.owner])).toEqual([
      ["d:notify-readers", "successor-editor"], ["d:ramp", "successor-editor"], ["d:side-door", "successor-editor"],
    ]);
  });

  for (const [attempt, reason] of [
    [{ ...extra, id: "e:reply" }, "duplicate-event"],
    [{ ...extra, duty: "d:confirm-removal" }, "duty-id-reused"],
    [{ ...extra, target: "e:unknown" }, "unknown-target"],
    [{ ...extra, route: "" }, "unreachable-reviewer"],
    [{ ...gazette.events[4], id: "e:restart" }, "authority-expired"],
  ] as const) {
    test(`post-handover refusal preserves outstanding work: ${reason}`, () => {
      const result = replay("gazette", [...gazette.events, attempt]);
      expect(result.stopped).toBe(reason);
      expect(result.ledger.open.map(d => d.id)).toEqual(["d:notify-readers", "d:side-door"]);
    });
  }
});
