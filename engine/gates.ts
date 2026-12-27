import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  decideFinalReview,
  decideReviewStep,
  hardBlockerCount,
  mayFinalize,
  qualityEvidenceComplete,
  type PressStages,
} from "../kernel/press_kernel";
import { checkAccentPolicy } from "./color";
import {
  checkCalendarWeekdays,
  checkDropcaps,
  checkEngineTail,
  checkScriptsAndWaiver,
  findLeakedCommentMarkers,
  findNakedUrls,
  findUrlAnchors,
} from "./html_utils";
import { inspectEmbeddedImages } from "./media";
import { checkMottoInvariant, checkPrivacyAndBannedCopy, checkProvenance } from "./provenance";
import type { EvidenceBundle, GateCheck, GateReport, IssueStructure, PressConfig, ReviewPacket } from "./types";

const PACKAGE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

export function computeArtifactIdentity(
  html: string,
  config: PressConfig,
  evidence?: EvidenceBundle,
): string {
  const hash = createHash("sha256");
  hash.update(Buffer.from(html, "utf8"));
  hash.update(Buffer.from(JSON.stringify(config), "utf8"));
  if (evidence) hash.update(Buffer.from(JSON.stringify(evidence), "utf8"));
  const kernelPath = join(PACKAGE_ROOT, "kernel", "press_kernel.generated.mjs");
  hash.update(readFileSync(kernelPath));
  return hash.digest("hex");
}

function addListCheck(
  checks: GateCheck[],
  name: string,
  problems: readonly string[],
  okDetail = "clean",
): void {
  checks.push({
    passed: problems.length === 0,
    name,
    detail: problems.length === 0 ? okDetail : problems.slice(0, 3).join("; "),
  });
}

export function checkStructureBinding(issueHtml: string, structure: IssueStructure): string[] {
  const problems: string[] = [];
  const seated = new Set(Object.values(structure.seats).flat());
  const verbatim = new Set(structure.seats.verbatim);
  const present = new Set<string>();
  for (const m of issueHtml.matchAll(/\bdata-verbatim-submission=["']([^"']+)["']/giu)) {
    const id = m[1]!;
    present.add(id);
    if (!verbatim.has(id)) problems.push(`verbatim submission ${id} is not seated by this issue's structure`);
  }
  for (const id of verbatim) {
    if (!present.has(id)) problems.push(`structure verbatim seat ${id} is missing from the issue`);
  }
  for (const m of issueHtml.matchAll(/\bdata-source-id=["']([^"']+)["']/giu)) {
    const id = m[1]!;
    if (!seated.has(id)) problems.push(`section cites a source the structure does not seat: ${id}`);
  }
  const hasLead = /<(?:section|article)\b[^>]*\bid=["']lead["']/iu.test(issueHtml);
  if (structure.seats.lead.length > 0 && !hasLead) problems.push("structure seats a lead, but the issue has no #lead");
  if (structure.seats.lead.length === 0 && hasLead) problems.push("structure seats no lead; the issue must not invent one");
  return [...new Set(problems)];
}

export function verifyIssue(options: {
  issueHtml: string;
  config: PressConfig;
  evidence?: EvidenceBundle;
  priorHtmls?: readonly string[];
  review?: ReviewPacket;
  structure?: IssueStructure;
  allowPreflight?: boolean;
}): GateReport {
  const { issueHtml, config, evidence, priorHtmls = [], review, structure, allowPreflight = false } = options;
  const checks: GateCheck[] = [];

  const langMatch = /<html\b[^>]*\blang=["']([^"']+)["']/iu.exec(issueHtml);
  const actualLang = langMatch?.[1] ?? "";
  checks.push({
    passed: actualLang.toLowerCase() === config.publication.language.toLowerCase(),
    name: "document language attribute matches publication.language",
    detail: actualLang || "missing lang attribute",
  });

  addListCheck(checks, "fixed motto matches in header and footer", checkMottoInvariant(issueHtml, config.publication.motto));
  addListCheck(checks, "at most one dropcap, strictly in #lead", checkDropcaps(issueHtml));
  if (!allowPreflight) {
    addListCheck(checks, "closing tags and engine tail complete", checkEngineTail(issueHtml));
  }
  addListCheck(
    checks,
    "script and inline-safety policy",
    checkScriptsAndWaiver(issueHtml, config.delivery.allow_scripts),
  );
  addListCheck(checks, "no leaked HTML comment markers", findLeakedCommentMarkers(issueHtml));
  addListCheck(checks, "no naked URLs in visible copy", findNakedUrls(issueHtml));
  addListCheck(checks, "no raw URLs as anchor labels", findUrlAnchors(issueHtml));

  for (const mediaCheck of inspectEmbeddedImages(issueHtml)) checks.push(mediaCheck);
  for (const colorCheck of checkAccentPolicy(issueHtml, priorHtmls, config.design)) checks.push(colorCheck);

  addListCheck(checks, "schedule weekdays align with calendar dates", checkCalendarWeekdays(issueHtml));
  addListCheck(checks, "privacy boundaries and banned phrasing clear", checkPrivacyAndBannedCopy(issueHtml, config));

  if (evidence) {
    addListCheck(checks, "verbatim quotes, consent, and link provenance", checkProvenance(issueHtml, evidence, config));
  }
  if (structure) {
    addListCheck(checks, "issue matches its endoskeletal structure", checkStructureBinding(issueHtml, structure));
  }

  const failures = checks.filter((c) => !c.passed).map((c) => `${c.name}: ${c.detail}`);
  const gatesPassed = failures.length === 0;
  const identity = computeArtifactIdentity(issueHtml, config, evidence);

  // Feed deterministic gate state + optional independent review through the Bend-proved kernel.
  let reviewDecision = "accept";
  let finalDecision = "finish";
  let reviewOk = true;
  let evidenceOk = true;

  if (review) {
    const hardCount = hardBlockerCount(review.hard_dimension_failed, review.developmental_blockers);
    reviewDecision = decideReviewStep(
      review.route,
      review.failsafe,
      review.integrity_verdict,
      review.integrity_blockers,
      review.attempt,
      review.max_attempts,
      hardCount,
    );
    finalDecision = decideFinalReview(review.final_review_verdict);
    evidenceOk = qualityEvidenceComplete(
      review.expected_claims,
      review.checked_claims,
      review.unresolved_claims,
    );
    reviewOk =
      (reviewDecision === "accept" || reviewDecision === "advisory_accept") &&
      finalDecision === "finish" &&
      evidenceOk;
  }

  const stages: PressStages = {
    opened: true,
    gathered: true,
    drafted: true,
    preflighted: true,
    reviewed: reviewOk,
    arted: true,
    qaPassed: gatesPassed,
    finalReviewed: reviewOk,
  };

  const attested = gatesPassed && reviewOk ? identity : "";
  const mayShip = mayFinalize(stages, identity, attested);

  if (!reviewOk) {
    failures.push(`Bend kernel refused release: review=${reviewDecision}, final=${finalDecision}, evidence=${evidenceOk}`);
  }

  return {
    passed: gatesPassed,
    mayShip,
    artifactIdentity: identity,
    checks,
    failures,
    reviewDecision,
    finalDecision,
  };
}

/** Emit a self-contained browser evaluation script for multi-width mobile & WebGL geometry verification. */
export function emitBrowserGateScript(config: PressConfig, priorAccents: readonly string[]): string {
  const accentSetJson = JSON.stringify(priorAccents.map((x) => x.toUpperCase()));
  const mottoJson = JSON.stringify(config.publication.motto);
  return [
    "// GENERATED by kami-press — run at 320x844, 360x844, 375x844, 390x844, and 1280x1000.",
    "(async () => {",
    "  const overflowPx = document.documentElement.scrollWidth - window.innerWidth;",
    "  const brokenImgs = [];",
    "  for (const img of document.querySelectorAll('img')) {",
    "    if (img.closest('details:not([open])')) continue;",
    "    img.scrollIntoView({ behavior: 'instant', block: 'nearest' });",
    "    if (img.decode) try { await img.decode(); } catch {}",
    "    if (!img.complete || img.naturalWidth === 0) brokenImgs.push(img.alt || 'image');",
    "  }",
    `  const priorAccents = new Set(${accentSetJson});`,
    `  const expectedMotto = ${mottoJson};`,
    "  const headMotto = document.querySelector('header .motto')?.textContent?.trim() ?? '';",
    "  const footMotto = document.querySelector('footer .motto')?.textContent?.trim() ?? '';",
    "  const mottoOk = headMotto === expectedMotto && footMotto === expectedMotto;",
    "  const hasMastGl = !!document.querySelector('canvas.mast-gl');",
    "  const mastState = String(window.__mastState || 'absent');",
    "  const mastBad = mastState.startsWith('error') || (hasMastGl && mastState === 'absent');",
    "  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim().toUpperCase();",
    "  const staleAccent = priorAccents.has(accent);",
    "  return {",
    "    width: window.innerWidth,",
    "    overflowPx,",
    "    brokenImgs,",
    "    mottoOk,",
    "    mastState,",
    "    mastBad,",
    "    staleAccent,",
    "    PASS: overflowPx <= 1 && brokenImgs.length === 0 && mottoOk && !mastBad && !staleAccent,",
    "  };",
    "})();",
  ].join("\n");
}
