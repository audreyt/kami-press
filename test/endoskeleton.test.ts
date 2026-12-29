// not Bend: exercise the HTML writer, date reader and CLI with their actual inputs.
import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { verifyIssue } from "../engine/gates";
import { buildStructure, composeIssueHtml, copyTemplate, StructureError, validateCopy } from "../engine/structure";
import { loadPressConfig } from "../engine/workspace";
import { materialOf, seatOf } from "../kernel/press_kernel";
import type { EvidenceBundle, EvidenceItem, IssueStructure } from "../engine/types";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const EN = join(REPO_ROOT, "examples", "elm-street-gazette");

function enBundle(): EvidenceBundle {
  return JSON.parse(readFileSync(join(EN, "evidence", "index.json"), "utf8")) as EvidenceBundle;
}

function enCopy(): {
  schema_version: 1;
  issue: number;
  target_date: string;
  edition: string;
  lead: { source_id: string; kicker: string; title: string; paragraphs: string[] };
  second: { source_id: string; kicker: string; title: string; paragraphs: string[] };
  verbatim: { source_id: string; kicker?: string; title?: string }[];
  briefs?: unknown[];
  calendar?: unknown[];
} {
  return JSON.parse(readFileSync(join(EN, "copy.json"), "utf8")) as ReturnType<typeof enCopy>;
}

function item(extra: Partial<EvidenceItem> & { source_id: string; author_id: string; kind: EvidenceItem["kind"] }): EvidenceItem {
  return {
    source_id: extra.source_id,
    author_id: extra.author_id,
    kind: extra.kind,
    arrived_at_ms: extra.arrived_at_ms ?? 1796000000000,
    consent_scope: extra.consent_scope ?? "garden",
    fresh: extra.fresh ?? true,
    printable: extra.printable ?? true,
    verbatim_submission: extra.verbatim_submission ?? false,
    text: extra.text ?? "A short note from the porch.",
    ...(extra.title !== undefined ? { title: extra.title } : {}),
    ...(extra.occurred_at !== undefined ? { occurred_at: extra.occurred_at } : {}),
    ...(extra.links !== undefined ? { links: extra.links } : {}),
  };
}

function bundle(items: EvidenceItem[]): EvidenceBundle {
  return {
    schema_version: 1,
    issue: 1,
    target_date: "2026-12-01",
    cutoff_ms: 0,
    frozen_at: "2026-12-01T00:00:00.000Z",
    items,
    alerts: [],
  };
}

describe("endoskeletal desk rules in the Bend kernel", () => {
  test("consent and freshness hold material before kind", () => {
    expect(materialOf("message", false, true, false)).toBe("hold");
    expect(materialOf("message", true, false, false)).toBe("hold");
    expect(materialOf("message", true, true, false)).toBe("copy");
    expect(materialOf("public-post", true, true, false)).toBe("copy");
    expect(materialOf("calendar", true, true, false)).toBe("calendar");
    expect(materialOf("submission", true, true, true)).toBe("verbatim");
    expect(materialOf("message", true, true, true)).toBe("verbatim");
    expect(materialOf("unknown-kind", true, true, false)).toBe("hold");
  });

  test("the first two copy items open lead then second; later copy is brief; other materials keep their seats", () => {
    expect(seatOf("copy", 0)).toBe("lead");
    expect(seatOf("copy", 1)).toBe("second");
    expect(seatOf("copy", 2)).toBe("brief");
    expect(seatOf("copy", 9)).toBe("brief");
    expect(seatOf("verbatim", 0)).toBe("verbatim");
    expect(seatOf("calendar", 5)).toBe("calendar");
    expect(seatOf("hold", 0)).toBe("hold");
    expect(seatOf("not-a-material", 0)).toBe("hold");
  });
});

describe("structure built from frozen evidence before copy exists", () => {
  const config = loadPressConfig(EN);

  test("the Elm Street bundle seats lead, second and verbatim, and declares its gaps", () => {
    const structure = buildStructure(config, enBundle());
    expect(structure.seats).toEqual({
      lead: ["elm-20261201-garden"],
      second: ["elm-20261201-pantry"],
      brief: [],
      verbatim: ["elm-20261201-poem"],
      calendar: [],
    });
    expect(structure.held).toEqual([]);
    expect(structure.gaps).toEqual(["no-brief", "no-calendar"]);
  });

  test("held sources never take a seat; a sparse day declares the missing lead instead of inventing one", () => {
    const structure = buildStructure(
      config,
      bundle([
        item({ source_id: "stale-note", author_id: "mele", kind: "message", fresh: false }),
        item({ source_id: "private-note", author_id: "mele", kind: "message", printable: false }),
        item({ source_id: "verse-1", author_id: "ruth", kind: "submission", verbatim_submission: true, text: "Frost on the rail." }),
        item({ source_id: "event-1", author_id: "dev", kind: "calendar", occurred_at: "2026-12-05T14:00:00Z" }),
      ]),
    );
    expect(structure.seats.lead).toEqual([]);
    expect(structure.seats.second).toEqual([]);
    expect(structure.seats.verbatim).toEqual(["verse-1"]);
    expect(structure.seats.calendar).toEqual(["event-1"]);
    expect(structure.held.map((h) => [h.source_id, h.reason])).toEqual([
      ["stale-note", "stale"],
      ["private-note", "unprintable"],
    ]);
    expect(structure.gaps).toContain("no-lead");
    expect(structure.gaps).toContain("no-second");
  });

  test("the structure and its edition digest are deterministic", () => {
    const a = buildStructure(config, enBundle());
    const b = buildStructure(config, structuredClone(enBundle()));
    expect(a.edition).toBe(b.edition);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(copyTemplate(a).edition).toBe(a.edition);
  });
});

describe("controller composition from plain-text copy", () => {
  const config = loadPressConfig(EN);
  const evidence = enBundle();
  const structure = buildStructure(config, evidence);

  test("composes the Elm Street issue and passes every gate, including structure binding", () => {
    const html = composeIssueHtml({ config, evidence, structure, copy: enCopy() });
    const report = verifyIssue({ issueHtml: html, config, evidence, structure });
    expect(report.failures).toEqual([]);
    expect(report.mayShip).toBe(true);
    expect(html.match(/class="has-dropcap"/gu)?.length).toBe(1);
    expect(html).toContain('data-verbatim-submission="elm-20261201-poem"');
    expect(html).toContain('href="https://example.org/elm-street/pantry-winter-hours"');
    expect(html).toContain("Frost on the porch rail / waits until the kettle hums / then turns into mist.");
  });

  test("writer markup is escaped, and verbatim text comes from evidence, not the writer", () => {
    const copy = enCopy();
    copy.lead.title = "Hello <script>alert(1)</script>";
    copy.lead.paragraphs = ["<b>bold</b> plain claim"];
    const html = composeIssueHtml({ config, evidence, structure, copy });
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<b>bold</b>");
    const tampered = enCopy();
    (tampered.verbatim[0] as Record<string, unknown>)["text"] = "rewritten verse";
    expect(() => composeIssueHtml({ config, evidence, structure, copy: tampered })).toThrow(StructureError);
  });

  test("refuses stale copy, unseated sources, altered source binding and a missing verbatim seat", () => {
    expect(() =>
      composeIssueHtml({ config, evidence, structure, copy: { ...enCopy(), edition: "0".repeat(64) } }),
    ).toThrow(/different evidence edition/);

    const wrongLead = enCopy();
    wrongLead.lead.source_id = "elm-20261201-pantry";
    expect(() => composeIssueHtml({ config, evidence, structure, copy: wrongLead })).toThrow(/seated source/);

    const extraBrief = enCopy();
    extraBrief.briefs = [{ source_id: "made-up", paragraph: "x" }];
    expect(() => composeIssueHtml({ config, evidence, structure, copy: extraBrief })).toThrow(/not a brief seat/);

    const missingVerse = enCopy();
    missingVerse.verbatim = [];
    expect(() => composeIssueHtml({ config, evidence, structure, copy: missingVerse })).toThrow(/missing the seated submission/);

    const edited = enBundle();
    edited.items[0]!.text += " Updated on the board.";
    expect(() => composeIssueHtml({ config, evidence: edited, structure, copy: enCopy() })).toThrow(
      /does not match the frozen evidence/,
    );
  });

  test("a sparse day has no lead seat and copy cannot invent one; a valid sparse copy still verifies", () => {
    const sparse = bundle([
      item({ source_id: "verse-1", author_id: "ruth", kind: "submission", verbatim_submission: true, text: "Frost on the rail." }),
    ]);
    const s = buildStructure(config, sparse);
    expect(s.seats.lead).toEqual([]);
    const invented = {
      schema_version: 1 as const,
      issue: 1,
      target_date: "2026-12-01",
      edition: s.edition,
      lead: { source_id: "verse-1", kicker: "", title: "A Lead", paragraphs: ["Invented."] },
    };
    expect(() => composeIssueHtml({ config, evidence: sparse, structure: s, copy: invented })).toThrow(/seats no lead/);

    const sparseCopy = {
      schema_version: 1 as const,
      issue: 1,
      target_date: "2026-12-01",
      edition: s.edition,
      verbatim: [{ source_id: "verse-1" }],
    };
    const html = composeIssueHtml({ config, evidence: sparse, structure: s, copy: sparseCopy });
    expect(html).not.toContain('id="lead"');
    const report = verifyIssue({ issueHtml: html, config, evidence: sparse, structure: s });
    expect(report.failures).toEqual([]);
    expect(report.mayShip).toBe(true);
  });

  test("an ungrounded quotation is refused by the provenance gate even when composition succeeds", () => {
    const copy = enCopy();
    copy.lead.paragraphs = ['Mele wrote "Watering happens on Sundays at noon." on the wall.'];
    const html = composeIssueHtml({ config, evidence, structure, copy });
    const report = verifyIssue({ issueHtml: html, config, evidence, structure });
    expect(report.mayShip).toBe(false);
    expect(report.failures.some((f) => /quote/iu.test(f))).toBe(true);
  });

  test("structure binding refuses a fabricated lead or verbatim id in hand-authored HTML", () => {
    const html = readFileSync(join(EN, "issue-001.html"), "utf8");
    expect(verifyIssue({ issueHtml: html, config, evidence, structure }).mayShip).toBe(true);
    const renamed = html.replace('id="lead"', 'id="opening"');
    const leadReport = verifyIssue({ issueHtml: renamed, config, evidence, structure });
    expect(leadReport.failures.some((f) => f.includes("structure seats a lead"))).toBe(true);
    const swapped = html.replace('data-verbatim-submission="elm-20261201-poem"', 'data-verbatim-submission="elm-20261201-garden"');
    const verseReport = verifyIssue({ issueHtml: swapped, config, evidence, structure });
    expect(verseReport.mayShip).toBe(false);
    expect(verseReport.failures.some((f) => f.includes("not seated by this issue's structure"))).toBe(true);
  });

  test("a calendar seat renders a weekday label that passes the calendar gate", () => {
    const calendarEvidence = bundle([
      item({ source_id: "garden-note", author_id: "mele", kind: "message", text: "Watering moves to Saturday morning." }),
      item({
        source_id: "event-1",
        author_id: "dev",
        kind: "calendar",
        occurred_at: "2026-12-05T14:00:00Z",
        text: "Pantry open 09:00 to 13:00.",
      }),
    ]);
    const s = buildStructure(config, calendarEvidence);
    expect(s.seats.lead).toEqual(["garden-note"]);
    expect(s.seats.calendar).toEqual(["event-1"]);
    const copy = {
      schema_version: 1,
      issue: 1,
      target_date: "2026-12-01",
      edition: s.edition,
      lead: { source_id: "garden-note", kicker: "Garden", title: "Watering moves earlier", paragraphs: ["Watering moves to Saturday morning."] },
      calendar: [{ source_id: "event-1", what: "Pantry open 09:00 to 13:00." }],
    };
    const html = composeIssueHtml({ config, evidence: calendarEvidence, structure: s, copy });
    expect(html).toContain('<span class="schedule-time">2026-12-05 (Saturday)</span>');
    const report = verifyIssue({ issueHtml: html, config, evidence: calendarEvidence, structure: s });
    expect(report.failures).toEqual([]);
    expect(report.mayShip).toBe(true);
  });

  // not Bend: pass public dates through the HTML writer and its calendar reader.
  test("the Chinese calendar keeps the event year across the New Year", () => {
    const zh = loadPressConfig(`${EN}-zh-tw`);
    for (const [iso, label, wrong] of [
      ["2026-12-31", "12月31日（星期四）", "12月31日（星期五）"],
      ["2027-01-01", "1月1日（星期五）", "1月1日（星期四）"],
      ["2027-02-01", "2027年2月1日（星期一）", "2027年2月1日（星期日）"],
      ["2028-02-29", "2028年2月29日（星期二）", "2028年2月29日（星期三）"],
    ] as const) {
      const evidence = bundle([
        item({ source_id: "garden", author_id: "mele", kind: "message" }),
        item({ source_id: "meeting", author_id: "dev", kind: "calendar", occurred_at: `${iso}T10:00:00+08:00` }),
      ]);
      const structure = buildStructure(zh, evidence);
      const copy = {
        schema_version: 1, issue: 1, target_date: evidence.target_date, edition: structure.edition,
        lead: { source_id: "garden", kicker: "菜園", title: "輪值表", paragraphs: ["新輪值表已貼出。"] },
        calendar: [{ source_id: "meeting", what: "開會" }],
      };
      const issueHtml = composeIssueHtml({ config: zh, evidence, structure, copy });
      expect(issueHtml).toContain(`<span class="schedule-time">${label}</span>`);
      const check = (html: string) => verifyIssue({ issueHtml: html, config: zh, evidence, structure });
      expect(check(issueHtml).failures).toEqual([]);
      expect(check(issueHtml.replace(label, wrong)).failures.join(" ")).toContain("weekday mismatch");
    }
  });

  test("validateCopy rejects unknown fields from a template that has drifted", () => {
    const copy = enCopy();
    (copy.lead as Record<string, unknown>)["html"] = "<p>raw</p>";
    expect(() => validateCopy(structure, copy)).toThrow(StructureError);
  });

  test("a second issue rotates to the next palette accent and still verifies", () => {
    const second = structuredClone(evidence);
    second.issue = 2;
    second.previous_issue = 1;
    second.previous_articles = ["Morning Watering Moves Earlier for Winter Sun", "Saturday Pantry Hours Run Through February"];
    const s2 = buildStructure(config, second);
    const first = composeIssueHtml({ config, evidence, structure, copy: enCopy() });
    const c2 = enCopy();
    c2.issue = 2;
    c2.edition = s2.edition;
    const html2 = composeIssueHtml({ config, evidence: second, structure: s2, copy: c2, priorHtmls: [first] });
    expect(html2).toContain("--accent: #24477A;");
    const report = verifyIssue({ issueHtml: html2, config, evidence: second, priorHtmls: [first], structure: s2 });
    expect(report.failures).toEqual([]);
    expect(report.mayShip).toBe(true);
  });
});

describe("CLI desk → copy → compose → verify flow", () => {
  test("collect, desk, compose and verify run on an isolated copy of the example workspace", () => {
    const tmp = mkdtempSync(join(tmpdir(), "kami-press-endo-"));
    try {
      cpSync(EN, tmp, { recursive: true });
      rmSync(join(tmp, "runs"), { recursive: true, force: true });
      rmSync(join(tmp, ".scheduled"), { recursive: true, force: true });
      const cli = join(REPO_ROOT, "cli", "kami-press.ts");
      const run = (...args: string[]) =>
        Bun.spawnSync([process.execPath, cli, ...args], { stdout: "pipe", stderr: "pipe" });

      expect(run("collect", tmp, "--target", "2026-12-01", "--run", "r1").exitCode).toBe(0);
      expect(run("desk", tmp, "--run", "r1").exitCode).toBe(0);

      const structure = JSON.parse(
        readFileSync(join(tmp, "runs", "r1", "desk", "structure.json"), "utf8"),
      ) as IssueStructure;
      expect(structure.seats.lead).toEqual(["elm-20261201-garden"]);
      expect(structure.seats.verbatim).toEqual(["elm-20261201-poem"]);
      const template = JSON.parse(
        readFileSync(join(tmp, "runs", "r1", "desk", "copy.template.json"), "utf8"),
      ) as { edition: string; lead: { title: string } };
      expect(template.edition).toBe(structure.edition);
      expect(template.lead.title).toBe("");

      const composed = run("compose", tmp, "--run", "r1", "--copy", join(tmp, "copy.json"));
      expect(composed.exitCode).toBe(0);
      const out = JSON.parse(composed.stdout.toString("utf8")) as { ok: boolean; draftPath: string; mayShip: boolean };
      expect(out.ok).toBe(true);
      expect(out.mayShip).toBe(true);
      expect(out.draftPath).toBe(join(tmp, "runs", "r1", "desk", "issue-001.html"));

      const verified = run("verify", tmp, out.draftPath, "--run", "r1");
      expect(verified.exitCode).toBe(0);
      const text = verified.stdout.toString("utf8");
      expect(text).toContain("issue matches its endoskeletal structure");
      expect(text).toContain("mayShip=true");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
