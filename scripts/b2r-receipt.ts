// not Bend: read the b2r JSON wire format and print the verified mutation targets.
/** Accept only evidence for the frozen kit sources, never a count alone. */
import { dirname, join, relative } from "node:path";

export const B2R_VERSION = "0.5.0";
const ANTT_LOCK = "2832934509e015345ae8c21aa5ea875a745a9de821c8239d8ce543def8666a55";
export interface ExpectedInputs {
  readonly kernel: string;
  readonly laws: string;
  readonly crate: string;
  readonly clients?: string;
  readonly clientPlan?: unknown;
  readonly mutants: string;
  readonly target: string;
  readonly furtherTargets?: readonly string[];
  readonly hashes: ReadonlyMap<string, string>;
  readonly bendLock: string;
  readonly names: readonly string[];
}
type ProcessResult = { readonly exitCode: number; readonly stdout: string; readonly stderr: string };
type Row = Record<string, unknown>;
class InvalidReceipt extends Error {}

function requireEvidence(condition: unknown, field: string): asserts condition {
  if (!condition) throw new InvalidReceipt(`Missing or inconsistent evidence: ${field}`);
}
function row(value: unknown): Row {
  requireEvidence(typeof value === "object" && value !== null && !Array.isArray(value), "object");
  return Object.fromEntries(Object.entries(value));
}
function rows(value: unknown): Row[] {
  requireEvidence(Array.isArray(value), "array");
  return value.map(row);
}
function empty(value: unknown): boolean {
  return Array.isArray(value) && value.length === 0;
}
function exactNames(actual: readonly unknown[], expected: readonly string[]): boolean {
  const set = new Set(actual);
  return actual.length === expected.length && set.size === actual.length && expected.every(n => set.has(n));
}

function checkInputs(r: Row, expected: ExpectedInputs) {
  const locks = row(r.locks);
  requireEvidence(locks.bend === expected.bendLock && locks.antt === ANTT_LOCK, "compiler locks");
  const tr = row(r.translation);
  const files = row(tr.bendInputs);
  const src = row(tr.sourceInputs);
  const dir = dirname(expected.laws);
  const graph = [...expected.hashes].filter(([file]) => file.endsWith(".bend") && !file.endsWith("PROOF.bend"));
  requireEvidence(tr.crateName === expected.crate && graph.length === Object.keys(files).length, "crate inputs");
  for (const [path, hash] of graph) requireEvidence(files[relative(dir, path)] === hash, path);
  for (const key of ["kernel", "laws"] as const) {
    const hash = expected.hashes.get(expected[key]);
    requireEvidence(hash && row(src[key]).sha256 === hash, key);
  }
  const modules = rows(r.clients);
  if (expected.clients) {
    const manifest = expected.hashes.get(join(expected.clients, "clients.json"));
    requireEvidence(manifest && manifest === r.clientsManifestSha256, "clients.json");
    const plan = row(expected.clientPlan);
    requireEvidence(plan.format === "b2r-clients-v1", "clients format");
    const planned = rows(plan.modules);
    requireEvidence(modules.length > 0 && modules.length === planned.length, "client inventory");
    for (const module of planned) {
      requireEvidence(typeof module.file === "string" && Array.isArray(module.theorems) &&
        module.theorems.every(t => typeof t === "string"), "client declaration inventory");
      const proof = expected.hashes.get(join(expected.clients, module.file));
      const seen = modules.filter(m => m.file === module.file);
      requireEvidence(proof && seen.length === 1 && seen[0].sha256 === proof &&
        Array.isArray(seen[0].theorems) && exactNames(seen[0].theorems, module.theorems), module.file);
    }
  } else {
    requireEvidence(empty(modules) && r.clientsManifestSha256 === null, "unexpected clients");
  }
}

function checkCoverage(r: Row, expected: ExpectedInputs) {
  const a = row(r.antt);
  const spec = row(a.spec);
  const source = row(a.source);
  requireEvidence(spec.ok === true && spec.verdict === "accepted" &&
    source.checkedSpec === true && source.checkedLaws === true, "spec and law comparison");
  const t = row(a.trust);
  requireEvidence(t.cacheUsed === false && t.holes === 0 && empty(t.axioms) &&
    Array.isArray(t.nativeExtensions) && exactNames(t.nativeExtensions, ["nat"]), "AnTT trust");
  const laws = rows(a.laws);
  const coverage = rows(r.coverage);
  const names = expected.names;
  requireEvidence(names.length > 0 && new Set(names).size === names.length &&
    exactNames(laws.map(l => l.name), names) && exactNames(coverage.map(l => l.law), names), "law inventory");
  const theorems = rows(a.theorems);
  const bound = expected.clients ? rows(row(expected.clientPlan).bindings ?? []) : [];
  const declarations = rows(r.clients).flatMap(m => {
    requireEvidence(Array.isArray(m.theorems), "theorem inventory");
    return m.theorems.map(t => `${m.file}:${t}`);
  });
  requireEvidence(exactNames(theorems.map(v => `${v.file}:${v.declName}`), declarations) &&
    theorems.every(v => v.status === "proved"), "client declarations");
  requireEvidence(new Set(bound.map(b => b.law)).size === bound.length, "duplicate binding");
  if (expected.crate === "desk_check") {
    requireEvidence(exactNames(bound.map(v => v.law), [
      "a_record_bears_out_its_author", "a_safe_version_always_brings_one_paper",
      "style_never_costs_the_family_its_paper",
    ]) && bound.every(v => v.file === "desk.antt" && v.theorem === `law-${v.law}`) &&
      declarations.length === 4 && declarations.includes("desk.antt:same-self"), "desk proof inventory");
  }
  for (const name of names) {
    const law = laws.find(l => l.name === name);
    const item = coverage.find(l => l.law === name);
    requireEvidence(law?.status === "proved" && law.declName === `law-${name}` &&
      item?.readBack === "core" && item.declaration === law.declName, name);
    const planned = bound.find(v => v.law === name);
    if (planned) {
      const binding = row(item.proof);
      requireEvidence(binding.file === planned.file && binding.theorem === planned.theorem &&
        theorems.some(t => t.file === binding.file && t.declName === binding.theorem) &&
        binding.law === name, `binding ${name}`);
    } else requireEvidence(item.proof === "generated", `proof ${name}`);
  }
  requireEvidence(bound.every(v => typeof v.law === "string" && names.includes(v.law)), "missing bound law");
  return bound.length;
}

function checkMutation(value: unknown, expected: ExpectedInputs) {
  const plan = row(value);
  const hash = expected.hashes.get(join(expected.mutants, "mutations.json"));
  const results = rows(plan.results);
  const targets = [expected.target, ...expected.furtherTargets ?? []];
  requireEvidence(hash && plan.planSha256 === hash && results.length === targets.length, "mutation plan");
  for (const [index, trial] of results.entries()) {
    const target = row(trial.target);
    const name = targets[index];
    requireEvidence(target.kind === "law" && target.law === name && expected.names.includes(name) &&
      rows(trial.refuted).some(v => v.name === name && v.status === "refuted" &&
        v.declName === `law-${name}`), "mutation refutation");
  }
  return targets;
}

export function checkReceipt(result: ProcessResult, expected: ExpectedInputs) {
  try {
    if (result.exitCode !== 0) throw new InvalidReceipt(`b2r verify exited ${result.exitCode}: ${result.stderr.slice(0, 900)}`);
    const r = row(JSON.parse(result.stdout));
    requireEvidence(r.format === "b2r-assurance-v1" && r.version === B2R_VERSION && r.status === "passed", "verdict");
    checkInputs(r, expected);
    const rb = row(r.readBack);
    const functions = Object.values(row(rb.checkedBy));
    const lawChecks = row(rb.lawsCheckedBy);
    requireEvidence(r.requireCore === true && empty(r.omittedGenerics) && empty(rb.fallback) &&
      empty(rb.outside) && empty(rb.unread) && Number.isSafeInteger(rb.equations) &&
      rb.equations === rb.confirmed && typeof rb.equations === "number" && rb.equations > 0 &&
      functions.length > 0 && rb.functions === functions.length && functions.every(f => f === "core") &&
      rb.laws === expected.names.length && exactNames(Object.keys(lawChecks), expected.names) &&
      Object.values(lawChecks).every(v => v === "core"), "core read-back");
    const bound = checkCoverage(r, expected);
    const targets = checkMutation(r.mutations, expected);
    const count = expected.names.length;
    return {
      grade: "FULL" as const, problems: [], receipt: r,
      readBack: { status: "core" as const, detail: `${rb.functions} functions, ${rb.confirmed}/${rb.equations} equations, ${count} laws` },
      antt: `${count}/${count} proved (${count - bound} generated, ${bound} bound); no cache, axioms or holes; native nat; mutant${targets.length === 1 ? "" : "s"} refuted: ${targets.join(", ")}`,
    };
  } catch (error: unknown) {
    if (!(error instanceof InvalidReceipt || error instanceof SyntaxError)) throw error;
    return {
      grade: "FAIL" as const, problems: [error.message],
      readBack: { status: "error" as const, detail: "no accepted receipt" }, antt: "not certified",
    };
  }
}
