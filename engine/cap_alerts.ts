// not Bend: CAP 1.2 XML parsing, HTTP feed fetching, and localized sentence formatting; alert admission, regional filtering, and outside-area disclaimer decisions live in engine/cap-area/kernel.bend.
import CapAreaKernel from "./cap-area/kernel.mjs";
import { decodeEntities } from "./html_utils";
import type { CapFeedConfig, EvidenceAlert } from "./types";

const DEFAULT_SINGLE_LOOKBACK_MS = 72 * 3600_000;
const DEFAULT_MULTI_LOOKBACK_MS = 3 * 3600_000;
const DEFAULT_SKEW_MS = 5 * 60_000;

export function xmlTagText(xml: string, tag: string): string {
  const match = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "iu").exec(xml);
  return match ? decodeEntities(match[1]!).replace(/\r\n?/gu, "\n").trim() : "";
}

function capAlertTitle(infoXml: string): string {
  for (const m of infoXml.matchAll(/<parameter\b[^>]*>([\s\S]*?)<\/parameter>/giu)) {
    if (xmlTagText(m[1]!, "valueName") === "alert_title") {
      const value = xmlTagText(m[1]!, "value");
      if (value !== "") return value;
    }
  }
  const headline = xmlTagText(infoXml, "headline").replace(/\([^)]*(?:燈號|Advisory|Warning)\)\s*$/u, "").trim();
  return headline !== "" ? headline : xmlTagText(infoXml, "event");
}

function extractSeverityTiers(infoXml: string, overview: string): string[] {
  const tiers = new Set<string>();
  const capSeverity = xmlTagText(infoXml, "severity");
  if (capSeverity) tiers.add(capSeverity);
  for (const label of ["紅色燈號", "橙色燈號", "黃色燈號", "Extreme", "Severe", "Moderate", "Minor"]) {
    if (overview.includes(label)) tiers.add(label);
  }
  return [...tiers];
}

export function hasElevatedAlertTier(overview: string, severityTiers?: readonly string[]): boolean {
  if (/橙色燈號|紅色燈號|\b(?:Severe|Extreme|Red|Orange)\b/i.test(overview)) return true;
  if (!severityTiers) return false;
  return severityTiers.some((tier) => /^(?:Extreme|Severe|紅色燈號|橙色燈號|Red|Orange)$/i.test(tier.trim()));
}

/**
 * Parse one CAP 1.2 (ITU-T X.1303) alert XML document into a canonical EvidenceAlert.
 * Returns null if cancelled, future beyond clock skew, expired, empty, or outside regional pattern.
 */
export function parseCapWarning(
  xml: string,
  feed: Pick<CapFeedConfig, "code" | "regional" | "home_area_pattern">,
  cutoff: Date,
  options?: { skewMs?: number; sourceUrl?: string },
): EvidenceAlert | null {
  const skewMs = options?.skewMs ?? DEFAULT_SKEW_MS;
  const isActual = xmlTagText(xml, "status") === "Actual";
  const isCancel = xmlTagText(xml, "msgType").toLowerCase() === "cancel";

  const infoMatch = /<info\b[^>]*>([\s\S]*?)<\/info>/iu.exec(xml);
  if (!infoMatch) return null;
  const info = infoMatch[1]!;

  const effectiveRaw = xmlTagText(info, "effective") || xmlTagText(info, "onset") || xmlTagText(xml, "sent");
  const expiresRaw = xmlTagText(info, "expires");
  const effectiveMs = Date.parse(effectiveRaw);
  const expiresMs = Date.parse(expiresRaw);

  const validWindow =
    Number.isFinite(effectiveMs) &&
    effectiveMs <= cutoff.getTime() + skewMs &&
    (!Number.isFinite(expiresMs) || expiresMs > cutoff.getTime());

  const overview = xmlTagText(info, "description").trim();
  const title = capAlertTitle(info);

  if (!CapAreaKernel.alert_status_accept(isActual, isCancel, validWindow, overview !== "" && title !== "")) {
    return null;
  }

  const areaList = [...info.matchAll(/<areaDesc\b[^>]*>([\s\S]*?)<\/areaDesc>/giu)]
    .map((m) => decodeEntities(m[1]!).trim())
    .filter((s) => s.length > 0);
  const areas = areaList.join(" ");

  const hasPattern = typeof feed.home_area_pattern === "string" && feed.home_area_pattern.length > 0;
  const patternMatched = hasPattern ? new RegExp(feed.home_area_pattern!, "u").test(`${overview} ${areas}`) : false;
  if (!CapAreaKernel.regional_accept(feed.regional, hasPattern, patternMatched)) return null;

  const issued = new Date(effectiveMs).toISOString();
  const validto = Number.isFinite(expiresMs) ? new Date(expiresMs).toISOString() : "";
  const severity_tiers = extractSeverityTiers(info, overview);

  return {
    code: feed.code,
    title,
    issued,
    validto,
    overview,
    severity_tiers,
    ...(areaList.length > 0 ? { areas: areaList } : {}),
    ...(options?.sourceUrl !== undefined ? { source_url: options.sourceUrl } : {}),
  };
}

/**
 * Fetch Atom/RSS CAP 1.2 feeds and parse active bulletins.
 * Increments core health count only after an advertised core CAP payload fetches cleanly,
 * while tolerating failures on optional non-core feeds.
 */
export async function collectCapFeedWarnings(
  feeds: readonly CapFeedConfig[],
  fetcher: (url: string) => Promise<string>,
  cutoff: Date,
  options?: { skewMs?: number; singleLookbackMs?: number; multiLookbackMs?: number },
): Promise<{ warnings: EvidenceAlert[]; fetchedUrls: string[]; errors: string[] }> {
  const skewMs = options?.skewMs ?? DEFAULT_SKEW_MS;
  const singleLookbackMs = options?.singleLookbackMs ?? DEFAULT_SINGLE_LOOKBACK_MS;
  const multiLookbackMs = options?.multiLookbackMs ?? DEFAULT_MULTI_LOOKBACK_MS;
  const cutoffMs = cutoff.getTime();
  const coreTotal = feeds.filter((feed) => feed.core).length;
  let coreOk = 0;
  const warnings: EvidenceAlert[] = [];
  const fetchedUrls: string[] = [];
  const errors: string[] = [];

  for (const feed of feeds) {
    let rssXml = "";
    try {
      rssXml = await fetcher(feed.url);
      if (!rssXml.includes("<feed") && !rssXml.includes("<rss") && !rssXml.includes("<channel")) {
        throw new Error(`unexpected feed body for ${feed.code}`);
      }
    } catch (error) {
      errors.push(`${feed.code}: ${error instanceof Error ? error.message : String(error)}`);
      continue;
    }

    const lookbackMs = feed.multi ? multiLookbackMs : singleLookbackMs;
    const entries: Array<{ updatedMs: number; capUrl: string }> = [];

    for (const m of rssXml.matchAll(/<(?:entry|item)\b[^>]*>([\s\S]*?)<\/(?:entry|item)>/giu)) {
      const entry = m[1]!;
      const updatedMs = Date.parse(xmlTagText(entry, "updated") || xmlTagText(entry, "pubDate"));
      const attrLink = /<link\b[^>]*\bhref=["']([^"']+)["']/iu.exec(entry);
      const tagLink = xmlTagText(entry, "link");
      const capUrl = decodeEntities(attrLink ? attrLink[1]! : tagLink).trim();
      if (!Number.isFinite(updatedMs) || updatedMs > cutoffMs + skewMs || updatedMs < cutoffMs - lookbackMs) {
        continue;
      }
      if (!capUrl.startsWith("https://")) continue;
      entries.push({ updatedMs, capUrl });
    }

    entries.sort((a, b) => b.updatedMs - a.updatedMs);
    const candidates = feed.multi ? entries : entries.slice(0, 1);
    let capFailed = false;

    for (const candidate of candidates) {
      try {
        const capXml = await fetcher(candidate.capUrl);
        fetchedUrls.push(candidate.capUrl);
        const parsed = parseCapWarning(capXml, feed, cutoff, { skewMs, sourceUrl: candidate.capUrl });
        if (parsed !== null) {
          warnings.push(parsed);
        }
      } catch (error) {
        capFailed = true;
        errors.push(`${feed.code} cap: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    if (!capFailed && feed.core) {
      coreOk += 1;
    }
  }

  if (coreOk < coreTotal) {
    throw new Error(`CAP feeds unavailable (${errors.join("; ")})`);
  }

  return { warnings, fetchedUrls, errors };
}

/**
 * Format an official alert sentence using neutral severity phrasing whenever elevated tiers
 * (Orange/Red or Severe/Extreme) accompany lower tiers.
 */
export function formatAlertSentence(
  alert: EvidenceAlert,
  options?: { homeLabel?: string; language?: string },
): string {
  const isZh = (options?.language ?? "en").toLowerCase().startsWith("zh");
  const home = options?.homeLabel;
  const hasHome = typeof home === "string" && home.length > 0;
  const inOverview = hasHome && alert.overview.includes(home);
  const hasAreas = Array.isArray(alert.areas) && alert.areas.length > 0;
  const inAreas = hasHome && hasAreas && alert.areas!.some((area) => area.includes(home));
  const elevated = hasElevatedAlertTier(alert.overview, alert.severity_tiers);
  const suffix = CapAreaKernel.area_suffix(hasHome, inOverview, hasAreas, inAreas, elevated);

  if (isZh) {
    let sentence = `${alert.title}：「${alert.overview}」`;
    if (suffix.$ === "AsOutsideElevated") {
      sentence += `，${home}不在這次燈號名單內。`;
    } else if (suffix.$ === "AsOutsideAdvisory") {
      sentence += `，${home}不在這次黃色燈號名單內。`;
    }
    return sentence;
  }

  let sentence = `${alert.title}: "${alert.overview}"`;
  if (suffix.$ === "AsOutsideElevated") {
    sentence += ` (${home} is outside the listed alert areas.)`;
  } else if (suffix.$ === "AsOutsideAdvisory") {
    sentence += ` (${home} is outside this advisory area.)`;
  }
  return sentence;
}
