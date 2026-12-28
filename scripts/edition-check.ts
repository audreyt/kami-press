// not Bend: freeze compiler inputs, call the pinned tools and read their receipts.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { digest } from "../bend-kernel";
import { B2R_VERSION } from "./b2r-receipt";
import { check, root, validate } from "./commitments";

const inputs = ["kernel.bend", "LAWS.bend", "PROOF.bend", "probe.bend", "cases.json", "mutants/mutations.json"];
const directory = join(root, "kernel/edition");
const read = (path: string) => readFileSync(join(directory, path), "utf8");

function property(value: unknown, name: string): unknown {
  check(typeof value === "object" && value !== null && Object.hasOwn(value, name), `Missing ${name}`);
  return Reflect.get(value, name);
}

export function checkEdition(files: ReadonlyMap<string, string>, receipt: unknown) {
  // The typed comparator compiles a second crate. Its inputs must not be
  // confused with the two-file graph of the theorem-bearing crate.
  const probe = files.get("probe.bend");
  check(probe, "Missing probe");
  const result = validate("edition", new Map([...files].filter(([name]) => name !== "probe.bend")), receipt);
  check(new Set(result.targets).size === result.laws, "Each law needs a mutation");
  const harness = property(property(receipt, "comparison"), "harness");
  const graph = property(harness, "bendInputs");
  check(property(harness, "path") === "probe.bend" && property(harness, "sha256") === digest(probe) &&
    property(harness, "kernelSha256") === result.sources["kernel.bend"] &&
    property(graph, "kernel.bend") === result.sources["kernel.bend"] &&
    property(graph, "probe.bend") === digest(probe) && typeof graph === "object" && graph !== null &&
    Object.keys(graph).length === 2, "Wrong execution harness");
  const trials = property(property(receipt, "mutations"), "results");
  const plan = property(JSON.parse(files.get("mutants/mutations.json") ?? ""), "mutations");
  const source = files.get("kernel.bend");
  check(source && Array.isArray(trials) && Array.isArray(plan), "Missing mutation evidence");
  for (const [i, trial] of trials.entries()) {
    const find = property(plan[i], "find");
    const replacement = property(plan[i], "replace");
    check(typeof find === "string" && typeof replacement === "string" && source.split(find).length === 2,
      `Ambiguous mutation ${i + 1}`);
    check(property(trial, "name") === property(plan[i], "name") &&
      property(trial, "kernelSha256") === digest(source.replace(find, () => replacement)), `Wrong mutant ${i + 1}`);
  }
  return result;
}

async function run(cwd: string, args: string[]) {
  const child = Bun.spawn(args, {
    cwd, env: process.env, stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 10_800_000,
  });
  const [stdout, stderr, status] = await Promise.all([
    new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited,
  ]);
  check(status === 0, `${args[0]} exited ${status}: ${stderr.slice(0, 2500)}`);
  return stdout;
}

async function main() {
  const executable = process.env.KAMI_PRESS_B2R ? resolve(process.env.KAMI_PRESS_B2R) : "b2r";
  check((await run(root, [executable, "--version"])).trim() === B2R_VERSION, `Expected b2r ${B2R_VERSION}`);
  const files = new Map(inputs.map(file => [file, read(file)]));
  const frozen = new Map([...files, ...["kernel.generated.mjs", "../../bend-compiler.lock.json"].map(
    file => [file, read(file)] as const)]);
  const work = mkdtempSync(join(tmpdir(), "press-edition-"));
  try {
    for (const [file, text] of files) {
      mkdirSync(dirname(join(work, file)), { recursive: true });
      writeFileSync(join(work, file), text, { flag: "wx" });
    }
    console.error((await run(root, [process.execPath, "bend-kernel.ts", "--check"])).trim());
    const output = await run(work, [executable, "verify", "kernel.bend", "--proof", "antt", "--require-core",
      "--release", "--crate-name", "edition", "--compare", "native,wasm,rust", "--compare-harness", "probe.bend",
      "--mutations", "mutants/"]);
    const result = checkEdition(files, JSON.parse(output));
    for (const [file, text] of frozen) check(read(file) === text, `Input changed during verification: ${file}`);
    for (const [file, text] of files) check(readFileSync(join(work, file), "utf8") === text, `Changed snapshot: ${file}`);
    console.error(`FULL: ${result.laws} laws, ${result.targets.length} mutations, ${result.compared} comparisons`);
    console.log(output.trim());
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (import.meta.main) await main();
