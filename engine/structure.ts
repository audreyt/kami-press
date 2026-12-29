/**
 * not Bend: bind evidence to localised HTML; the Bend kernels decide seats and years.
 * structure.ts — the endoskeletal desk: a controller-owned issue skeleton built
 * from frozen evidence BEFORE any writer drafts copy.
 *
 * The Bend kernel decides each evidence item's material (consent and freshness
 * first, then form) and seat (lead / second / brief / verbatim / calendar /
 * hold). This module binds that structure to the evidence bundle and composes
 * the issue HTML from typed plain-text copy slots the writer fills in. The
 * writer chooses neither seats nor markup, links or verbatim text. Every
 * existing gate still verifies the composed issue.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { materialOf, seatOf } from "../kernel/press_kernel";
import calendar from "../kernel/desk-check/kernel.generated.mjs";
import { proposeNextAccent } from "./color";
import { abbreviatedYear } from "./html_utils";
import type {
  BriefCopy,
  CalendarCopy,
  CopySection,
  DeskMaterial,
  DeskSeat,
  EvidenceBundle,
  EvidenceItem,
  HeldSource,
  IssueCopy,
  IssueStructure,
  PaletteEntry,
  PressConfig,
  StructureAssignment,
  StructureSectionSeat,
  VerbatimCopy,
} from "./types";
// not Bend: binds frozen evidence to HTML layout and sha256 digests; seat, calendar, and duplicate-source decisions live in Bend kernels.
import SourceUniqueness from "./source-uniqueness/kernel.mjs";

const PACKAGE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
export class StructureError extends Error {}

const SEAT_KEYS: readonly StructureSectionSeat[] = ["lead", "second", "brief", "verbatim", "calendar"];
const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const ZH_WEEKDAYS = "日一二三四五六";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

/** Escape writer copy for HTML text and attribute positions (never emit raw markup). */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/gu, "&amp;")
    .replace(/</gu, "&lt;")
    .replace(/>/gu, "&gt;")
    .replace(/"/gu, "&quot;");
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function dateOfIsoDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/u.exec(value);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime())) return null;
  if (d.getUTCFullYear() !== Number(m[1]) || d.getUTCMonth() + 1 !== Number(m[2]) || d.getUTCDate() !== Number(m[3])) {
    return null;
  }
  return d;
}

function formatWhen(date: Date, zh: boolean, masthead: Date): string {
  const y = date.getUTCFullYear();
  const mo = date.getUTCMonth() + 1;
  const da = date.getUTCDate();
  const wd = date.getUTCDay();
  if (zh) {
    const year = calendar.print_year(abbreviatedYear(masthead, mo), y) ? `${String(y).padStart(4, "0")}年` : "";
    return `${year}${mo}月${da}日（星期${ZH_WEEKDAYS[wd]}）`;
  }
  return `${y}-${pad2(mo)}-${pad2(da)} (${EN_WEEKDAYS[wd]})`;
}

/**
 * Build the issue skeleton from frozen evidence. Pure: the same evidence
 * always yields the same assignments, seats and edition digest.
 */
export function buildStructure(config: PressConfig, evidence: EvidenceBundle): IssueStructure {
  void config;
  const seenSources = new Set<string>();
  let duplicateSourceId: string | null = null;
  for (const item of evidence.items) {
    const reg = SourceUniqueness.register_source_step(seenSources.has(item.source_id), duplicateSourceId !== null);
    if (reg.$ === "RsDuplicate" && duplicateSourceId === null) {
      duplicateSourceId = item.source_id;
    }
    seenSources.add(item.source_id);
  }
  const buildAction = SourceUniqueness.build_structure_action(duplicateSourceId !== null, evidence.items.length > 0);
  if (!SourceUniqueness.may_assign_seats(buildAction)) {
    throw new StructureError(`duplicate source_id in evidence: ${duplicateSourceId}`);
  }
  const assignments: StructureAssignment[] = [];
  const held: HeldSource[] = [];
  const seats: Record<StructureSectionSeat, string[]> = {
    lead: [],
    second: [],
    brief: [],
    verbatim: [],
    calendar: [],
  };
  // A change to a program does not open the paper while the circle has news of its own (the desk-check law
  // a_program_never_leads_over_family_news), so activity is seated after all other copy.
  const copyOrder = new Map(
    evidence.items
      .filter((item) => materialOf(item.kind, item.printable, item.fresh, item.verbatim_submission) === "copy")
      .sort((a, b) => Number(a.kind === "activity") - Number(b.kind === "activity"))
      .map((item, ordinal) => [item.source_id, ordinal]),
  );
  for (const item of evidence.items) {
    const material = materialOf(item.kind, item.printable, item.fresh, item.verbatim_submission);
    if (material !== "copy" && material !== "verbatim" && material !== "calendar" && material !== "hold") {
      throw new StructureError(`kernel returned an unknown material: ${material}`);
    }
    const deskMaterial: DeskMaterial = material;
    const base: StructureAssignment = {
      source_id: item.source_id,
      author_id: item.author_id,
      kind: item.kind,
      material: deskMaterial,
      seat: "hold",
      consent_scope: item.consent_scope,
      ...(item.title !== undefined ? { title: item.title } : {}),
      ...(item.links !== undefined ? { links: [...item.links] } : {}),
      ...(item.preview_required === true ? { preview_required: true } : {}),
    };
    if (deskMaterial === "hold") {
      const reason: HeldSource["reason"] = !item.fresh ? "stale" : !item.printable ? "unprintable" : "unknown-kind";
      held.push({ source_id: item.source_id, reason, material: "hold" });
      assignments.push(base);
      continue;
    }
    const rawSeat = seatOf(material, copyOrder.get(item.source_id) ?? 0);
    if (rawSeat !== "lead" && rawSeat !== "second" && rawSeat !== "brief" && rawSeat !== "verbatim" && rawSeat !== "calendar") {
      throw new StructureError(`kernel returned an unknown seat: ${rawSeat}`);
    }
    const seat: DeskSeat = rawSeat;
    assignments.push({ ...base, seat });
    seats[seat].push(item.source_id);
  }
  const gaps = SEAT_KEYS.filter((key) => seats[key].length === 0).map((key) => `no-${key}`);
  const edition = sha256(
    JSON.stringify({
      schema_version: 1,
      issue: evidence.issue,
      target_date: evidence.target_date,
      items: evidence.items.map((item) => [
        item.source_id,
        item.author_id,
        item.kind,
        item.title ?? null,
        item.occurred_at ?? null,
        item.arrived_at_ms,
        item.consent_scope,
        item.fresh === true,
        item.printable === true,
        item.verbatim_submission === true,
        item.preview_required === true,
        item.text,
        item.links ?? [],
        item.media ?? [],
      ]),
      alerts: evidence.alerts.map((alert) => [
        alert.code,
        alert.title,
        alert.issued,
        alert.validto,
        alert.overview,
        alert.source_url ?? null,
        alert.severity_tiers,
      ]),
      assignments,
      seats,
      held,
    }),
  );
  return {
    schema_version: 1,
    issue: evidence.issue,
    target_date: evidence.target_date,
    edition,
    frozen_at: evidence.frozen_at,
    assignments,
    seats,
    held,
    gaps,
  };
}

/** A blank writer form bound to this structure's edition and every open seat. */
export function copyTemplate(structure: IssueStructure): IssueCopy {
  const template: IssueCopy = {
    schema_version: 1,
    issue: structure.issue,
    target_date: structure.target_date,
    edition: structure.edition,
  };
  const lead = structure.seats.lead[0];
  if (lead !== undefined) template.lead = { source_id: lead, kicker: "", title: "", paragraphs: [""] };
  const second = structure.seats.second[0];
  if (second !== undefined) template.second = { source_id: second, kicker: "", title: "", paragraphs: [""] };
  if (structure.seats.brief.length > 0) {
    template.briefs = structure.seats.brief.map((id) => ({ source_id: id, paragraph: "" }));
  }
  if (structure.seats.verbatim.length > 0) {
    template.verbatim = structure.seats.verbatim.map((id) => ({ source_id: id, kicker: "", title: "" }));
  }
  if (structure.seats.calendar.length > 0) {
    template.calendar = structure.seats.calendar.map((id) => ({ source_id: id, what: "" }));
  }
  return template;
}

function record(value: unknown, allowed: readonly string[], where: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new StructureError(`${where} must be an object`);
  }
  const out = value as Record<string, unknown>;
  for (const key of Object.keys(out)) {
    if (!allowed.includes(key)) throw new StructureError(`${where} has an unknown field: ${key}`);
  }
  return out;
}

function text(value: unknown, where: string, minLength: number): string {
  if (typeof value !== "string") throw new StructureError(`${where} must be a string`);
  if (value.length > 4000) throw new StructureError(`${where} is too long`);
  if (value.trim().length < minLength) throw new StructureError(`${where} must not be empty`);
  return value;
}

function optionalText(value: unknown, where: string): string | undefined {
  if (value === undefined) return undefined;
  return text(value, where, 0);
}

function copySection(value: unknown, expectedId: string, where: string): CopySection {
  const rec = record(value, ["source_id", "kicker", "title", "paragraphs"], where);
  if (rec["source_id"] !== expectedId) {
    throw new StructureError(`${where}.source_id must be the seated source: ${expectedId}`);
  }
  const kicker = text(rec["kicker"], `${where}.kicker`, 0);
  const title = text(rec["title"], `${where}.title`, 1);
  const rawParagraphs = rec["paragraphs"];
  if (!Array.isArray(rawParagraphs) || rawParagraphs.length < 1 || rawParagraphs.length > 6) {
    throw new StructureError(`${where}.paragraphs must hold 1 to 6 paragraphs`);
  }
  const paragraphs = rawParagraphs.map((p, i) => text(p, `${where}.paragraphs[${i}]`, 1));
  return { source_id: expectedId, kicker, title, paragraphs };
}

/** Validate writer copy against the structure: same edition, only seated ids, plain text only. */
export function validateCopy(structure: IssueStructure, raw: unknown): IssueCopy {
  const root = record(
    raw,
    ["schema_version", "issue", "target_date", "edition", "lead", "second", "briefs", "verbatim", "calendar"],
    "copy",
  );
  if (root["schema_version"] !== 1) throw new StructureError("copy.schema_version must be 1");
  if (root["issue"] !== structure.issue) throw new StructureError("copy.issue does not match the structure");
  if (root["target_date"] !== structure.target_date) {
    throw new StructureError("copy.target_date does not match the structure");
  }
  if (root["edition"] !== structure.edition) {
    throw new StructureError("copy is bound to a different evidence edition; use the current copy template");
  }

  const copy: IssueCopy = {
    schema_version: 1,
    issue: structure.issue,
    target_date: structure.target_date,
    edition: structure.edition,
  };

  const leadSeat = structure.seats.lead[0];
  if (leadSeat !== undefined) {
    if (root["lead"] === undefined) throw new StructureError("structure seats a lead; copy.lead is required");
    copy.lead = copySection(root["lead"], leadSeat, "copy.lead");
  } else if (root["lead"] !== undefined) {
    throw new StructureError("structure seats no lead; copy must not invent one");
  }

  const secondSeat = structure.seats.second[0];
  if (secondSeat !== undefined) {
    if (root["second"] === undefined) throw new StructureError("structure seats a second; copy.second is required");
    copy.second = copySection(root["second"], secondSeat, "copy.second");
  } else if (root["second"] !== undefined) {
    throw new StructureError("structure seats no second; copy must not invent one");
  }

  if (root["briefs"] !== undefined) {
    if (!Array.isArray(root["briefs"])) throw new StructureError("copy.briefs must be an array");
    const allowed = new Set(structure.seats.brief);
    const seen = new Set<string>();
    const briefs: BriefCopy[] = root["briefs"].map((entry, i) => {
      const where = `copy.briefs[${i}]`;
      const rec = record(entry, ["source_id", "title", "paragraph"], where);
      const id = rec["source_id"];
      if (typeof id !== "string" || !allowed.has(id)) {
        throw new StructureError(`${where}.source_id is not a brief seat of this structure`);
      }
      if (seen.has(id)) throw new StructureError(`${where}.source_id is repeated`);
      seen.add(id);
      const title = optionalText(rec["title"], `${where}.title`);
      return {
        source_id: id,
        paragraph: text(rec["paragraph"], `${where}.paragraph`, 1),
        ...(title !== undefined ? { title } : {}),
      };
    });
    copy.briefs = briefs;
  }

  const verbatimSeats = structure.seats.verbatim;
  const rawVerbatim = root["verbatim"];
  if (verbatimSeats.length === 0) {
    if (rawVerbatim !== undefined && (!Array.isArray(rawVerbatim) || rawVerbatim.length > 0)) {
      throw new StructureError("structure seats no verbatim submission; copy must not invent one");
    }
  } else {
    if (!Array.isArray(rawVerbatim)) throw new StructureError("copy.verbatim must list every verbatim seat");
    const seen = new Set<string>();
    const verbatim: VerbatimCopy[] = rawVerbatim.map((entry, i) => {
      const where = `copy.verbatim[${i}]`;
      const rec = record(entry, ["source_id", "kicker", "title"], where);
      const id = rec["source_id"];
      if (typeof id !== "string" || !verbatimSeats.includes(id)) {
        throw new StructureError(`${where}.source_id is not a verbatim seat of this structure`);
      }
      if (seen.has(id)) throw new StructureError(`${where}.source_id is repeated`);
      seen.add(id);
      const kicker = optionalText(rec["kicker"], `${where}.kicker`);
      const title = optionalText(rec["title"], `${where}.title`);
      return {
        source_id: id,
        ...(kicker !== undefined ? { kicker } : {}),
        ...(title !== undefined ? { title } : {}),
      };
    });
    for (const id of verbatimSeats) {
      if (!seen.has(id)) throw new StructureError(`copy.verbatim is missing the seated submission: ${id}`);
    }
    copy.verbatim = verbatim;
  }

  const calendarSeats = structure.seats.calendar;
  const rawCalendar = root["calendar"];
  if (calendarSeats.length === 0) {
    if (rawCalendar !== undefined && (!Array.isArray(rawCalendar) || rawCalendar.length > 0)) {
      throw new StructureError("structure seats no calendar item; copy must not invent one");
    }
  } else {
    if (!Array.isArray(rawCalendar)) throw new StructureError("copy.calendar must list every calendar seat");
    const seen = new Set<string>();
    const calendar: CalendarCopy[] = rawCalendar.map((entry, i) => {
      const where = `copy.calendar[${i}]`;
      const rec = record(entry, ["source_id", "when", "what"], where);
      const id = rec["source_id"];
      if (typeof id !== "string" || !calendarSeats.includes(id)) {
        throw new StructureError(`${where}.source_id is not a calendar seat of this structure`);
      }
      if (seen.has(id)) throw new StructureError(`${where}.source_id is repeated`);
      seen.add(id);
      const when = optionalText(rec["when"], `${where}.when`);
      return {
        source_id: id,
        what: text(rec["what"], `${where}.what`, 1),
        ...(when !== undefined ? { when } : {}),
      };
    });
    for (const id of calendarSeats) {
      if (!seen.has(id)) throw new StructureError(`copy.calendar is missing the seated calendar item: ${id}`);
    }
    copy.calendar = calendar;
  }

  return copy;
}

function styleFromTemplate(templateHtml: string, config: PressConfig, palette: PaletteEntry): string {
  const match = /<style\b[^>]*>([\s\S]*?)<\/style>/iu.exec(templateHtml);
  if (!match) throw new StructureError("template has no <style> block");
  let css = match[1]!;
  const token = (name: string, value: string): void => {
    const re = new RegExp(`(--${name}\\s*:\\s*)[^;]+;`, "u");
    if (!re.test(css)) throw new StructureError(`template stylesheet lacks --${name}`);
    css = css.replace(re, `$1${value};`);
  };
  token("paper", config.design.paper_hex);
  token("accent", palette.accent);
  token("accent-deep", palette.accent_deep);
  token("accent-soft", palette.accent_soft);
  return css;
}

export interface ComposeOptions {
  readonly config: PressConfig;
  readonly evidence: EvidenceBundle;
  readonly structure: IssueStructure;
  readonly copy: unknown;
  readonly priorHtmls?: readonly string[];
  readonly templateHtml?: string;
}

/**
 * Compose the issue HTML from the structure and the writer's typed copy.
 * Markup, links, verbatim submission text, calendar dates, dropcap placement,
 * palette and masthead copy are all owned here, never by the writer.
 */
export function composeIssueHtml(options: ComposeOptions): string {
  const { config, evidence, structure } = options;
  const expected = buildStructure(config, evidence);
  if (JSON.stringify(expected) !== JSON.stringify(structure)) {
    throw new StructureError("structure does not match the frozen evidence; regenerate it with desk");
  }
  const copy = validateCopy(structure, options.copy);

  const zh = config.publication.language.toLowerCase().startsWith("zh");
  const templateHtml = options.templateHtml ?? readFileSync(join(PACKAGE_ROOT, "templates", "issue-starter.html"), "utf8");
  const palette = proposeNextAccent(options.priorHtmls ?? [], config.design);
  if (!palette) throw new StructureError("no unused accent remains in design.palette for this issue");
  const css = styleFromTemplate(templateHtml, config, palette);

  const target = dateOfIsoDate(structure.target_date);
  if (!target) throw new StructureError(`target_date is not an ISO date: ${structure.target_date}`);
  const dateline = zh
    ? `${target.getUTCFullYear()}年${target.getUTCMonth() + 1}月${target.getUTCDate()}日（星期${ZH_WEEKDAYS[target.getUTCDay()]}）`
    : `${structure.target_date} (${EN_WEEKDAYS[target.getUTCDay()]})`;

  const assignments = new Map(structure.assignments.map((a) => [a.source_id, a]));
  const evidenceItems = new Map(evidence.items.map((item) => [item.source_id, item]));
  const members = new Map(config.circle.members.map((m) => [m.id, m]));

  const displayName = (authorId: string): string => members.get(authorId)?.display_name ?? authorId;

  const sourceNote = (item: EvidenceItem): string => {
    const who = displayName(item.author_id);
    const links = (item.links ?? [])
      .map((link) => {
        let label = item.title ?? "";
        if (!label.trim()) {
          try {
            label = new URL(link).hostname;
          } catch {
            label = "link";
          }
        }
        return `<a href="${escapeHtml(link)}">${escapeHtml(label)}</a>`;
      })
      .join(" · ");
    const head = zh
      ? `出處：${escapeHtml(who)}（${escapeHtml(item.kind)}，同意範圍 ${escapeHtml(item.consent_scope)}）`
      : `Source: ${escapeHtml(who)} (${escapeHtml(item.kind)}, scope ${escapeHtml(item.consent_scope)})`;
    return `${head}${links ? ` · ${links}` : ""}.`;
  };

  const paragraphsHtml = (paragraphs: readonly string[], dropcap: boolean): string =>
    paragraphs
      .map((paragraph, i) => `<p${dropcap && i === 0 ? ' class="has-dropcap"' : ""}>${escapeHtml(paragraph)}</p>`)
      .join("\n      ");

  const sections: string[] = [];

  const copySectionHtml = (kind: "lead" | "second", section: CopySection): string => {
    const item = evidenceItems.get(section.source_id);
    if (!item) throw new StructureError(`seated ${kind} source is missing from the evidence`);
    const tag = kind === "lead" ? "article" : "section";
    const kicker = section.kicker.trim()
      ? `\n      <span class="story-kicker">${escapeHtml(section.kicker)}</span>`
      : "";
    return `    <${tag} class="section-block" id="${kind}" data-source-id="${escapeHtml(section.source_id)}">${kicker}
      <h3 class="story-title">${escapeHtml(section.title)}</h3>
      ${paragraphsHtml(section.paragraphs, kind === "lead")}
      <p class="source-note">${sourceNote(item)}</p>
    </${tag}>`;
  };

  if (copy.lead) sections.push(copySectionHtml("lead", copy.lead));
  if (copy.second) sections.push(copySectionHtml("second", copy.second));

  (copy.verbatim ?? []).forEach((entry, i) => {
    const item = evidenceItems.get(entry.source_id);
    const assignment = assignments.get(entry.source_id);
    if (!item || !assignment) throw new StructureError(`verbatim seat ${entry.source_id} has no evidence`);
    const kicker = entry.kicker?.trim() ? entry.kicker : zh ? "鄰居投書" : "Submission";
    const title = entry.title?.trim() ? entry.title : (item.title ?? entry.source_id);
    sections.push(
      `    <section class="section-block" id="submission-${i + 1}" data-source-id="${escapeHtml(entry.source_id)}">
      <span class="story-kicker">${escapeHtml(kicker)}</span>
      <h3 class="story-title">${escapeHtml(title)}</h3>
      <blockquote class="literary-quote" data-verbatim-submission="${escapeHtml(entry.source_id)}">${escapeHtml(item.text)}</blockquote>
      <p class="source-note">${zh
        ? `依${escapeHtml(displayName(item.author_id))}單次投稿同意全文原樣刊出。`
        : `Printed verbatim by ${escapeHtml(displayName(item.author_id))}'s submission consent.`}</p>
    </section>`,
    );
  });

  const briefs = copy.briefs ?? [];
  if (briefs.length > 0) {
    const items = briefs.map((b) => {
      const title = b.title?.trim() ? `<strong>${escapeHtml(b.title)}</strong> — ` : "";
      return `        <li data-source-id="${escapeHtml(b.source_id)}">${title}${escapeHtml(b.paragraph)}</li>`;
    });
    sections.push(
      `    <section class="section-block" id="briefs">
      <span class="section-label">${zh ? "簡訊" : "In Brief"}</span>
      <ul class="clean-list">
${items.join("\n")}
      </ul>
    </section>`,
    );
  }

  const calendar = copy.calendar ?? [];
  if (calendar.length > 0) {
    const items = calendar.map((entry) => {
      const item = evidenceItems.get(entry.source_id);
      if (!item) throw new StructureError(`calendar seat ${entry.source_id} has no evidence`);
      const occurred = item.occurred_at !== undefined ? dateOfIsoDate(item.occurred_at) : null;
      const when = occurred ? formatWhen(occurred, zh, target) : entry.when;
      if (when === undefined || !when.trim()) {
        throw new StructureError(`calendar seat ${entry.source_id} needs a date (occurred_at or copy.when)`);
      }
      return `        <li data-source-id="${escapeHtml(entry.source_id)}"><span class="schedule-time">${escapeHtml(when)}</span> — ${escapeHtml(entry.what)}</li>`;
    });
    sections.push(
      `    <section class="section-block" id="schedule">
      <span class="section-label">${zh ? "騎樓行事曆" : "Upcoming Schedule"}</span>
      <ul class="clean-list">
${items.join("\n")}
      </ul>
    </section>`,
    );
  }

  // Official text is printed whole, so the paper first says in its own words what it is (law required_text_needs_a_plain_sentence).
  const alertsHtml = evidence.alerts
    .map((alert) => {
      const until = alert.validto.trim();
      const plain = zh
        ? `有一則官方通知生效中${until ? `，到 ${until} 為止` : ""}，原文如下：`
        : `An official notice is in force${until ? ` until ${until}` : ""}. It reads:`;
      return `      <p class="weather-note"><strong>${escapeHtml(alert.title)}</strong> — ${escapeHtml(plain)} ${escapeHtml(alert.overview)}</p>`;
    })
    .join("\n");
  sections.push(
    `    <section class="section-block" id="weather">
      <span class="section-label">${zh ? "天氣與警示" : "Weather &amp; Alerts"}</span>
${alertsHtml || `      <p class="weather-note">${zh ? "定格時無本地警報。" : "No active local CAP alerts at freeze time."}</p>`}
    </section>`,
  );

  const prefix = config.publication.issue_prefix ?? (zh ? "第" : "Issue");
  const chip = zh ? `${escapeHtml(prefix)} ${structure.issue} 號・${escapeHtml(palette.name)}` : `${escapeHtml(prefix)} ${structure.issue} · ${escapeHtml(palette.name)}`;
  const pageTitle = zh
    ? `${escapeHtml(config.publication.name)} — 第 ${structure.issue} 號`
    : `${escapeHtml(config.publication.name)} — Issue ${structure.issue}`;
  const footerLine = zh
    ? "虛構示範期號・送出前經 kami-press 閘門本機查核通過。"
    : "Prepared for named keepers under CHARTER.md · Verified before staging.";

  return `<!doctype html>
<html lang="${escapeHtml(config.publication.language)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageTitle}</title>
  <style>${css}</style>
</head>
<body>
  <main class="sheet">
    <header class="masthead">
      <span class="issue-chip">${chip}</span>
      <h1 class="paper-title">${escapeHtml(config.publication.name)}</h1>
      <p class="motto">${escapeHtml(config.publication.motto)}</p>
      <p class="dateline">${escapeHtml(dateline)}</p>
    </header>

${sections.join("\n\n")}

    <footer class="colophon">
      <p class="motto">${escapeHtml(config.publication.motto)}</p>
      <p>${footerLine}</p>
    </footer>
  </main>
</body>
</html>
`;
}
