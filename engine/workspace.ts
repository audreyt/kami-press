import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { identityMatches } from "../kernel/press_kernel";
import { deskCheck, deskLimits, deskRound, type DeskJudgement, type DeskRound, type DeskTry } from "./desk_check";
import { verifyIssue } from "./gates";
import { previousIssueArticles } from "./html_utils";
import {
  assertCurrentBinding, assertIntegritySealIntact, captureIntegritySeal, confirmationPaths, readStaged, releaseInputs,
  requireRelease, runDirectory, sha256Hex, stagePaths, type BoundReceipt, type ReleaseSource,
} from "./release_guard";
import { buildStructure, composeIssueHtml, copyTemplate } from "./structure";
import type {
  CircleMember,
  DeliveryProof,
  DeliveryRecord,
  EvidenceAlert,
  EvidenceBundle,
  EvidenceItem,
  EvidenceKind,
  GateReport,
  IssueStructure,
  PressConfig,
  IntegritySeal,
} from "./types";

export { assertIntegritySealIntact, captureIntegritySeal, sha256Hex };

const PACKAGE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

function writeAtomic(filePath: string, content: string | Uint8Array, mode = 0o644): void {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  writeFileSync(tmp, content, { mode, flag: "wx" });
  renameSync(tmp, filePath);
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

export function loadPressConfig(homeDir: string): PressConfig {
  const cfgPath = join(homeDir, "press.json");
  if (!existsSync(cfgPath)) {
    throw new Error(`Missing press.json in workspace: ${homeDir}`);
  }
  return readJsonFile<PressConfig>(cfgPath);
}

/** Initialize an isolated $KAMI_PRESS_HOME instance workspace. */
export function initWorkspace(
  homeDir: string,
  options?: { name?: string; motto?: string; language?: string; cadence?: "daily" | "weekly" | "custom" },
): { created: string[] } {
  const root = resolve(homeDir);
  for (const sub of ["inbox", "ledgers", "templates", "runs", ".scheduled", "sent", "archive"]) {
    mkdirSync(join(root, sub), { recursive: true });
  }

  const created: string[] = [];
  const templateDir = join(PACKAGE_ROOT, "templates");

  const configPath = join(root, "press.json");
  if (!existsSync(configPath)) {
    const cfg = readJsonFile<PressConfig>(join(templateDir, "press.json"));
    if (options?.name) cfg.publication.name = options.name;
    if (options?.motto) cfg.publication.motto = options.motto;
    if (options?.language) cfg.publication.language = options.language;
    if (options?.cadence) cfg.publication.cadence = options.cadence;
    writeAtomic(configPath, `${JSON.stringify(cfg, null, 2)}\n`);
    created.push("press.json");
  }

  const charterPath = join(root, "CHARTER.md");
  if (!existsSync(charterPath)) {
    copyFileSync(join(templateDir, "charter.md"), charterPath);
    created.push("CHARTER.md");
  }

  const baseHtmlPath = join(root, "templates", "base.html");
  if (!existsSync(baseHtmlPath)) {
    const starter = readFileSync(join(templateDir, "issue-starter.html"), "utf8");
    const cfg = loadPressConfig(root);
    const customized = starter
      .replaceAll("Community Gazette", cfg.publication.name)
      .replaceAll("Write only what was heard; verify before advancing.", cfg.publication.motto)
      .replace(/<html lang="[^"]+"/u, `<html lang="${cfg.publication.language}"`);
    writeAtomic(baseHtmlPath, customized);
    created.push("templates/base.html");
  }

  const ledgerDefaults: Record<string, string> = {
    "ledgers/commitments.json": "[]\n",
    "ledgers/stories.json": "[]\n",
    "ledgers/spent-submissions.json": "[]\n",
    "ledgers/overrides.md": "# Override Ledger\n\nRecord date, role, what was overridden, why, and what changed.\n",
  };
  for (const [rel, initial] of Object.entries(ledgerDefaults)) {
    const dst = join(root, rel);
    if (!existsSync(dst)) {
      writeAtomic(dst, initial);
      created.push(rel);
    }
  }

  return { created };
}

/** References are supplied by the keeper or transport adapter, not authenticated here. */
function completeDelivery(proof: DeliveryProof): boolean {
  return [proof?.send_receipt, proof?.platform_record, proof?.endpoint_confirm]
    .every(value => typeof value === "string" && value.trim().length > 0);
}

/** Return the highest-numbered PROVEN delivery record. Unproven dispatches never advance the issue counter. */
export function lastProvenDelivery(homeDir: string): DeliveryRecord | null {
  const sentDir = join(homeDir, "sent");
  if (!existsSync(sentDir)) return null;
  let latest: DeliveryRecord | null = null;
  for (const name of readdirSync(sentDir).sort()) {
    if (!name.endsWith(".delivery.json")) continue;
    const rec = readJsonFile<DeliveryRecord>(join(sentDir, name));
    if (rec.status !== "proven") continue;
    requireRelease(completeDelivery(rec.proof) && Number.isSafeInteger(rec.sent_at_ms) &&
      rec.sent_at_ms >= 0 && Date.parse(rec.sent_at) === rec.sent_at_ms,
      `Reconcile incomplete historical delivery ${name} before numbering; do not resend`);
    if (latest === null || rec.issue > latest.issue) latest = rec;
  }
  return latest;
}

function parseFrontmatterNote(raw: string, filename: string): { meta: Record<string, string>; body: string } {
  const normalized = raw.replace(/\r\n?/gu, "\n");
  if (!normalized.startsWith("---\n")) {
    throw new Error(`Inbox file ${filename} is missing YAML frontmatter block`);
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx < 0) {
    throw new Error(`Inbox file ${filename} has unterminated YAML frontmatter`);
  }
  const header = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).trim();
  const meta: Record<string, string> = {};
  for (const line of header.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colon = trimmed.indexOf(":");
    if (colon <= 0) continue;
    const key = trimmed.slice(0, colon).trim();
    const val = trimmed.slice(colon + 1).trim().replace(/^["']|["']$/gu, "");
    meta[key] = val;
  }
  return { meta, body };
}

function parseCsvList(raw: string | undefined): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed === "[]" || trimmed === "") return [];
  const stripped = trimmed.replace(/^\[|\]$/gu, "");
  return stripped
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/gu, ""))
    .filter(Boolean);
}

function consentLedger(root: string, config: PressConfig) {
  const membersById = new Map(config.circle.members.map((m) => [m.id, m]));
  requireRelease(membersById.size === config.circle.members.length, "ambiguous member consent");
  const spentPath = join(root, "ledgers", "spent-submissions.json");
  const spent = existsSync(spentPath) ? readJsonFile<string[]>(spentPath) : [];
  requireRelease(Array.isArray(spent) && spent.every((id) => typeof id === "string"), "invalid spent ledger");
  return { membersById, spentSubmissions: new Set(spent) };
}

function scopeAuthorized(
  member: CircleMember | undefined,
  item: Pick<EvidenceItem, "author_id" | "consent_scope" | "verbatim_submission">,
  explicit: boolean,
): boolean {
  if (item.author_id === "external") return true;
  if (!member || !Array.isArray(member.allowed_scopes) || !member.allowed_scopes.includes(item.consent_scope)) return false;
  switch (member.consent_tier) {
    case "auto-with-notice":
    case "preview-required":
      return true;
    case "submission-only":
      return item.verbatim_submission;
    case "explicit-each-time":
      return explicit;
    default:
      return false;
  }
}

function readInbox(root: string, ledger: ReturnType<typeof consentLedger>, cutoffMs: number): EvidenceItem[] {
  const { membersById, spentSubmissions } = ledger;
  const inboxDir = join(root, "inbox");
  const files = existsSync(inboxDir)
    ? readdirSync(inboxDir)
        .filter((f) => f.endsWith(".md"))
        .sort()
    : [];

  const items: EvidenceItem[] = [];
  for (const name of files) {
    const { meta, body } = parseFrontmatterNote(readFileSync(join(inboxDir, name), "utf8"), name);
    const source_id = meta["source_id"] || name.replace(/\.md$/u, "");
    const author_id = meta["author_id"] || "";
    const kind = (meta["kind"] || "message") as EvidenceKind;
    const consent_scope = meta["consent_scope"] || "";
    const arrivedRaw = meta["arrived_at"] || "";
    const arrived_at_ms = Date.parse(arrivedRaw);

    if (!Number.isFinite(arrived_at_ms) || arrived_at_ms < 0) {
      throw new Error(`Inbox item ${name}: invalid or missing arrived_at timestamp`);
    }
    if (!consent_scope) {
      throw new Error(`Inbox item ${name}: missing consent_scope`);
    }

    const member = membersById.get(author_id);
    if (!member && author_id !== "external") {
      throw new Error(`Inbox item ${name}: unknown author_id "${author_id}"`);
    }

    const explicitPrintable = meta["printable"] === undefined || meta["printable"] === "true";
    const fresh = arrived_at_ms > cutoffMs;
    const verbatim_submission = meta["verbatim_submission"] === "true" || kind === "submission";
    const preview_required = member?.consent_tier === "preview-required";

    const act = meta["act"];
    if (act !== undefined && act !== "wrote" && act !== "opened" && act !== "merged" && act !== "spoke" && act !== "moved") {
      throw new Error(`Inbox item ${name}: unknown act "${act}" (wrote, opened, merged, spoke or moved)`);
    }
    const links = parseCsvList(meta["links"]);
    const media = parseCsvList(meta["media"]);

    const isSpentSubmission = verbatim_submission && spentSubmissions.has(source_id);
    const printable = explicitPrintable && !isSpentSubmission && scopeAuthorized(
      member, { author_id, consent_scope, verbatim_submission }, meta["explicit_consent"] === "true",
    );

    items.push({
      source_id,
      author_id,
      kind,
      arrived_at_ms,
      consent_scope,
      fresh,
      printable,
      verbatim_submission,
      ...(preview_required ? { preview_required: true } : {}),
      ...(act !== undefined ? { act } : {}),
      text: body,
      ...(meta["title"] ? { title: meta["title"] } : {}),
      ...(meta["occurred_at"] ? { occurred_at: meta["occurred_at"] } : {}),
      ...(links.length > 0 ? { links } : {}),
      ...(media.length > 0 ? { media } : {}),
    });
  }
  return items;
}

/** Freeze fresh/printable decisions; release repeats the same read without writing a new bundle. */
export function collectEvidence(
  homeDir: string,
  options: {
    targetDate: string;
    runId?: string;
    capAlerts?: EvidenceAlert[];
    includeArchiveArticles?: boolean;
  },
): { bundle: EvidenceBundle; outPath: string; issue: number } {
  const root = resolve(homeDir);
  const config = loadPressConfig(root);
  const prev = lastProvenDelivery(root);
  const issue = prev ? prev.issue + 1 : 1;
  const cutoffMs = prev ? prev.sent_at_ms : 0;
  const runId = options.runId ?? `issue-${String(issue).padStart(3, "0")}-${options.targetDate}`;
  const items = readInbox(root, consentLedger(root, config), cutoffMs);

  let previous_articles: string[] | undefined;
  if (prev && options.includeArchiveArticles !== false) {
    const prevFile = join(root, "archive", `issue-${String(prev.issue).padStart(3, "0")}-${prev.target_date}.html`);
    if (existsSync(prevFile)) {
      const prevHtml = readFileSync(prevFile, "utf8");
      const parsed = previousIssueArticles(prevHtml, config.voice.social_only_hosts);
      if (parsed.length > 0) previous_articles = parsed;
    }
  }

  const bundle: EvidenceBundle = {
    schema_version: 1,
    issue,
    target_date: options.targetDate,
    cutoff_ms: cutoffMs,
    frozen_at: new Date().toISOString(),
    items,
    alerts: options.capAlerts ?? [],
    ...(prev ? { previous_issue: prev.issue } : {}),
    ...(previous_articles !== undefined ? { previous_articles } : {}),
  };

  const outPath = join(runDirectory(root, runId), "evidence", "index.json");
  writeAtomic(outPath, `${JSON.stringify(bundle, null, 2)}\n`);
  return { bundle, outPath, issue };
}

export function assertRunSeal(homeDir: string, runId: string): void {
  const root = resolve(homeDir);
  const sealPath = join(runDirectory(root, runId), "seal.json");
  if (!existsSync(sealPath)) {
    throw new Error(`Missing integrity seal for run "${runId}" at ${sealPath}; run desk first`);
  }
  assertIntegritySealIntact(root, readJsonFile<IntegritySeal>(sealPath));
}

export function buildTaskMarkdown(
  config: PressConfig,
  evidence: EvidenceBundle,
  draftRelPath: string,
  structure?: IssueStructure,
): string {
  const freshItems = evidence.items.filter((i) => i.fresh && i.printable);
  const limits = deskLimits(config);
  const lines: string[] = [
    `# Editorial Desk Assignment — ${config.publication.name}`,
    "",
    `- **Issue:** ${evidence.issue}`,
    `- **Target Date:** ${evidence.target_date}`,
    `- **Draft File:** \`${draftRelPath}\``,
    `- **Freshness Cutoff (ms):** ${evidence.cutoff_ms}`,
    `- **Fixed Motto (must match verbatim in header and footer):** ${config.publication.motto}`,
    "",
    "## Rules",
    "",
    "1. Use ONLY fresh, printable sources listed below (`evidence/index.json`).",
    "2. Keep every quotation verbatim; never invent facts or alter quotes.",
    "3. Keep verbatim submissions intact inside `<blockquote class=\"literary-quote\" data-verbatim-submission=\"<source_id>\">`.",
    "4. Keep at most one dropcap, strictly on `#lead`'s first paragraph.",
    "",
    "## Edit, do not log",
    "",
    "Before you write, say in one line each: what today's paper is about, who will care about each thing you keep, what gets room, and what you leave out and why. Give a time only where the story needs it. Let a small message stay a small item.",
    `The desk check reads the finished page. It returns a page where a change to a program leads although the circle has news; where more than ${limits.programs} short items or ${limits.program_chars} characters are about programs; where more than ${limits.chain} items in a row open with a clock time, or one story tells more than ${limits.times}; where a story outgrows its source; or where somebody's work, or a relation between two people, is told otherwise than the records show it.`,
    "",
    `## Fresh Printable Sources (${freshItems.length})`,
    "",
  ];
  for (const item of freshItems) {
    lines.push(
      `- \`${item.source_id}\` (${item.kind}, author \`${item.author_id}\`, scope \`${item.consent_scope}\`)${item.preview_required ? " [PREVIEW REQUIRED before send]" : ""}${item.title ? ` — ${item.title}` : ""}`,
    );
  }
  if (evidence.previous_articles && evidence.previous_articles.length > 0) {
    lines.push(
      "",
      `## Previous Issue Articles (Issue ${evidence.previous_issue ?? evidence.issue - 1} — for identifying reader reactions only)`,
      "",
      ...evidence.previous_articles,
    );
  }
  if (structure) {
    const list = (ids: readonly string[]): string =>
      ids.length > 0 ? ids.map((id) => `\`${id}\``).join(", ") : "— (leave out; do not invent copy)";
    lines.push(
      "",
      "## Endoskeletal Structure (controller-owned)",
      "",
      "Fill `desk/copy.json` (a copy of `desk/copy.template.json`) with plain text only — no HTML, no URLs, no new seats.",
      "Then run `kami-press compose <home> --run <runId>`; the controller binds the copy to these seats, supplies links, dates and verbatim text, and composes the draft.",
      "",
      `- **Lead seat:** ${list(structure.seats.lead)}`,
      `- **Second seat:** ${list(structure.seats.second)}`,
      `- **Brief seats:** ${list(structure.seats.brief)}`,
      `- **Verbatim seats (text comes from evidence; never reword):** ${list(structure.seats.verbatim)}`,
      `- **Calendar seats:** ${list(structure.seats.calendar)}`,
    );
    if (structure.held.length > 0) {
      lines.push(
        `- **Held (never printed):** ${structure.held.length} source(s) withheld by consent, freshness or kind rules`,
      );
    }
  }
  return `${lines.join("\n")}\n`;
}

export function prepareDesk(
  homeDir: string,
  options: { runId: string; evidencePath?: string; templatePath?: string },
): {
  deskDir: string;
  taskPath: string;
  draftPath: string;
  sealPath: string;
  structurePath: string;
  copyTemplatePath: string;
} {
  const root = resolve(homeDir);
  const config = loadPressConfig(root);
  const run = runDirectory(root, options.runId);
  const evPath = options.evidencePath ?? join(run, "evidence", "index.json");
  if (!existsSync(evPath)) {
    throw new Error(`Missing evidence bundle at ${evPath}; run collect first`);
  }
  const evidenceBytes = readFileSync(evPath);
  const evidence: EvidenceBundle = JSON.parse(evidenceBytes.toString("utf8"));
  const tplPath = options.templatePath ?? join(root, "templates", "base.html");
  const deskDir = join(run, "desk");
  mkdirSync(join(deskDir, "evidence"), { recursive: true });

  const deskEvidencePath = join(deskDir, "evidence", "index.json");
  writeAtomic(deskEvidencePath, evidenceBytes);

  const draftName = `issue-${String(evidence.issue).padStart(3, "0")}.html`;
  const draftPath = join(deskDir, draftName);
  if (!existsSync(draftPath)) {
    const baseHtml = existsSync(tplPath)
      ? readFileSync(tplPath, "utf8")
      : readFileSync(join(PACKAGE_ROOT, "templates", "issue-starter.html"), "utf8");
    writeAtomic(draftPath, baseHtml);
  }

  const structure = buildStructure(config, evidence);
  const structurePath = join(deskDir, "structure.json");
  const structureBytes = `${JSON.stringify(structure, null, 2)}\n`;
  writeAtomic(structurePath, structureBytes);
  const copyTemplatePath = join(deskDir, "copy.template.json");
  writeAtomic(copyTemplatePath, `${JSON.stringify(copyTemplate(structure), null, 2)}\n`);

  const taskPath = join(deskDir, "TASK.md");
  writeAtomic(taskPath, buildTaskMarkdown(config, evidence, draftName, structure));

  const sealPath = join(run, "seal.json");
  const seal = {
    ...captureIntegritySeal(root),
    evidence_sha256: sha256Hex(evidenceBytes),
    structure_sha256: sha256Hex(structureBytes),
  };
  writeAtomic(sealPath, `${JSON.stringify(seal, null, 2)}\n`);

  return { deskDir, taskPath, draftPath, sealPath, structurePath, copyTemplatePath };
}

/** Compose the draft from the controller-owned structure and the writer's plain-text copy, then verify it. */
export function composeDesk(
  homeDir: string,
  options: { runId: string; copyPath?: string; structurePath?: string },
): { draftPath: string; structurePath: string; copyPath: string; report: GateReport; desk: DeskResult } {
  const root = resolve(homeDir);
  const config = loadPressConfig(root);
  const evPath = join(root, "runs", options.runId, "evidence", "index.json");
  if (!existsSync(evPath)) {
    throw new Error(`Missing evidence bundle at ${evPath}; run collect first`);
  }
  const evidence = readJsonFile<EvidenceBundle>(evPath);
  const deskDir = join(root, "runs", options.runId, "desk");
  const structurePath = options.structurePath ?? join(deskDir, "structure.json");
  if (!existsSync(structurePath)) {
    throw new Error(`Missing structure at ${structurePath}; run desk first`);
  }
  const structure = readJsonFile<IssueStructure>(structurePath);
  const copyPath = options.copyPath ?? join(deskDir, "copy.json");
  if (!existsSync(copyPath)) {
    throw new Error(`Missing writer copy at ${copyPath}; copy desk/copy.template.json and fill it`);
  }
  const copy: unknown = readJsonFile<unknown>(copyPath);
  const templatePath = join(root, "templates", "base.html");
  const templateHtml = existsSync(templatePath)
    ? readFileSync(templatePath, "utf8")
    : readFileSync(join(PACKAGE_ROOT, "templates", "issue-starter.html"), "utf8");
  const priorHtmls = loadPriorArchiveHtmls(root);
  const issueHtml = composeIssueHtml({ config, evidence, structure, copy, priorHtmls, templateHtml });
  const draftPath = join(deskDir, `issue-${String(evidence.issue).padStart(3, "0")}.html`);
  writeAtomic(draftPath, issueHtml);
  const report = verifyIssue({ issueHtml, config, evidence, priorHtmls, structure });
  const desk = recordDeskTry(deskDir, structure.edition, issueHtml, report.mayShip, deskCheck(issueHtml, config, evidence), config);
  return { draftPath, structurePath, copyPath, report, desk };
}

export interface DeskResult {
  went: DeskRound;
  verdict: DeskJudgement["verdict"];
  /** The findings for the writer, to be handed over in one message with those of the other gates. */
  lines: string[];
  /** The version that goes out if the writer hands in no other; null while none could be sent. */
  goesOut: string | null;
}

/** `desk/tries.json`: the round in progress. versions counts every page handed in, and names its file. */
interface DeskLog {
  edition: string;
  versions: number;
  tries: (DeskTry & { version: number })[];
}

/** Keep each version the writer hands in, and ask the kernel which one goes out. */
function recordDeskTry(
  deskDir: string,
  edition: string,
  issueHtml: string,
  safe: boolean,
  judgement: DeskJudgement,
  config: PressConfig,
): DeskResult {
  const triesPath = join(deskDir, "tries.json");
  const kept = existsSync(triesPath) ? readJsonFile<DeskLog>(triesPath) : null;
  const log: DeskLog = kept?.edition === edition ? kept : { edition, versions: 0, tries: [] };
  const allowed = config.desk_check?.tries;
  const sha256 = sha256Hex(Buffer.from(issueHtml, "utf8"));
  const file = (version: number): string => join(deskDir, "versions", `${version}.html`);
  // Composing the same page again is no new try.
  if (log.tries.at(-1)?.sha256 !== sha256) {
    // Once a version goes out the round is over. Whoever hands in another page after that opens a new one.
    const before = deskRound(log.tries, allowed).went;
    if (before === "stands" || before === "earlier") log.tries = [];
    log.versions += 1;
    log.tries.push({ sha256, safe, reasons: judgement.reasons, version: log.versions });
    writeAtomic(file(log.versions), issueHtml);
    writeAtomic(triesPath, `${JSON.stringify(log, null, 2)}\n`);
  }
  const { went, sent } = deskRound(log.tries, allowed);
  return {
    went,
    verdict: judgement.verdict,
    lines: judgement.lines,
    goesOut: sent === null ? null : file(log.tries[sent]!.version),
  };
}

export function loadPriorArchiveHtmls(homeDir: string): string[] {
  const archiveDir = join(homeDir, "archive");
  if (!existsSync(archiveDir)) return [];
  return readdirSync(archiveDir)
    .filter((f) => f.endsWith(".html"))
    .sort()
    .map((f) => readFileSync(join(archiveDir, f), "utf8"));
}

/** Never use a frozen printable flag as evidence of present permission. */
function checkConsent(root: string, config: PressConfig, evidence: EvidenceBundle): void {
  const ledger = consentLedger(root, config);
  const notes = readInbox(root, ledger, evidence.cutoff_ms);
  const current = new Map(notes.map((note) => [note.source_id, note]));
  const seen = new Set<string>();
  requireRelease(current.size === notes.length, "ambiguous inbox source");
  for (const item of evidence.items) {
    requireRelease(typeof item.source_id === "string" && item.source_id.trim() && !seen.has(item.source_id)
      && typeof item.author_id === "string" && item.author_id.trim()
      && typeof item.consent_scope === "string" && item.consent_scope.trim()
      && typeof item.printable === "boolean" && typeof item.verbatim_submission === "boolean"
      && (item.kind !== "submission" || item.verbatim_submission)
      && Number.isSafeInteger(item.arrived_at_ms) && item.arrived_at_ms >= 0
      && item.fresh === (item.arrived_at_ms > evidence.cutoff_ms), "invalid evidence or consent fields");
    seen.add(item.source_id);
    if (!item.fresh || !item.printable) continue;
    const member = ledger.membersById.get(item.author_id);
    const note = current.get(item.source_id);
    // Imported evidence can use standing authority, never invent per-item permission.
    if (note) {
      requireRelease(JSON.stringify(note, Object.keys(note).sort()) === JSON.stringify(item, Object.keys(item).sort()),
        "current inbox evidence or consent differs");
    }
    requireRelease(scopeAuthorized(member, item, note?.printable === true)
      && (item.preview_required ?? false) === (member?.consent_tier === "preview-required")
      && !(item.verbatim_submission && ledger.spentSubmissions.has(item.source_id)), "missing or revoked consent");
  }
}

interface Candidate {
  readonly issue: number;
  readonly targetDate: string;
  readonly source: ReleaseSource;
}

/** Same non-preflight gates at stage and at the last local decision, over the supplied bytes. */
function reviewCandidate(root: string, candidate: Candidate, bytes: Buffer) {
  const { binding, evidence, structure } = releaseInputs(root, candidate.source);
  const prev = lastProvenDelivery(root);
  const expected = (prev?.issue ?? 0) + 1;
  requireRelease(candidate.issue === expected, `expected next issue ${expected}`);
  requireRelease(evidence?.schema_version === 1 && evidence.issue === candidate.issue
    && evidence.target_date === candidate.targetDate && evidence.previous_issue === prev?.issue
    && Number.isSafeInteger(evidence.cutoff_ms) && evidence.cutoff_ms === (prev?.sent_at_ms ?? 0)
    && typeof evidence.frozen_at === "string" && Number.isFinite(Date.parse(evidence.frozen_at))
    && Array.isArray(evidence.items) && Array.isArray(evidence.alerts), "wrong or stale evidence bundle");
  const config = loadPressConfig(root);
  checkConsent(root, config, evidence);
  const issueHtml = bytes.toString("utf8");
  requireRelease(Buffer.from(issueHtml, "utf8").equals(bytes), "invalid UTF-8 in staged page");
  const report = verifyIssue({
    issueHtml, config, evidence, priorHtmls: loadPriorArchiveHtmls(root),
    ...(structure !== undefined ? { structure } : {}),
  });
  requireRelease(report.passed === true && report.mayShip === true && report.artifactIdentity.length > 0,
    `issue ${candidate.issue} failed verification: ${report.failures.join("; ")}`);
  const judgement = deskCheck(issueHtml, config, evidence);
  return { report, binding, desk: { verdict: judgement.verdict, lines: judgement.lines } };
}

/** Verify gates + integrity seal and freeze read-only (`0400`) candidate into `.scheduled/`. */
export function stageIssue(
  homeDir: string,
  options: {
    draftPath: string;
    targetDate: string;
    issue: number;
    evidencePath?: string;
    runId?: string;
  },
): {
  stagedHtmlPath: string;
  stageReceiptPath: string;
  report: GateReport;
  receipt: BoundReceipt;
} {
  const root = resolve(homeDir);
  const paths = stagePaths(root, options.issue, options.targetDate);
  const evPath =
    options.evidencePath ?? (options.runId ? join(runDirectory(root, options.runId), "evidence", "index.json") : undefined);
  if (!evPath || !existsSync(resolve(evPath))) {
    throw new Error(`Cannot stage issue ${options.issue}: missing frozen evidence bundle (pass --evidence or --run)`);
  }
  const source = { run_id: options.runId ?? null, evidence: relative(root, resolve(evPath)) };
  const bytes = readFileSync(resolve(options.draftPath));
  const { report, binding, desk } = reviewCandidate(root, { ...options, source }, bytes);
  const receipt: BoundReceipt = {
    schema_version: 1,
    issue: options.issue,
    target_date: options.targetDate,
    sha256: sha256Hex(bytes),
    artifact_identity: report.artifactIdentity,
    staged_at: new Date().toISOString(),
    canonical_file: paths.html,
    bytes: bytes.length,
    desk_check: desk,
    release: binding,
  };
  const raw = `${JSON.stringify(receipt, null, 2)}\n`;
  assertCurrentBinding(binding, releaseInputs(root, source).binding);
  // Invalidate the old decision before replacing anything. Publish the proof last.
  rmSync(paths.approval, { force: true });
  rmSync(paths.proof, { force: true });
  writeAtomic(paths.html, bytes, 0o400);
  writeAtomic(paths.receipt, raw, 0o600);
  writeAtomic(paths.proof, `${sha256Hex(raw)}\n`, 0o400);
  return { stagedHtmlPath: paths.html, stageReceiptPath: paths.receipt, report, receipt };
}

/** Multi-flag human approval gate prior to external dispatch. Stages approval only; never transmits. */
export function confirmSend(
  homeDir: string,
  options: { stagedPath: string; iAmTheKeeper: boolean; confirm: string },
): { approvalPath: string; sha256: string; issue: number; targetDate: string } {
  const root = resolve(homeDir);
  if (options.iAmTheKeeper !== true) {
    throw new Error("Refusing send approval: --i-am-the-keeper is required");
  }
  const paths = confirmationPaths(root, options.stagedPath, options.confirm);
  try {
    // A failed refresh must not leave a previous local approval active.
    rmSync(paths.approval, { force: true });
    return approveSnapshot(root, paths, options.confirm);
  } catch (error) {
    // A detected withdrawal must survive restoring the old input bytes. Retain
    // the receipt for audit, but only a new stage can issue a replacement pin.
    rmSync(paths.proof, { force: true });
    throw error;
  }
}

function approveSnapshot(root: string, paths: ReturnType<typeof stagePaths>, confirm: string) {
  const { receipt, receiptDigest, bytes } = readStaged(paths);
  const deliveryPath = join(root, "sent", `issue-${String(receipt.issue).padStart(3, "0")}.delivery.json`);
  if (existsSync(deliveryPath)) {
    throw new Error(`Refusing duplicate send: delivery record already exists at ${deliveryPath}`);
  }

  const candidate = { issue: receipt.issue, targetDate: receipt.target_date, source: receipt.release };
  const { binding, report, desk } = reviewCandidate(root, candidate, bytes);
  assertCurrentBinding(receipt.release, binding);
  requireRelease(identityMatches(receipt.artifact_identity, report.artifactIdentity)
    && JSON.stringify(receipt.desk_check) === JSON.stringify(desk), "stale verification proof");

  // Verification can be expensive. Recheck both sides of the binding before publishing approval.
  assertCurrentBinding(binding, releaseInputs(root, binding).binding);
  requireRelease(readStaged(paths).receiptDigest === receiptDigest, "snapshot replaced during confirmation");
  const approvalPath = paths.approval;
  writeAtomic(
    approvalPath,
    `${JSON.stringify(
      {
        schema_version: 1,
        issue: receipt.issue,
        target_date: receipt.target_date,
        sha256: receipt.sha256,
        stage_sha256: receiptDigest,
        artifact_identity: report.artifactIdentity,
        approved_at: new Date().toISOString(),
        confirm,
      },
      null,
      2,
    )}\n`,
    0o400,
  );
  return { approvalPath, sha256: receipt.sha256, issue: receipt.issue, targetDate: receipt.target_date };
}

/**
 * Record dispatch outcome and require 3-layer proof before setting `status: "proven"`
 * and promoting into `archive/`. Unproven sends stay `sent-unproven` and do not advance issue numbering.
 */
export function recordDelivery(
  homeDir: string,
  options: {
    issue: number;
    targetDate: string;
    sha256: string;
    artifactIdentity?: string;
    sentAt?: string;
    proof: DeliveryProof;
    evidencePath?: string;
  },
): { recordPath: string; record: DeliveryRecord } {
  const root = resolve(homeDir);
  if (!Number.isSafeInteger(options.issue) || options.issue < 1) {
    throw new Error(`Invalid issue number: ${options.issue}`);
  }
  const expectedIssue = (lastProvenDelivery(root)?.issue ?? 0) + 1;
  if (options.issue !== expectedIssue) {
    throw new Error(
      `Cannot record delivery for issue ${options.issue}: expected next issue ${expectedIssue} (last proven delivery is ${expectedIssue - 1})`,
    );
  }
  loadPressConfig(root); // An older receipt-only preference cannot waive an endpoint observation.
  const padded = String(options.issue).padStart(3, "0");
  const recordPath = join(root, "sent", `issue-${padded}.delivery.json`);

  const existing = existsSync(recordPath) ? readJsonFile<DeliveryRecord>(recordPath) : undefined;
  if (existing) {
    if (existing.status === "proven") {
      throw new Error(`Issue ${options.issue} already has a proven delivery record`);
    }
    if (existing.sha256 !== options.sha256 || existing.target_date !== options.targetDate) {
      throw new Error(`Cannot amend unproven delivery with different sha256/target_date`);
    }
    for (const key of ["send_receipt", "platform_record", "endpoint_confirm"] as const) {
      const pinned = existing.proof[key]?.trim();
      requireRelease(!pinned || options.proof[key]?.trim() === pinned, `Cannot discard or replace ${key} for the recorded attempt`);
    }
    requireRelease(!existing.artifact_identity || existing.artifact_identity === options.artifactIdentity,
      "Cannot change the artifact for the recorded attempt");
  }

  const sentAt = options.sentAt ?? existing?.sent_at ?? new Date().toISOString();
  const sentAtMs = Date.parse(sentAt);
  if (!Number.isSafeInteger(sentAtMs) || sentAtMs < 0) {
    throw new Error(`Invalid sentAt timestamp: ${sentAt}`);
  }
  requireRelease(!existing || existing.sent_at_ms === sentAtMs, "Cannot change the time of the recorded attempt");
  const proven = completeDelivery(options.proof);

  const proof: DeliveryProof = {
    ...(options.proof.send_receipt?.trim() ? { send_receipt: options.proof.send_receipt.trim() } : {}),
    ...(options.proof.platform_record?.trim() ? { platform_record: options.proof.platform_record.trim() } : {}),
    ...(options.proof.endpoint_confirm?.trim() ? { endpoint_confirm: options.proof.endpoint_confirm.trim() } : {}),
  };

  const record: DeliveryRecord = {
    schema_version: 1,
    issue: options.issue,
    target_date: options.targetDate,
    sha256: options.sha256,
    sent_at: sentAt,
    sent_at_ms: sentAtMs,
    status: proven ? "proven" : "sent-unproven",
    proof,
    ...(options.artifactIdentity !== undefined ? { artifact_identity: options.artifactIdentity } : {}),
  };

  writeAtomic(recordPath, `${JSON.stringify(record, null, 2)}\n`);

  if (proven) {
    const stagedHtml = join(root, ".scheduled", `issue-${padded}-${options.targetDate}.html`);
    const archiveHtml = join(root, "archive", `issue-${padded}-${options.targetDate}.html`);
    if (existsSync(stagedHtml) && sha256Hex(readFileSync(stagedHtml)) === options.sha256 && !existsSync(archiveHtml)) {
      copyFileSync(stagedHtml, archiveHtml);
    }
    if (options.evidencePath && existsSync(options.evidencePath)) {
      const ev = readJsonFile<EvidenceBundle>(options.evidencePath);
      const spentPath = join(root, "ledgers", "spent-submissions.json");
      const spent = new Set<string>(existsSync(spentPath) ? readJsonFile<string[]>(spentPath) : []);
      for (const item of ev.items) {
        if (item.verbatim_submission && item.fresh && item.printable) {
          spent.add(item.source_id);
        }
      }
      writeAtomic(spentPath, `${JSON.stringify([...spent].sort(), null, 2)}\n`);
    }
  }

  return { recordPath, record };
}
