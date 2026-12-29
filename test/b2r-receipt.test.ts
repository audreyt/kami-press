// not Bend: present complete and incomplete JSON records to the project receipt reader.
import { expect, test } from "bun:test";
import { checkReceipt, type ExpectedInputs } from "../scripts/b2r-receipt";

// A small wire fixture for the fields consumed by the kit. The opt-in run exercises real proofs.
const expected: ExpectedInputs = {
  kernel: "kernel.bend", laws: "LAWS.bend", crate: "sample", mutants: "mutants",
  target: "hold", names: ["hold", "keep"], bendLock: "bend",
  hashes: new Map([["kernel.bend", "kernel"], ["LAWS.bend", "laws"], ["mutants/mutations.json", "plan"]]),
};
function receipt() {
  return {
    format: "b2r-assurance-v1", status: "passed", version: "0.5.0",
    locks: { bend: "bend", antt: "2832934509e015345ae8c21aa5ea875a745a9de821c8239d8ce543def8666a55" },
    translation: {
      crateName: "sample", bendInputs: { "kernel.bend": "kernel", "LAWS.bend": "laws" },
      sourceInputs: { kernel: { sha256: "kernel" }, laws: { sha256: "laws" } },
    },
    clients: [], clientsManifestSha256: null, requireCore: true, omittedGenerics: [],
    readBack: {
      functions: 1, equations: 2, confirmed: 2, checkedBy: { classify: "core" },
      laws: 2, lawsCheckedBy: { hold: "core", keep: "core" }, unread: [], outside: [], fallback: [],
    },
    coverage: ["hold", "keep"].map(law => ({ law, declaration: `law-${law}`, readBack: "core", proof: "generated" })),
    antt: {
      spec: { ok: true, verdict: "accepted" }, source: { checkedSpec: true, checkedLaws: true },
      trust: { holes: 0, axioms: [], cacheUsed: false, nativeExtensions: ["nat"] },
      laws: ["hold", "keep"].map(name => ({ name, declName: `law-${name}`, status: "proved" })), theorems: [],
    },
    mutations: { planSha256: "plan", results: [{ target: { kind: "law", law: "hold" },
      refuted: [{ name: "hold", declName: "law-hold", status: "refuted" }] }] },
  };
}
function grade(value: unknown, exitCode = 0) {
  return checkReceipt({ stdout: JSON.stringify(value), stderr: "", exitCode }, expected).grade;
}
test("only a fresh successful run can certify both laws", () => {
  expect(grade(receipt())).toBe("FULL");
  expect(grade(receipt(), 1)).toBe("FAIL");
  expect(grade({ status: "passed" })).toBe("FAIL");
});
test("the calendar mutation targets must all be named and refuted in order", () => {
  const plan = { ...expected, furtherTargets: ["keep"] };
  const value = receipt();
  const verify = () => checkReceipt({ stdout: JSON.stringify(value), stderr: "", exitCode: 0 }, plan);
  expect(verify().grade).toBe("FAIL");
  value.mutations.results.push({ target: { kind: "law", law: "keep" },
    refuted: [{ name: "keep", declName: "law-keep", status: "refuted" }] });
  expect(verify().grade).toBe("FULL");
  expect(verify().antt).toContain("hold, keep");
  value.mutations.results.reverse();
  expect(verify().grade).toBe("FAIL");
  value.mutations.results.reverse();
  value.mutations.results[1]!.refuted = [];
  expect(verify().grade).toBe("FAIL");
});

const corruptions: Record<string, (r: ReturnType<typeof receipt>) => void> = {
  "another compiler": r => { r.locks.bend = "other"; },
  "an altered law file": r => { r.translation.bendInputs["LAWS.bend"] = "other"; },
  "another kernel": r => { r.translation.sourceInputs.kernel.sha256 = "other"; },
  "reader fallback": r => { r.readBack.checkedBy.classify = "reader"; },
  "missing equation": r => { r.readBack.confirmed = 1; },
  "duplicate coverage": r => { r.coverage[1] = r.coverage[0]; },
  "substituted statement": r => { r.antt.laws[1].declName = "law-hold"; },
  "incomplete source comparison": r => { r.antt.source.checkedLaws = false; },
  "unproven law": r => { r.antt.laws[0].status = "not found"; },
  "unapproved native extension": r => { r.antt.trust.nativeExtensions.push("string"); },
  "cache hit": r => { r.antt.trust.cacheUsed = true; },
  "hole": r => { r.antt.trust.holes = 1; },
  "another mutation plan": r => { r.mutations.planSha256 = "wrong"; },
  "no counterexample": r => { r.mutations.results[0].refuted[0].status = "not found"; },
};
for (const [fault, corrupt] of Object.entries(corruptions)) {
  test(`rejects a passed receipt with ${fault}`, () => {
    const value = receipt();
    corrupt(value);
    expect(grade(value)).toBe("FAIL");
  });
}
