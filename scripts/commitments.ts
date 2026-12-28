// not Bend: existing build shell for the reference suites.
/** Rebuild the public reference models from frozen, explicitly enumerated sources.
 * A successful verify is not a Bend PROOF check: require both commands. */
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { digest } from "../bend-kernel";
import { B2R_VERSION, checkReceipt } from "./b2r-receipt";
import { scanContentForPii } from "./pii-audit";

export const root = dirname(import.meta.dir);
export const packs = [
  "attention", "responsibility", "competence", "responsiveness", "solidarity", "symbiosis", "kami",
] as const;
export const models: readonly string[] = [
  ...packs, "story_policy", "standing_word", "intake", "permit", "delivery", "editorial", "release",
];
const b2r = process.env.KAMI_PRESS_B2R ? resolve(process.env.KAMI_PRESS_B2R) : "b2r";

export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message);
}

export function sources(model: string) {
  check(models.includes(model), `Unknown reference model: ${model}`);
  const dir = join(root, "kernel/commitments", model);
  const names = ["kernel.bend", "LAWS.bend", "PROOF.bend", "mutants/mutations.json", "README.md"];
  const clients = join(dir, "clients");
  if (existsSync(clients)) {
    names.push("clients/clients.json");
    for (const file of readdirSync(clients).sort()) {
      if (/^[\w-]+\.antt$/u.test(file)) names.push(`clients/${file}`);
    }
  }
  if (packs.some(p => p === model) || existsSync(join(dir, "cases.json"))) names.push("cases.json");
  const files = new Map<string, string>();
  for (const file of names) {
    const path = join(dir, file);
    check(lstatSync(path).isFile(), `Expected a regular file: ${file}`);
    const value = readFileSync(path, "utf8");
    check(value.trim() && !scanContentForPii(file, value).length, `Empty or private input: ${model}/${file}`);
    files.set(file, value);
  }
  return files;
}

function field(v: unknown, key: string): unknown {
  check(v !== null && typeof v === "object" && Object.hasOwn(v, key), `Missing ${key}`);
  return Reflect.get(v, key);
}

function array(v: unknown): readonly unknown[] {
  check(Array.isArray(v) && v.length, "Expected nonempty evidence");
  return v;
}

export function checkCases(receipt: unknown, text: string) {
  const cases = array(JSON.parse(text));
  const comparison = field(receipt, "comparison");
  check(field(comparison, "casesSha256") === digest(text), "Different cases file");
  const observed = array(field(comparison, "results"));
  check(observed.length === cases.length, "Incomplete comparison");
  for (const [index, probe] of cases.entries()) {
    const answer = field(probe, "expected");
    const actual = observed[index];
    check(["fn", "args", "expected"].every(key =>
      JSON.stringify(field(actual, key)) === JSON.stringify(field(probe, key))), `Wrong case ${index + 1}`);
    check(["native", "wasm", "rust"].every(key => field(actual, key) === answer), `Mismatch on case ${index + 1}`);
  }
  return cases.length;
}

export function validate(model: string, files: ReadonlyMap<string, string>, receipt: unknown) {
  const targets = array(field(JSON.parse(files.get("mutants/mutations.json") ?? ""), "mutations")).map(m => {
    const law = field(field(m, "expect"), "law");
    check(typeof law === "string", "A mutation must name a law to refute");
    return law;
  });
  const names = [...(files.get("LAWS.bend") ?? "").matchAll(/^law\s+(\w+):/gmu)].map(m => m[1]);
  const hashes = new Map([...files].map(([path, text]) => [path, digest(text)]));
  const clientPlan = files.get("clients/clients.json");
  const result = checkReceipt({ exitCode: 0, stdout: JSON.stringify(receipt), stderr: "" }, {
    kernel: "kernel.bend", laws: "LAWS.bend", crate: model, hashes, names,
    mutants: "mutants", target: targets[0], furtherTargets: targets.slice(1),
    bendLock: digest(readFileSync(join(root, "bend-compiler.lock.json"))),
    ...(clientPlan ? { clients: "clients", clientPlan: JSON.parse(clientPlan) } : {}),
  });
  check(result.grade === "FULL", `${model}: ${result.problems.join("; ")}`);
  const cases = files.get("cases.json");
  const compared = cases ? checkCases(receipt, cases) : 0;
  return { model, laws: names.length, targets, compared, sources: Object.fromEntries(hashes) };
}

async function command(cwd: string, args: string[]) {
  const child = Bun.spawn([b2r, ...args], {
    cwd, env: process.env, stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 900_000,
  });
  const [stdout, stderr, status] = await Promise.all([
    new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited,
  ]);
  check(status === 0, `${args[0]} exited ${status}: ${stderr.slice(0, 2500)}`);
  return stdout;
}

async function verify(model: string) {
  const files = sources(model);
  const work = mkdtempSync(join(tmpdir(), "kami-commitment-"));
  try {
    for (const [file, value] of files) {
      mkdirSync(join(work, dirname(file)), { recursive: true });
      writeFileSync(join(work, file), value, { flag: "wx" });
    }
    const translation = await command(work, ["--structural", "--read-back", "--require-core", "--laws-module",
      "--kernel", "kernel.bend", "--laws", "LAWS.bend", "--proof", "PROOF.bend", "--crate-name", model, "--out", "out"]);
    const flags = ["verify", "kernel.bend", "--proof", "antt", "--require-core", "--release", "--crate-name", model,
      "--mutations", "mutants"];
    if (files.has("clients/clients.json")) flags.push("--clients", "clients");
    if (files.has("cases.json")) flags.push("--compare", "native,wasm,rust");
    const receipt: unknown = JSON.parse(await command(work, flags));
    const summary = validate(model, files, receipt);
    const expected = `laws=${summary.laws}`;
    const readBack = translation.split("\n").find(line => line.startsWith("ROUNDTRIP "));
    check(readBack && readBack.split(" ").includes(expected), "Bend did not check the entire source");
    for (const [path, value] of sources(model)) check(files.get(path) === value, `Changed: ${path}`);
    return { ...summary, readBack, receipt };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function main(args: string[]) {
  const selected = args.length ? args : models;
  check(new Set(selected).size === selected.length && selected.every(n => models.includes(n)),
    `Choose distinct models: ${models.join(" ")}`);
  check((await command(root, ["--version"])).trim() === B2R_VERSION, `Expected b2r ${B2R_VERSION}`);
  const results = new Map<string, Awaited<ReturnType<typeof verify>>>();
  const pending = [...selected];
  async function worker() {
    for (let name = pending.shift(); name; name = pending.shift()) {
      const result = await verify(name);
      results.set(name, result);
      console.error(`${name}: ${result.laws} laws, ${result.targets.length} mutations, ${result.compared} comparisons`);
    }
  }
  const workers = await Promise.allSettled(Array.from({ length: Math.min(4, selected.length) }, worker));
  for (const outcome of workers) if (outcome.status === "rejected") throw outcome.reason;
  check(results.size === selected.length, "Incomplete reference suite");
  console.log(JSON.stringify({ format: "kami-commitments-v1", models: selected.map(n => results.get(n)) }));
}
if (import.meta.main) await main(process.argv.slice(2));
