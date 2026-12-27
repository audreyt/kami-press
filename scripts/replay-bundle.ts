/** Assemble previously produced local receipts. Never executes files from an evidence directory.
 * This consistency check cannot authenticate a hostile producer. Re-run the proofs to check them. */
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { digest, KERNELS } from "../bend-kernel";
import { SUPPORT } from "./b2r-check";
import { B2R_VERSION, checkReceipt } from "./b2r-receipt";
import { check, models, root, sources, validate } from "./commitments";
import { scanContentForPii } from "./pii-audit";
import { demonstration } from "../examples/commitments/run";

const editionDate = "2026-12-27";
const edition = `${editionDate}-r2`;
const files = new Map<string, string>();
const downloads = new Map<string, string>();
const encode = (value: unknown) => JSON.stringify(value, null, 4) + "\n";
function publicText(path: string, body: string) {
  check(!scanContentForPii(path, body).length && !/\/(?:private\/)?(?:tmp|var\/folders|Volumes)\//u.test(body),
    `Review private material in ${path}`);
  return body;
}
function collect(path: string) {
  const abs = join(root, path);
  check(lstatSync(abs).isFile(), `Not a regular source: ${path}`);
  const body = publicText(path, readFileSync(abs, "utf8"));
  files.set(path, body);
  return body;
}
function publish(name: string, body: string) {
  downloads.set(name, publicText(name, body));
  files.set(`evidence/${name}`, body);
}

function collectCore(dir: string) {
  const core = JSON.parse(readFileSync(join(dir, "core.json"), "utf8"));
  check(core.b2r === B2R_VERSION && core.verdict === "FULL" && core.exitCode === 0 &&
    core.kernels.length === KERNELS.length, "Incomplete shipping records");
  for (const [index, source] of KERNELS.entries()) {
    const support = SUPPORT[source.kernel];
    const entry = core.kernels[index];
    check(entry.kernel === source.kernel && entry.grade === "FULL", source.kernel);
    const mutants = join(dirname(source.kernel), "mutants");
    const inputs = [...source.inputs, join(mutants, "mutations.json")];
    if (support.clients) inputs.push(`${support.clients}/clients.json`, `${support.clients}/desk.antt`);
    const hashes = new Map(inputs.map(file => [file, digest(collect(file))]));
    const generated = collect(source.generated);
    for (const file of source.inputs) check(generated.includes(` * ${file}: ${hashes.get(file)}\n`), file);
    const result = checkReceipt({ stdout: encode(entry.receipt), stderr: "", exitCode: 0 }, {
      ...support, kernel: source.kernel, mutants, hashes,
      clientPlan: support.clients ? JSON.parse(collect(`${support.clients}/clients.json`)) : undefined,
      names: [...collect(support.laws).matchAll(/^law\s+(\w+):/gmu)].map(m => m[1]),
      bendLock: digest(collect("bend-compiler.lock.json")),
    });
    check(result.grade === "FULL", result.problems.join("; "));
    publish(`${support.crate}.json`, encode(entry.receipt));
    publish(`${support.crate}.txt`, collect(support.laws));
  }
}

function collectModel(dir: string, model: string) {
  const batch = JSON.parse(readFileSync(join(dir, `${model}.json`), "utf8"));
  check(batch.format === "kami-commitments-v1" && batch.models.length === 1, model);
  const [entry] = batch.models;
  const snapshot = sources(model);
  const summary = validate(model, snapshot, entry.receipt);
  check(entry.model === model && entry.laws === summary.laws &&
    JSON.stringify(entry.sources) === JSON.stringify(summary.sources), `Stale inputs: ${model}`);
  check(entry.readBack.split(" ").includes(`laws=${summary.laws}`) &&
    ["reader=0", "reader_laws=0", "unread=0", "outside=0"].every(s => entry.readBack.split(" ").includes(s)),
  `Partial Bend proof read-back: ${model}`);
  for (const [path, text] of snapshot) {
    files.set(`kernel/commitments/${model}/${path}`, publicText(path, text));
  }
  publish(`${model}.txt`, snapshot.get("LAWS.bend") ?? "");
  publish(`${model}.json`, encode(entry));
  return { model, laws: summary.laws, refutations: summary.targets, comparisons: summary.compared };
}

function collectMath(dir: string) {
  const report = JSON.parse(readFileSync(join(dir, "mathlib.json"), "utf8"));
  const runner = collect("scripts/mathlib-check.sh");
  const config = collect("kernel/mathlib/antt-project.json");
  const src = [...files.keys()].filter(p => p.startsWith("kernel/mathlib/src/")).sort()
    .map(p => [p.slice("kernel/mathlib/src/".length), digest(files.get(p) ?? "")]);
  const hash = digest(JSON.stringify([digest(config), src]));
  check(report.verdict === "accepted" && report.projectSha256 === hash &&
    runner.includes(`--expect-sha256 ${hash}`) && report.statementPinChecked === true &&
    report.standaloneLawsChecked === true && report.cacheUsed === false &&
    report.usedAxioms.length === 0 && report.reachedAxioms.join() === "Prim.Axiom.lem" &&
    report.nativeExtensions.join() === "nat", "Mathlib scope or project mismatch");
  const shipping = JSON.parse(downloads.get("press_kernel.json") ?? "");
  check(shipping.translation.files["specs/Lib.antt"] === report.specSha256, "Mathlib used a different shipping spec");
  publish("mathlib.json", encode(report));
  publish("mathlib.txt", src.map(([file]) => files.get(`kernel/mathlib/src/${file}`)).join("\n"));
}

async function zip() {
  const work = mkdtempSync(join(tmpdir(), "kami-replay-"));
  try {
    for (const [path, body] of files) {
      const dest = join(work, path);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, body, { flag: "wx", mode: 0o644 });
      const stamp = new Date(`${editionDate}T00:00:00Z`);
      utimesSync(dest, stamp, stamp);
    }
    const child = Bun.spawn(["zip", "-X", "-q", "-", ...[...files.keys()].sort()], {
      cwd: work, env: { ...process.env, TZ: "UTC", ZIPOPT: "" }, stdin: "ignore", stdout: "pipe",
      stderr: "inherit", timeout: 60_000,
    });
    const [bytes, status] = await Promise.all([new Response(child.stdout).arrayBuffer(), child.exited]);
    check(status === 0 && bytes.byteLength > 0, "Archive failed");
    return new Uint8Array(bytes);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function main([input, dest, ...extra]: string[]) {
  check(input && dest && !extra.length, "Usage: bun scripts/replay-bundle.ts RECEIPT_DIR NEW_DIRECTORY");
  const dir = resolve(input);
  for (const path of ["LICENSE", "bend-kernel.ts", "kernel/press-antt.json", "kernel/mathlib/src/Lib.antt",
    "kernel/mathlib/src/Execution.antt", "kernel/mathlib/src/Exchange.antt", "examples/elm-street-gazette/CHARTER.md",
    "examples/commitments/README.md", "test/commitment-traces.test.ts",
    "scripts/b2r-check.ts", "scripts/b2r-receipt.ts", "scripts/commitments.ts", "scripts/pii-audit.ts"]) collect(path);
  for (const name of ["trace", "flood", "gazette", "rules", "replay", "run"]) collect(`examples/commitments/${name}.ts`);
  const traces = demonstration();
  for (const trace of [traces.flood, traces.gazette]) {
    check(trace.complete && trace.counterfactuals.length > 0 &&
      trace.counterfactuals.every(item => item.stoppedAt === item.replacement.id), "Trace failed");
  }
  publish("traces.json", encode(traces));
  files.set("README.md", collect("docs/replay.md"));
  collectCore(dir);
  const reference = models.map(model => collectModel(dir, model));
  collectMath(dir);
  const bytes = await zip();
  const hashes = Object.fromEntries([...downloads].map(([name, body]) => [name, digest(body)]));
  const index = {
    format: "kami-replay-v1", edition, b2r: B2R_VERSION, fieldAudit: null, binaryEquivalence: "not-proved",
    reference, sha256: { ...hashes, "replay.zip": digest(bytes) },
  };
  mkdirSync(dest);
  for (const [name, body] of downloads) writeFileSync(join(dest, name), body, { flag: "wx" });
  writeFileSync(join(dest, "replay.zip"), bytes, { flag: "wx" });
  writeFileSync(join(dest, "index.json"), encode(index), { flag: "wx" });
  console.log(`${edition} ${reference.length} models; index SHA-256 ${digest(encode(index))}`);
}
if (import.meta.main) await main(process.argv.slice(2));
