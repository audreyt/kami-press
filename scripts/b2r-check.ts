#!/usr/bin/env bun
// not Bend: invoke the project proof tools and bind receipts to their frozen inputs.
/** Opt-in second opinion. Bend proof:check and the AnTT receipt cover different claims. */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";

import { KERNELS, digest } from "../bend-kernel";
import { B2R_VERSION, checkReceipt, type ExpectedInputs } from "./b2r-receipt";

const ROOT = dirname(import.meta.dir);
export { B2R_VERSION };

interface Support {
  crate: string;
  laws: string;
  target: string;
  furtherTargets?: readonly string[];
  clients?: string;
}

/** No gaps are permitted. Client proofs are checked at the original law signatures. */
export const SUPPORT: Record<string, Support> = {
  "kernel/press_kernel.bend": { crate: "press_kernel", laws: "LAWS.bend", target: "material_unknown_kind_held" },
  "kernel/desk-check/kernel.bend": {
    crate: "desk_check",
    laws: "kernel/desk-check/LAWS.bend",
    clients: "kernel/desk-check/clients",
    target: "on_a_quiet_day_a_program_may_lead",
    furtherTargets: [
      "january_after_december_is_next_year", "other_months_do_not_roll_forward",
      "keep_the_short_label_when_it_is_exact", "next_february_needs_its_year",
    ],
  },
};

export interface ReadBack {
  status: "core" | "reader" | "refused" | "error";
  detail: string;
}

export interface ProveReport {
  exitCode: number;
  spec: { ok: boolean; declarations: number; verdict: string; error?: string };
  laws: { name: string; status: string }[];
  trust: { nativeExtensions: string[]; cacheUsed: boolean; axioms: string[]; holes: number };
  source: { checkedSpec: boolean; checkedLaws: boolean; summary: string };
}

export type Grade = "FULL" | "PARTIAL" | "FAIL";

export function parseReadBack(exitCode: number, stdout: string, stderr: string, lawCount: number): ReadBack {
  if (exitCode !== 0) {
    return stderr.includes("--read-back wrote nothing")
      ? { status: "refused", detail: "Bend did not confirm the translation, so b2r wrote nothing" }
      : { status: "error", detail: stderr.trim().split("\n").pop() || `b2r exited ${exitCode}` };
  }
  const roundtrip = /^ROUNDTRIP (.+)$/mu.exec(stdout);
  const emitted = /^Bend2Rattle EMITTED .*\blaws=(\d+)\s*$/mu.exec(stdout);
  if (!roundtrip || !emitted) return { status: "error", detail: "b2r printed no ROUNDTRIP and EMITTED lines" };
  const n: Record<string, number> = Object.fromEntries(
    roundtrip[1].split(/\s+/u).map((pair) => {
      const [key, value] = pair.split("=");
      return [key, Number(value)];
    }),
  );
  // b2r 0.1.0 could translate a law without comparing it; every count has to agree with the source.
  const whole =
    n["confirmed"] === n["equations"] &&
    n["outside"] === 0 &&
    n["unread"] === 0 &&
    n["core"] + n["reader"] === n["functions"] &&
    n["core_laws"] + n["reader_laws"] === n["laws"] &&
    n["laws"] === lawCount &&
    Number(emitted[1]) === lawCount;
  if (!whole) {
    return { status: "error", detail: `read-back is incomplete for ${lawCount} source laws: ${roundtrip[1]}` };
  }
  return {
    status: n["reader"] === 0 && n["reader_laws"] === 0 ? "core" : "reader",
    detail: `${n["functions"]} functions, ${n["confirmed"]}/${n["equations"]} equations and ${n["laws"]} laws confirmed by Bend`,
  };
}

/** Everything in which a `b2r prove` run differs from the declaration; `exitCode` is the prover process's own. */
export function judgeProve(
  report: ProveReport,
  exitCode: number,
  lawCount: number,
  declaredNotFound: readonly string[],
): string[] {
  const problems: string[] = [];
  const expectedExit = declaredNotFound.length === 0 ? 0 : 1;
  if (exitCode !== expectedExit || report.exitCode !== exitCode) {
    problems.push(`b2r prove exited ${exitCode} and reported ${report.exitCode}, where ${expectedExit} is expected`);
  }
  if (!report.spec.ok || report.spec.verdict !== "accepted") {
    problems.push(`AnTT did not accept the specification: ${report.spec.error ?? report.spec.verdict}`);
  }
  if (!report.source.checkedSpec) problems.push("specs/Lib.antt was not compared with the kernel source");
  if (report.trust.cacheUsed) problems.push("AnTT answered from its cache");
  if (report.trust.axioms.length > 0) problems.push(`AnTT rests on axioms: ${report.trust.axioms.join(", ")}`);
  if (report.trust.holes !== 0) problems.push(`AnTT left ${report.trust.holes} hole(s)`);
  if (report.trust.nativeExtensions.join(",") !== "nat") {
    problems.push(`native extensions are [${report.trust.nativeExtensions.join(", ")}], not nat alone`);
  }
  if (report.laws.length !== lawCount) problems.push(`AnTT saw ${report.laws.length} laws; the source has ${lawCount}`);

  const refuted = report.laws.filter((law) => law.status === "refuted");
  if (refuted.length > 0) problems.push(`AnTT refuted: ${refuted.map((law) => law.name).join(", ")}`);
  const open = report.laws.filter((law) => law.status !== "proved" && law.status !== "refuted");
  const undeclared = open.filter((law) => law.status !== "not found" || !declaredNotFound.includes(law.name));
  if (undeclared.length > 0) {
    problems.push(`not proved and not a known limit: ${undeclared.map((law) => `${law.name} (${law.status})`).join(", ")}`);
  }
  const stale = declaredNotFound.filter((name) => !open.some((law) => law.name === name));
  if (stale.length > 0) problems.push(`declared as not found, yet no longer open: ${stale.join(", ")}`);
  if (report.source.checkedLaws !== (declaredNotFound.length === 0)) {
    problems.push(`law statements ${report.source.checkedLaws ? "were" : "were not"} all compared with the laws file, against the declaration`);
  }
  return problems;
}

/** FULL is read from what was observed, never from the declaration: a met limitation is PARTIAL. */
export function gradeKernel(
  problems: readonly string[],
  readBack: ReadBack,
  proveExitCode: number | undefined,
  report: ProveReport | undefined,
): Grade {
  if (problems.length > 0) return "FAIL";
  const full =
    readBack.status === "core" &&
    proveExitCode === 0 &&
    report !== undefined &&
    report.laws.every((law) => law.status === "proved");
  return full ? "FULL" : "PARTIAL";
}

export function overallVerdict(grades: readonly Grade[]): { verdict: "FULL" | "INCOMPLETE" | "FAIL"; exitCode: 0 | 1 | 3 } {
  if (grades.length !== Object.keys(SUPPORT).length || grades.includes("FAIL")) return { verdict: "FAIL", exitCode: 1 };
  if (grades.includes("PARTIAL")) return { verdict: "INCOMPLETE", exitCode: 3 };
  return { verdict: "FULL", exitCode: 0 };
}

interface KernelResult {
  kernel: string;
  grade: Grade;
  problems: string[];
  readBack: ReadBack;
  antt: string;
  receipt?: unknown;
}

async function run(b2r: string, args: string[], cwd: string): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  const child = Bun.spawn([b2r, ...args], { cwd, env: process.env, stdin: "ignore", stdout: "pipe", stderr: "pipe", timeout: 900_000 });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  return { exitCode, stdout, stderr };
}

function findB2r(explicit: string | undefined): string {
  const named = explicit ?? process.env["KAMI_PRESS_B2R"];
  const candidates = named
    ? [named]
    : (process.env["PATH"] ?? "").split(delimiter).filter(Boolean).map((dir) => join(dir, "b2r"));
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error(named ? `b2r not found at ${named}` : "b2r is not on PATH: pass --b2r <path> or set KAMI_PRESS_B2R");
  return resolve(found);
}

async function checkKernel(b2r: string, scratch: string, source: (typeof KERNELS)[number]): Promise<KernelResult> {
  const support = SUPPORT[source.kernel];
  if (!support) throw new Error(`No declared b2r support for ${source.kernel}`);
  const src = join(scratch, support.crate);
  const mutants = join(dirname(source.kernel), "mutants");
  const inputs = [...source.inputs, join(mutants, "mutations.json")];
  if (support.clients) inputs.push(join(support.clients, "clients.json"), join(support.clients, "desk.antt"));
  const hashes = new Map<string, string>();
  const generated = readFileSync(join(ROOT, source.generated), "utf8");
  for (const file of inputs) {
    const bytes = readFileSync(join(ROOT, file));
    hashes.set(file, digest(bytes));
    if (source.inputs.includes(file) && !generated.includes(` * ${file}: ${digest(bytes)}\n`)) {
      throw new Error(`${file} is not the source pinned in ${source.generated}`);
    }
    mkdirSync(dirname(join(src, file)), { recursive: true });
    writeFileSync(join(src, file), bytes);
  }
  const text = readFileSync(join(src, support.laws), "utf8");
  const expected: ExpectedInputs = {
    ...support, kernel: source.kernel, hashes, mutants,
    clientPlan: support.clients ? JSON.parse(readFileSync(join(src, support.clients, "clients.json"), "utf8")) : undefined,
    names: [...text.matchAll(/^law\s+(\w+):/gmu)].map(m => m[1]),
    bendLock: digest(readFileSync(join(ROOT, "bend-compiler.lock.json"))),
  };
  const args = ["verify", source.kernel, "--laws", support.laws, "--proof", "antt", "--require-core",
    "--crate-name", support.crate, "--mutations", mutants];
  if (support.clients) args.push("--clients", support.clients);
  const result = await run(b2r, args, src);
  for (const [file, hash] of hashes) {
    if (digest(readFileSync(join(ROOT, file))) !== hash) throw new Error(`Input changed during verification: ${file}`);
  }
  return { kernel: source.kernel, ...checkReceipt(result, expected) };
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const at = args.indexOf("--b2r");
  const explicit = at >= 0 ? args[at + 1] : undefined;
  const unknown = args.filter((arg, index) => arg !== "--json" && index !== at && (at < 0 || index !== at + 1));
  if (unknown.length > 0 || (at >= 0 && (!explicit || explicit.startsWith("--")))) {
    console.error("usage: bun scripts/b2r-check.ts [--b2r <path>] [--json]");
    return 2;
  }

  let b2r: string;
  try {
    b2r = findB2r(explicit);
    const version = await run(b2r, ["--version"], ROOT);
    if (version.exitCode !== 0 || version.stdout.trim() !== B2R_VERSION) throw new Error(`Expected b2r ${B2R_VERSION}, got ${version.stdout.trim() || version.stderr}`);
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }

  const scratch = mkdtempSync(join(tmpdir(), "kami-press-b2r-"));
  const results: KernelResult[] = [];
  try {
    const files = ["bend-compiler.lock.json", ...KERNELS.flatMap(s => [s.generated, ...s.inputs])];
    const baseline = files.map(file => digest(readFileSync(join(ROOT, file))));
    const bend = await run(process.execPath, ["bend-kernel.ts", "--check"], ROOT);
    if (bend.exitCode !== 0) throw new Error(`Bend proof:check failed: ${bend.stderr}`);
    for (const source of KERNELS) results.push(await checkKernel(b2r, scratch, source));
    for (const [i, file] of files.entries()) {
      if (digest(readFileSync(join(ROOT, file))) !== baseline[i]) throw new Error(`Input changed across checks: ${file}`);
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }

  const { verdict, exitCode } = overallVerdict(results.map((result) => result.grade));
  if (json) {
    console.log(JSON.stringify({ b2r: B2R_VERSION, verdict, exitCode, kernels: results }, null, 2));
    return exitCode;
  }
  for (const result of results) {
    console.log(`${result.grade.padEnd(7)}  ${result.kernel}`);
    console.log(`         read-back: ${result.readBack.status} — ${result.readBack.detail}`);
    console.log(`         AnTT: ${result.antt}`);
    for (const problem of result.problems) console.log(`         PROBLEM: ${problem}`);
  }
  const full = results.filter((result) => result.grade === "FULL").length;
  const meaning = {
    FULL: "Bend proofs and generated JS checked; core read-back, AnTT laws and negative controls passed",
    INCOMPLETE: "incomplete proof",
    FAIL: "a result differs from what is known; see PROBLEM above",
  }[verdict];
  console.log(`\nb2r-check=${verdict} (exit ${exitCode}; b2r ${B2R_VERSION}; ${full}/${results.length} kernels FULL): ${meaning}`);
  return exitCode;
}

if (import.meta.main) {
  process.exit(
    await main().catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      return 1;
    }),
  );
}
