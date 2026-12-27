import { createHash } from "node:crypto";
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { identityMatches } from "../kernel/press_kernel";
import type { EvidenceBundle, IntegritySeal, IssueStructure, StageReceipt } from "./types";

export class ReleaseError extends Error {}

export function requireRelease(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new ReleaseError(`Refusing release: ${reason}`);
}

export function sha256Hex(content: string | Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Inventory the whole protected state, not just fresh or printable desk items. */
export function captureIntegritySeal(homeDir: string): IntegritySeal {
  const root = resolve(homeDir);
  const files: Record<string, string> = {};
  function visit(rel: string): void {
    const path = join(root, rel);
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      files[`${rel}/`] = sha256Hex("");
      for (const name of readdirSync(path).sort()) visit(`${rel}/${name}`);
      return;
    }
    requireRelease(stat.isFile(), "protected input is not a regular file");
    const bytes = readFileSync(path);
    if (rel === "CHARTER.md") requireRelease(bytes.toString("utf8").trim(), "empty charter");
    files[rel] = sha256Hex(bytes);
  }
  const names = new Set(readdirSync(root));
  for (const name of ["CHARTER.md", "press.json"]) {
    requireRelease(names.has(name) && lstatSync(join(root, name)).isFile(), `missing protected file ${name}`);
    visit(name);
  }
  for (const name of ["TRACE.md", "ledgers", "sent", "archive", "inbox"]) {
    if (names.has(name)) visit(name);
  }
  return { captured_at: new Date().toISOString(), files };
}

export function assertIntegritySealIntact(homeDir: string, before: IntegritySeal): void {
  const after = captureIntegritySeal(homeDir);
  const diffs: string[] = [];
  for (const [rel, digest] of Object.entries(before.files)) {
    if (!(rel in after.files)) diffs.push(`removed protected file ${rel}`);
    else if (after.files[rel] !== digest) diffs.push(`modified protected file ${rel}`);
  }
  for (const rel of Object.keys(after.files)) {
    if (!(rel in before.files)) diffs.push(`added protected file ${rel}`);
  }
  requireRelease(diffs.length === 0, `Protected workspace integrity seal broken: ${diffs.join("; ")}`);
}

export function runDirectory(root: string, id: string): string {
  requireRelease(typeof id === "string" && id.trim() && !/[/\\\0]/u.test(id) && id !== "." && id !== "..", "invalid run ID");
  const dir = join(root, "runs", id);
  for (const path of [join(root, "runs"), dir]) {
    if (existsSync(path)) requireRelease(lstatSync(path).isDirectory(), "invalid run directory");
  }
  return dir;
}

export function stagePaths(root: string, issue: number, target: string) {
  requireRelease(Number.isSafeInteger(issue) && issue > 0, "invalid issue number");
  requireRelease(typeof target === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(target)
    && Number.isFinite(Date.parse(target)) && new Date(target).toISOString().slice(0, 10) === target, "invalid target date");
  const dir = join(root, ".scheduled");
  if (existsSync(dir)) requireRelease(lstatSync(dir).isDirectory(), "invalid staging directory");
  const base = join(dir, `issue-${String(issue).padStart(3, "0")}-${target}`);
  return {
    issue, target,
    html: `${base}.html`, receipt: `${base}.stage.json`, proof: `${base}.release.sha256`, approval: `${base}.approved.json`,
  };
}

type StagePaths = ReturnType<typeof stagePaths>;

function regularBytes(path: string, frozen = false): Buffer {
  const stat = lstatSync(path);
  requireRelease(stat.isFile(), "expected a regular file");
  if (frozen) {
    requireRelease(stat.nlink === 1 && (stat.mode & 0o7777) === 0o400, "expected a single read-only 0400 snapshot");
  }
  return readFileSync(path);
}

export interface ReleaseSource {
  readonly run_id: string | null;
  readonly evidence: string;
}

export interface ReleaseBinding extends ReleaseSource {
  readonly version: 1;
  readonly protected_sha256: string;
  readonly evidence_sha256: string;
  readonly run_sha256: string | null;
}

export interface BoundReceipt extends StageReceipt {
  readonly release: ReleaseBinding;
}

/** Resolve exactly the evidence selected at stage, including the stand-alone --evidence route. */
export function releaseInputs(root: string, source: ReleaseSource) {
  const seal = captureIntegritySeal(root);
  const path = resolve(root, source.evidence);
  const bytes = regularBytes(path);
  const digest = sha256Hex(bytes);
  let structure: IssueStructure | undefined;
  let runDigest: string | null = null;
  if (source.run_id !== null) {
    const run = runDirectory(root, source.run_id);
    const sealPath = join(run, "seal.json");
    requireRelease(existsSync(sealPath), "Missing integrity seal; run desk first");
    const sealBytes = regularBytes(sealPath);
    const deskSeal: IntegritySeal & { evidence_sha256: string; structure_sha256: string } = JSON.parse(sealBytes.toString("utf8"));
    requireRelease(JSON.stringify(deskSeal.files) === JSON.stringify(seal.files), "Protected workspace integrity seal broken");
    const desk = join(run, "desk");
    const copy = join(desk, "evidence", "index.json");
    requireRelease(realpathSync(dirname(copy)) === join(realpathSync(root), relative(root, dirname(copy))), "invalid desk path");
    requireRelease(deskSeal.evidence_sha256 === digest && sha256Hex(regularBytes(copy)) === digest, "desk evidence changed");
    const structureBytes = regularBytes(join(desk, "structure.json"));
    requireRelease(deskSeal.structure_sha256 === sha256Hex(structureBytes), "desk structure changed");
    structure = JSON.parse(structureBytes.toString("utf8"));
    requireRelease(structure, "invalid desk structure");
    runDigest = sha256Hex(sealBytes);
  }
  const binding: ReleaseBinding = {
    version: 1,
    run_id: source.run_id,
    evidence: relative(root, path),
    protected_sha256: sha256Hex(JSON.stringify(seal.files)),
    evidence_sha256: digest,
    run_sha256: runDigest,
  };
  const evidence: EvidenceBundle = JSON.parse(bytes.toString("utf8"));
  return { binding, evidence, structure };
}

export function assertCurrentBinding(expected: ReleaseBinding, current: ReleaseBinding): void {
  requireRelease(expected.protected_sha256 === current.protected_sha256, "protected inputs or consent changed");
  requireRelease(expected.evidence_sha256 === current.evidence_sha256, "frozen evidence changed");
  requireRelease(JSON.stringify(expected) === JSON.stringify(current), "stale release proof");
}

export function confirmationPaths(root: string, stagedPath: string, confirm: string) {
  const path = resolve(stagedPath);
  const match = /\/issue-(\d+)-(\d{4}-\d{2}-\d{2})\.html$/u.exec(path);
  requireRelease(match, "invalid staged filename");
  const paths = stagePaths(root, Number(match[1]), match[2]);
  requireRelease(path === paths.html, "not the canonical staged snapshot");
  const expected = `SEND-ISSUE-${paths.issue}`;
  requireRelease(confirm === expected, `--confirm must equal "${expected}"`);
  return paths;
}

/** A receipt alone cannot select a new source, drop its run, or re-pin a replacement page. */
export function readStaged(paths: StagePaths) {
  requireRelease(lstatSync(dirname(paths.html)).isDirectory(), "invalid staging directory");
  requireRelease(existsSync(paths.proof), "missing or invalidated stage proof; stage again");
  const raw = regularBytes(paths.receipt);
  const receiptDigest = sha256Hex(raw);
  requireRelease(regularBytes(paths.proof, true).toString("utf8") === `${receiptDigest}\n`, "stale or modified stage proof");
  const receipt: BoundReceipt = JSON.parse(raw.toString("utf8"));
  requireRelease(receipt?.schema_version === 1 && receipt.issue === paths.issue && receipt.target_date === paths.target
    && receipt.canonical_file === paths.html && receipt.release?.version === 1
    && typeof receipt.release.evidence === "string" && receipt.release.evidence.length > 0
    && typeof receipt.staged_at === "string" && Date.parse(receipt.staged_at) <= Date.now()
    && typeof receipt.artifact_identity === "string" && receipt.artifact_identity.length > 0, "invalid stage receipt");
  const bytes = regularBytes(paths.html, true);
  requireRelease(bytes.length === receipt.bytes && typeof receipt.sha256 === "string"
    && identityMatches(receipt.sha256, sha256Hex(bytes)), "staged SHA-256 or size mismatch");
  return { receipt, receiptDigest, bytes };
}
