// not Bend: wire compatibility test for the existing Bun receipt reader.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { digest } from "../bend-kernel";
import { checkEdition } from "../scripts/edition-check";
import { checkReceipt, type ExpectedInputs } from "../scripts/b2r-receipt";

// A small wire fixture for the fields consumed by the kit. The opt-in run exercises real proofs.
const expected: ExpectedInputs = {
  kernel: "kernel.bend", laws: "LAWS.bend", crate: "sample", mutants: "mutants",
  target: "hold", names: ["hold", "keep"], bendLock: "bend",
  hashes: new Map([["kernel.bend", "kernel"], ["LAWS.bend", "laws"], ["mutants/mutations.json", "plan"]]),
};
function receipt() {
  return {
    format: "b2r-assurance-v1", status: "passed", version: "0.6.0",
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
const corruptions: Record<string, (r: ReturnType<typeof receipt>) => void> = {
  "previous verifier": r => { r.version = "0.5.0"; },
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

// The execution harness has its own source graph. Equal counts alone
// cannot authenticate different input bytes.
function editionReceipt() {
  const rules = "law hold:\nlaw keep:\n";
  const kernel = "a b";
  const probe = "probe";
  const cases = '[{"fn":"ok","args":[0],"expected":true}]';
  const plan = JSON.stringify({ mutations: [
    {name:"first",find:"a",replace:"z",expect:{law:"hold"}},
    {name:"second",find:"b",replace:"y",expect:{law:"keep"}},
  ] });
  const files = new Map([["kernel.bend",kernel],["LAWS.bend",rules],["probe.bend",probe],
    ["cases.json",cases],["mutants/mutations.json",plan]]);
  const raw = receipt();
  const k = digest(kernel);
  const l = digest(rules);
  const p = digest(probe);
  const evidence = {
    ...raw,
    locks:{...raw.locks,bend:digest(readFileSync(join(import.meta.dir,"../bend-compiler.lock.json")))},
    translation:{crateName:"edition",bendInputs:{"kernel.bend":k,"LAWS.bend":l},
      sourceInputs:{kernel:{sha256:k},laws:{sha256:l}}},
    comparison:{
      casesSha256:digest(cases),
      harness:{path:"probe.bend",sha256:p,kernelSha256:k,bendInputs:{"kernel.bend":k,"probe.bend":p}},
      results:[{fn:"ok",args:[0],expected:true,native:true,wasm:true,rust:true}],
    },
    mutations:{
      planSha256:digest(plan),
      results:[
        {...raw.mutations.results[0],name:"first",kernelSha256:digest("z b")},
        {...raw.mutations.results[0],name:"second",kernelSha256:digest("a y"),
          target:{kind:"law",law:"keep"},refuted:[{name:"keep",status:"refuted",declName:"law-keep"}]},
      ],
    },
  };
  return {files,evidence};
}

test("edition keeps harness and core graphs separate and checks each changed program", () => {
  const {files,evidence} = editionReceipt();
  expect(checkEdition(files,evidence).targets).toEqual(["hold","keep"]);
  const other = structuredClone(evidence);
  other.comparison.harness.bendInputs["probe.bend"] = digest("replacement");
  expect(() => checkEdition(files,other)).toThrow("Wrong execution harness");
  const altered = structuredClone(evidence);
  altered.mutations.results[1].kernelSha256 = digest("unrelated");
  expect(() => checkEdition(files,altered)).toThrow("Wrong mutant 2");
  const mismatch = structuredClone(evidence);
  mismatch.comparison.results[0].rust = false;
  expect(() => checkEdition(files,mismatch)).toThrow("Mismatch on case 1");
});
