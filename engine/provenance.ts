import { decodeEntities, stripMachinery, visibleText } from "./html_utils";
import type { EvidenceBundle, PressConfig } from "./types";

function normalizeQuoteComparison(text: string): string {
  return decodeEntities(text).replace(/\s+/gu, " ").trim();
}

function normalizeCompact(text: string): string {
  return decodeEntities(text).replace(/\s+/gu, "").trim();
}

function extractMottoFromTag(html: string, tag: "header" | "footer"): string {
  const blockMatch = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}\\s*>`, "iu").exec(html);
  if (!blockMatch) return "";
  const mottoMatch = /<[^>]+\bclass=["'][^"']*\bmotto\b[^"']*["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/iu.exec(blockMatch[1]!);
  return mottoMatch ? normalizeQuoteComparison(mottoMatch[1]!.replace(/<[^>]+>/gu, " ")) : "";
}

export function checkMottoInvariant(html: string, expectedMotto: string): string[] {
  const expected = normalizeQuoteComparison(expectedMotto);
  const headMotto = extractMottoFromTag(html, "header");
  const footMotto = extractMottoFromTag(html, "footer");
  const problems: string[] = [];
  if (headMotto !== expected) problems.push(`header .motto mismatch: got "${headMotto}"`);
  if (footMotto !== expected) problems.push(`footer .motto mismatch: got "${footMotto}"`);
  return problems;
}

function extractReportBodyWithoutSubmissions(html: string): string {
  return stripMachinery(html)
    .replace(/<(blockquote|div|section|aside|article)\b[^>]*\bclass=["'][^"']*\b(?:literary-quote|fukan-story|riddle-box|joke-box)\b[^"']*["'][^>]*>[\s\S]*?<\/\1\s*>/giu, " ");
}

function checkQuotesAgainstEvidence(
  html: string,
  evidence: EvidenceBundle,
  minChars: number,
): string[] {
  const poolTexts: string[] = [];
  for (const item of evidence.items) {
    if (item.fresh && item.printable) {
      poolTexts.push(item.text);
      if (item.title) poolTexts.push(item.title);
    }
  }
  for (const alert of evidence.alerts) {
    poolTexts.push(alert.overview);
    poolTexts.push(alert.title);
  }
  const compactPool = poolTexts.map((t) => normalizeCompact(t));

  const readableReport = decodeEntities(
    extractReportBodyWithoutSubmissions(html).replace(/<[^>]+>/gu, " "),
  )
    .replace(/\s+/gu, " ")
    .trim();

  const quotes: string[] = [];
  for (const m of readableReport.matchAll(/「([^」]+)」/gu)) {
    quotes.push(m[1]!);
  }
  for (const m of readableReport.matchAll(/[“"]([^”"\n]+)[”"]/gu)) {
    quotes.push(m[1]!);
  }

  const problems: string[] = [];
  for (const rawQuote of quotes) {
    const compact = normalizeCompact(rawQuote);
    if ([...compact].length < minChars) continue;
    // Allow explicit missing-link transparency phrasing
    if (/連結還沒找到|連結待補|link pending/iu.test(rawQuote)) continue;
    if (!compactPool.some((src) => src.includes(compact))) {
      problems.push(`ungrounded quote: "${rawQuote.slice(0, 48)}"`);
    }
  }
  return problems;
}

function checkVerbatimSubmissions(html: string, evidence: EvidenceBundle): string[] {
  const byId = new Map(
    evidence.items
      .filter((item) => item.verbatim_submission && item.printable && item.fresh)
      .map((item) => [item.source_id, item]),
  );
  const problems: string[] = [];

  for (const m of html.matchAll(/<([a-z0-9]+)\b([^>]*\bdata-verbatim-submission=["'][^"']+["'][^>]*)>([\s\S]*?)<\/\1\s*>/giu)) {
    const attrs = m[2] ?? "";
    const subMatch = /\bdata-verbatim-submission=["']([^"']+)["']/iu.exec(attrs);
    if (!subMatch) continue;
    const classes = (/\bclass=["']([^"']*)["']/iu.exec(attrs)?.[1] ?? "").split(/\s+/u).filter(Boolean);
    if (!classes.includes("literary-quote")) {
      problems.push(`submission ${subMatch[1]} missing .literary-quote class`);
    }
    const subId = subMatch[1]!;
    const item = byId.get(subId);
    if (!item) {
      problems.push(`submission ${subId} is missing, stale, or not marked printable+verbatim`);
      continue;
    }
    const printed = normalizeCompact(m[3]!.replace(/<[^>]+>/gu, ""));
    const source = normalizeCompact(item.text);
    if (printed !== source) {
      problems.push(`submission ${subId} does not match verbatim source`);
    }
  }
  return problems;
}

function checkSocialOnlyLinks(html: string, socialHosts: readonly string[]): string[] {
  if (socialHosts.length === 0) return [];
  const namedWorkRe = /(?:article|report|interview|essay|文章|報導|專訪|投書)/iu;
  const pendingRe = /(?:連結還沒找到|連結待補|link pending|url pending)/iu;
  const problems: string[] = [];

  for (const block of stripMachinery(html).matchAll(/<(article|section)\b[^>]*>([\s\S]*?)<\/\1\s*>/giu)) {
    const inner = block[2]!;
    if (/<(?:article|section)\b/iu.test(inner)) continue;
    const plain = decodeEntities(inner.replace(/<[^>]+>/gu, " "));
    if (!namedWorkRe.test(plain) || pendingRe.test(plain)) continue;
    const urls = [...inner.matchAll(/<a\b[^>]*\bhref=["'](https:\/\/[^"']+)["']/giu)].map((m) => m[1]!);
    if (urls.length === 0) continue;
    const hasIndependent = urls.some((u) => {
      const host = (/^https:\/\/([^/"?#]+)/iu.exec(u)?.[1] ?? "").toLowerCase();
      return host !== "" && !socialHosts.some((s) => host === s || host.endsWith(`.${s}`));
    });
    if (!hasIndependent) {
      problems.push("named article or report linked only to a social post");
    }
  }
  return [...new Set(problems)];
}

export function checkPrivacyAndBannedCopy(html: string, config: PressConfig): string[] {
  const text = visibleText(html);
  const problems: string[] = [];

  // Emails in reader copy (excluding synthetic @example.{com,org,net} documentation)
  for (const m of text.matchAll(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gu)) {
    if (!/@example\.(?:com|org|net)$/iu.test(m[0])) {
      problems.push(`email address leaked into reader copy: ${m[0]}`);
    }
  }

  // Phone numbers outside fictional 555-01xx ranges
  for (const m of text.matchAll(/(?:\+\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s])\d{3}[-.\s]\d{4}\b/gu)) {
    if (!/555[-.\s]?01\d{2}/u.test(m[0])) {
      problems.push(`phone number leaked into reader copy: ${m[0]}`);
    }
  }

  for (const pattern of config.circle.privacy.blocked_patterns) {
    if (pattern && new RegExp(pattern, "iu").test(text)) {
      problems.push(`privacy boundary pattern matched: ${pattern}`);
    }
  }

  for (const phrase of config.voice.banned_phrases) {
    if (phrase && text.includes(phrase)) {
      problems.push(`banned phrase printed: ${phrase}`);
    }
  }

  const outsideQuotes = decodeEntities(stripMachinery(html).replace(/<[^>]+>/gu, " "))
    .replace(/「[^」]*」|[“"][^”"\n]*[”"]/gu, " ");
  for (const rel of config.voice.relative_future_ban) {
    if (rel && new RegExp(rel.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"), "iu").test(outsideQuotes)) {
      problems.push(`banned relative future phrase outside quotes: ${rel}`);
    }
  }

  return [...new Set(problems)];
}

export function checkProvenance(html: string, evidence: EvidenceBundle, config: PressConfig): string[] {
  return [
    ...checkQuotesAgainstEvidence(html, evidence, config.voice.quote_min_chars),
    ...checkVerbatimSubmissions(html, evidence),
    ...checkSocialOnlyLinks(html, config.voice.social_only_hosts),
  ];
}
