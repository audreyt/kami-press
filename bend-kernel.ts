#!/usr/bin/env bun
// not Bend: build shell around the pinned compiler's JavaScript loader.
/** Build-time only: prove each kernel, then emit or verify its executable JS.
 * --setup fetches checksum-pinned compiler sources once. All other modes are
 * offline and use those exact sources, never the self-updating `bend` launcher.
 */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

interface CompilerLock {
  version: string;
  revision: string;
  url: string;
  archive_sha256: string;
  archive_root: string;
  files: Record<string, string>;
}
interface Definition {
  $: string;
  u?: boolean;
  b?: boolean;
  i?: unknown;
}
interface Book {
  tlds: Record<string, Definition>;
  /** Holes, and laws without a proof. */
  hols: number;
}
interface Checker {
  book_nil(): Book;
  book_load(book: Book, file: string, namespace: string, seen: Map<string, string | null>): Promise<void>;
  book_valid(book: Book): void;
  err_show(error: unknown): string;
}
interface Loader {
  load(url: string, context: unknown, next: () => never): Promise<{ source: string }>;
}

const ROOT = import.meta.dir;
export interface KernelSource {
  kernel: string;
  generated: string;
  proof: string;
  inputs: string[];
}
export const KERNELS: KernelSource[] = [
  {
    kernel: "kernel/press_kernel.bend",
    generated: "kernel/press_kernel.generated.mjs",
    proof: "PROOF.bend",
    inputs: ["LAWS.bend", "PROOF.bend", "kernel/press_kernel.bend"],
  },
  {
    kernel: "kernel/desk-check/kernel.bend",
    generated: "kernel/desk-check/kernel.generated.mjs",
    proof: "kernel/desk-check/PROOF.bend",
    inputs: ["LAWS.bend", "PROOF.bend", "kernel.bend", "papers.bend"].map((file) => `kernel/desk-check/${file}`),
  },
];
// The original two-receipt API stays a pair. proof:edition also runs an execution harness.
const EDITION: KernelSource = {
  kernel: "kernel/edition/kernel.bend",
  generated: "kernel/edition/kernel.generated.mjs",
  proof: "kernel/edition/PROOF.bend",
  inputs: ["LAWS.bend", "PROOF.bend", "kernel.bend"].map(file => `kernel/edition/${file}`),
};
const LOCK_BYTES = readFileSync(join(ROOT, "bend-compiler.lock.json"));
const LOCK: CompilerLock = JSON.parse(LOCK_BYTES.toString());
export const digest = (bytes: string | Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const CACHE = resolve(process.env.XDG_CACHE_HOME || join(homedir(), ".cache"), "kami-press-bend", digest(LOCK_BYTES));

function validate_lock(): void {
  if (!/^\d+\.\d+\.\d+$/.test(LOCK.version) || !/^[a-f0-9]{40}$/.test(LOCK.revision)
    || !/^[a-f0-9]{64}$/.test(LOCK.archive_sha256)
    || LOCK.archive_root !== `bend-${LOCK.revision}`
    || LOCK.url !== `https://codeload.github.com/bendlang/bend/tar.gz/${LOCK.revision}`) {
    throw new Error("Invalid Bend compiler pin");
  }
  for (const [file, hash] of Object.entries(LOCK.files)) {
    if (isAbsolute(file) || file.split("/").some((part) => !part || part === "." || part === "..")
      || !/^[a-zA-Z0-9_./-]+$/.test(file) || !/^[a-f0-9]{64}$/.test(hash)) {
      throw new Error(`Invalid compiler input: ${file}`);
    }
  }
  for (const file of ["LICENSE", "bend2/main.ts", "bend2/bend.ts", "bend2/comp.ts", "bend2/base.bend"]) {
    if (!Object.hasOwn(LOCK.files, file)) throw new Error(`Compiler pin omits ${file}`);
  }
}

function verify_compiler(root: string): void {
  for (const [file, hash] of Object.entries(LOCK.files)) {
    const source = join(root, file);
    if (!existsSync(source)) throw new Error(`Pinned Bend compiler missing: ${file}; run bun bend-kernel.ts --setup`);
    const stat = lstatSync(source);
    if (!stat.isFile() || stat.isSymbolicLink() || digest(readFileSync(source)) !== hash) {
      throw new Error(`Pinned Bend compiler checksum mismatch: ${file}`);
    }
  }
}

async function setup(): Promise<void> {
  if (existsSync(CACHE)) {
    verify_compiler(CACHE);
    console.log(`Bend ${LOCK.version} compiler verified: ${CACHE}`);
    return;
  }
  mkdirSync(dirname(CACHE), { recursive: true });
  const scratch = mkdtempSync(join(dirname(CACHE), ".setup-"));
  try {
    const response = await fetch(LOCK.url, { signal: AbortSignal.timeout(120_000) });
    if (!response.ok) throw new Error(`Compiler download HTTP ${response.status}`);
    const archive = new Uint8Array(await response.arrayBuffer());
    if (digest(archive) !== LOCK.archive_sha256) throw new Error("Bend compiler archive checksum mismatch");
    const archive_path = join(scratch, "source.tar.gz");
    writeFileSync(archive_path, archive, { mode: 0o600 });
    const extraction = Bun.spawn(["tar", "-xzf", archive_path, "-C", scratch,
      ...Object.keys(LOCK.files).map((file) => `${LOCK.archive_root}/${file}`)],
    { stdin: "ignore", stdout: "inherit", stderr: "inherit" });
    if (await extraction.exited !== 0) throw new Error("Pinned Bend source extraction failed");
    const extracted = join(scratch, LOCK.archive_root);
    verify_compiler(extracted);
    // Another builder may finish setup first. Never replace a live compiler tree.
    if (existsSync(CACHE)) verify_compiler(CACHE);
    else renameSync(extracted, CACHE);
    console.log(`Bend ${LOCK.version} compiler installed: ${CACHE}`);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function generate(source: KernelSource, write: boolean): Promise<void> {
  const inputs = Object.fromEntries(source.inputs.map((file) => [file, readFileSync(join(ROOT, file))]));
  const scratch = mkdtempSync(join(tmpdir(), "kami-press-bend-kernel-"));
  try {
    // Proof and code generation read one frozen set of bytes. Relative imports
    // cannot accidentally read another worktree's kernel or a later edit.
    for (const [file, bytes] of Object.entries(inputs)) {
      // Reject hub/foreign imports before the compiler could resolve them.
      for (const line of bytes.toString().split("\n")) {
        if (!/^\s*import\b/.test(line)) continue;
        if (/^import Base\s*(?:#.*)?$/.test(line)) continue;
        const local = /^import (\.\/\S+\.bend) as [A-Za-z_]\w*\s*(?:#.*)?$/.exec(line)?.[1];
        if (!local || !source.inputs.some((input) => resolve(scratch, input) === resolve(scratch, dirname(file), local))) {
          throw new Error(`Nonlocal or foreign Bend import in ${file}: ${line}`);
        }
      }
      mkdirSync(dirname(join(scratch, file)), { recursive: true });
      writeFileSync(join(scratch, file), bytes);
    }
    const checker = await import(pathToFileURL(join(CACHE, "bend2/bend.ts")).href) as Checker;
    const book = checker.book_nil();
    const seen = new Map<string, string | null>();
    try {
      await checker.book_load(book, join(scratch, source.proof), "", seen);
      checker.book_valid(book);
    } catch (error) {
      throw new Error(`Bend proof rejected:\n${checker.err_show(error)}`, { cause: error });
    }
    if (book.hols !== 0) throw new Error(`Bend proof incomplete: ${book.hols} holes or laws without a proof`);
    for (const [name, definition] of Object.entries(book.tlds)) {
      if (definition.$ === "Def" && !definition.b && (definition.u || definition.i !== undefined)) {
        throw new Error(`Bend proof includes unsafe/foreign definition: ${name}`);
      }
    }
    // No network imports or alternate local proof/kernel implementations.
    const allowed: Record<string, true> = Object.fromEntries(
      [...source.inputs.map((file) => join(scratch, file)), join(CACHE, "bend2/base.bend")]
        .map((file) => [realpathSync(file), true]),
    );
    if (seen.size !== Object.keys(allowed).length || [...seen.keys()].some((file) => !Object.hasOwn(allowed, file))) {
      throw new Error(`Bend proof import graph differs from the pinned kernel/LAWS/PROOF/Base graph: ${JSON.stringify([...seen.keys()])}`);
    }
    const compiler = await import(pathToFileURL(join(CACHE, "bend2/main.ts")).href) as Loader;
    const module = await compiler.load(pathToFileURL(join(scratch, source.kernel)).href, {}, () => {
      throw new Error("Bend compiler unexpectedly delegated the kernel import");
    });
    if (typeof module.source !== "string") throw new Error("Bend compiler emitted no module source");
    const hashes = Object.entries(inputs).map(([file, bytes]) => ` * ${file}: ${digest(bytes)}`).join("\n");
    const license = readFileSync(join(CACHE, "LICENSE"), "utf8");
    const generated = `/** GENERATED by bend-kernel.ts; do not edit.\n * Bend ${LOCK.version} (${LOCK.revision})\n * Compiler lock: ${digest(LOCK_BYTES)}\n${hashes}\n * Decision source: ${basename(source.kernel)}; JavaScript runtime emitted by Bend.\n */\n/* Bend compiler runtime license (Apache-2.0):\n${license.replaceAll("*/", "* /")}\n */\n${module.source}`;
    for (const [file, bytes] of Object.entries(inputs)) {
      if (!readFileSync(join(ROOT, file)).equals(bytes)) throw new Error(`Bend input changed during generation: ${file}`);
    }
    if (!readFileSync(join(ROOT, "bend-compiler.lock.json")).equals(LOCK_BYTES)) throw new Error("Compiler pin changed during generation");
    const target = join(ROOT, source.generated);
    if (write) {
      // Same-directory rename makes promotion atomic even across volumes.
      const temporary = `${target}.${process.pid}.tmp`;
      try {
        writeFileSync(temporary, generated, { mode: 0o644 });
        renameSync(temporary, target);
      } finally {
        rmSync(temporary, { force: true });
      }
    } else if (!existsSync(target) || readFileSync(target, "utf8") !== generated) {
      throw new Error(`${source.generated} is missing or stale; run bun bend-kernel.ts --write`);
    }
    console.log(`Bend ${LOCK.version}: ${source.kernel} proof checked (zero holes, zero unsafe definitions); generated runtime ${write ? "written" : "byte-identical"}`);
  } finally {
    // scratch is allocated here, never caller-supplied or the source root.
    if (!scratch.startsWith(resolve(tmpdir()) + sep)) throw new Error("Unsafe Bend scratch cleanup path");
    rmSync(scratch, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  validate_lock();
  const args = process.argv.slice(2);
  const mode = args[0];
  if (args.length !== 1 || !mode || !["--setup", "--write", "--check"].includes(mode)) {
    throw new Error("usage: bun bend-kernel.ts --setup | --write | --check");
  }
  if (mode === "--setup") await setup();
  else {
    verify_compiler(CACHE);
    for (const source of [...KERNELS, EDITION]) await generate(source, mode === "--write");
  }
}

if (import.meta.main) {
  await main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
