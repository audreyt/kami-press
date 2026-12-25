import { describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { deskCheck, deskRound, settleDesk, type DeskTry } from "../engine/desk_check";
import { buildStructure, composeIssueHtml, copyTemplate } from "../engine/structure";
import type { EvidenceBundle, EvidenceItem, IssueCopy, PressConfig } from "../engine/types";
import { loadPressConfig } from "../engine/workspace";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const EN = join(REPO_ROOT, "examples", "elm-street-gazette");
const ZH = join(REPO_ROOT, "examples", "elm-street-gazette-zh-tw");

const DOOR = "The greenhouse door still does not shut. Mele wedged it with a brick and the carpenter comes on Friday.";
const LOAF = "First loaf of bread out of the porch oven, and only one side is burnt.";

function item(source_id: string, author_id: string, kind: EvidenceItem["kind"], text: string, extra: Partial<EvidenceItem> = {}): EvidenceItem {
  return {
    source_id, author_id, kind, text,
    arrived_at_ms: 1796000000000,
    consent_scope: "garden",
    fresh: true,
    printable: true,
    verbatim_submission: false,
    ...extra,
  };
}

function bundle(items: EvidenceItem[], alerts: EvidenceBundle["alerts"] = []): EvidenceBundle {
  return { schema_version: 1, issue: 1, target_date: "2026-12-01", cutoff_ms: 0, frozen_at: "2026-12-01T00:00:00.000Z", items, alerts };
}

/** Compose a page from the seats, with the words this test gives for each source, and judge it. */
function judge(evidence: EvidenceBundle, words: Record<string, string>, config: PressConfig = loadPressConfig(EN)) {
  const structure = buildStructure(config, evidence);
  const copy: IssueCopy = copyTemplate(structure);
  for (const story of [copy.lead, copy.second]) {
    if (story) Object.assign(story, { title: "A title", paragraphs: [words[story.source_id] ?? "Nothing more to say."] });
  }
  if (copy.briefs) copy.briefs = copy.briefs.filter((b) => words[b.source_id]).map((b) => ({ ...b, paragraph: words[b.source_id]! }));
  return deskCheck(composeIssueHtml({ config, evidence, structure, copy }), config, evidence);
}

const fixes = Array.from({ length: 8 }, (_, i) =>
  item(`fix-${i}`, "dev", "activity", `Change ${i} to the seed-swap site.`, { act: "wrote" }));

describe("a paper is edited, not logged", () => {
  const evidence = bundle([...fixes, item("door", "mele", "message", DOOR), item("loaf", "ruth", "message", LOAF)]);

  test("a change to a program takes no seat before the circle's own news, whatever arrived first", () => {
    const { seats } = buildStructure(loadPressConfig(EN), evidence);
    expect(seats.lead).toEqual(["door"]);
    expect(seats.second).toEqual(["loaf"]);
  });

  test("a log is refused, and the same sources edited are released", () => {
    const log = judge(evidence, {
      door: DOOR,
      loaf: LOAF,
      ...Object.fromEntries(fixes.map((f, i) => [f.source_id, `Tuesday at 13:${10 + i}, Dev Anand changed part ${i} of the seed-swap site.`])),
    });
    expect(log.reasons).toEqual(["TooManyPrograms", "ClockChain"]);
    expect(log.lines[0]).toContain("8 short items are changes to programs, and at most 5 may be");

    const edited = judge(evidence, { door: DOOR, loaf: LOAF, "fix-0": "Dev Anand changed the sign-up form so that two people can share a bed." });
    expect(edited.reasons).toEqual([]);
    expect(edited.verdict).toBe("release");
  });

  test("a Mandarin log is refused in Mandarin", () => {
    const config = loadPressConfig(ZH);
    const [first, second] = config.circle.members;
    const log = judge(bundle([
      item("door", first!.id, "message", "溫室的門還是關不上，木匠星期五來。"),
      item("loaf", first!.id, "message", "第一個麵包出爐，只焦了一邊。"),
      ...fixes.map((f) => ({ ...f, author_id: second!.id })),
    ]), {
      door: "溫室的門還是關不上，木匠星期五來。",
      loaf: "第一個麵包出爐，只焦了一邊。",
      ...Object.fromEntries(fixes.map((f, i) => [f.source_id, `星期二下午三點${i + 1}分，${second!.display_name}改了種子交換網站的第 ${i} 處。`])),
    }, config);
    expect(log.reasons).toEqual(["TooManyPrograms", "ClockChain"]);
    expect(log.lines[0]).toBe("簡訊裡有 8 則程式改動，最多 5 則。合併，或不登。");
  });

  test("a small story stays small, and a story is not a timetable", () => {
    const short = bundle([item("lunch", "ruth", "message", "Lunch on Friday, reading group on Sunday.")]);
    const long = "On Friday there is lunch, and the whole street is looking forward to it with real warmth. ".repeat(9);
    expect(judge(short, { lunch: long }).reasons).toEqual(["Padded"]);
    expect(judge(short, { lunch: "Lunch is on Friday and the reading group on Sunday." }).reasons).toEqual([]);

    const door = bundle([item("door", "mele", "message", DOOR)]);
    expect(judge(door, { door: "Mele wrote at 6:13. Ruth answered at 8:08. Dev followed two minutes later." }).reasons).toEqual(["ClockChain"]);
    expect(judge(door, { door: "The pantry opens at 9:00. The door was wedged at 6:13. The carpenter arrives at 14:30." }).reasons).toEqual([]);
  });

  test("an official notice stands behind a sentence of the paper's own", () => {
    const alert = { code: "RAIN", title: "Heavy rain", issued: "2026-12-01", validto: "2026-12-02", overview: "Heavy rain is likely on the coast.", severity_tiers: [] };
    const evidence = bundle([item("door", "mele", "message", DOOR)], [alert]);
    const config = loadPressConfig(EN);
    const structure = buildStructure(config, evidence);
    const copy = copyTemplate(structure);
    Object.assign(copy.lead!, { title: "The door", paragraphs: [DOOR] });
    const html = composeIssueHtml({ config, evidence, structure, copy });
    expect(deskCheck(html, config, evidence).reasons).toEqual([]);
    const bare = html.replace("An official notice is in force until 2026-12-02. It reads: ", "");
    expect(bare).not.toBe(html);
    expect(deskCheck(bare, config, evidence).reasons).toEqual(["NoPlainSentence"]);
  });
});

describe("who did it, and who is whose", () => {
  const told = "Dev Anand fixed the way the catalogue cuts long titles.";
  const page = (records: EvidenceItem[]) =>
    judge(bundle([item("door", "mele", "message", DOOR), item("loaf", "ruth", "message", LOAF), ...records]), { door: DOOR, loaf: LOAF, titles: told });

  test("to bring a branch up to date is not to write what it carries", () => {
    expect(page([item("titles", "dev", "activity", "Cut long titles.", { act: "wrote" })]).reasons).toEqual([]);
    expect(page([item("titles", "dev", "activity", "Cut long titles.", { act: "moved" })]).reasons).toEqual(["Misattributed"]);
    expect(page([item("titles", "dev", "activity", "Cut long titles.", { act: "merged" })]).reasons).toEqual(["Misattributed"]);
  });

  test("the maker named by the record is the one credited", () => {
    expect(page([item("titles", "mele", "activity", "Cut long titles.", { act: "wrote" })]).reasons).toEqual(["Miscredit", "Misattributed"]);
  });

  test("a record that does not say what was done is not judged", () => {
    expect(page([item("titles", "dev", "activity", "Cut long titles.")]).reasons).toEqual([]);
  });

  test("a word for a relation needs the circle's record or a source", () => {
    const words = "Mele Tupou and Dev Anand, brother and sister, wedged the door with a brick.";
    const evidence = bundle([item("door", "mele", "message", DOOR)]);
    const config = (relations?: PressConfig["circle"]["relations"]): PressConfig => {
      const base = loadPressConfig(EN);
      return { ...base, circle: { ...base.circle, ...(relations ? { relations } : {}) } };
    };
    expect(judge(evidence, { door: words }, config()).reasons).toEqual([]);
    expect(judge(evidence, { door: words }, config([])).reasons).toEqual(["Relation"]);
    expect(judge(evidence, { door: words }, config([{ members: ["mele", "ruth"], words: ["brother and sister"] }])).reasons).toEqual(["Relation"]);
    expect(judge(evidence, { door: words }, config([{ members: ["mele", "dev"], words: ["brother and sister"] }])).reasons).toEqual([]);
  });
});

describe("which version goes out", () => {
  const version = (safe: boolean, ...reasons: DeskTry["reasons"]): DeskTry => ({ sha256: crypto.randomUUID(), safe, reasons });

  test("a refused version goes back twice; then the lightest goes out with its faults named", () => {
    const tries = [version(true, "ClockChain")];
    expect(deskRound(tries)).toEqual({ went: "returned", sent: 0 });
    tries.push(version(true, "ClockChain", "TooManyPrograms"));
    expect(deskRound(tries)).toEqual({ went: "returned", sent: 0 });
    tries.push(version(true, "Relation"));
    expect(deskRound(tries)).toEqual({ went: "earlier", sent: 0 });
    expect(settleDesk(tries)).toEqual({ sent: 0, marked: true });
  });

  test("a released version goes out at once", () => {
    expect(deskRound([version(true, "ClockChain"), version(true)])).toEqual({ went: "stands", sent: 1 });
  });

  test("a version that another gate refuses is never sent and uses no try", () => {
    const tries = [version(false, "ClockChain"), version(false), version(false, "Padded")];
    expect(deskRound(tries)).toEqual({ went: "advice", sent: null });
    expect(deskRound([...tries, version(true, "Padded")])).toEqual({ went: "returned", sent: 3 });
  });
});

test("compose returns a log to the writer, names the version that goes out, and never holds the paper back for style", () => {
  const home = mkdtempSync(join(tmpdir(), "kami-press-desk-"));
  try {
    cpSync(EN, home, { recursive: true, filter: (src) => !src.endsWith("runs") });
    for (let i = 0; i < 6; i += 1) {
      writeFileSync(join(home, "inbox", `1${i}-fix.md`),
        `---\nsource_id: fix-${i}\nauthor_id: dev\nkind: activity\nact: wrote\nconsent_scope: hours\narrived_at: 2026-11-30T17:0${i}:00Z\n---\nChange ${i} to the seed-swap site.\n`);
    }
    const cli = (...args: string[]) => {
      const run = Bun.spawnSync([process.execPath, join(REPO_ROOT, "cli", "kami-press.ts"), ...args], { stdout: "pipe", stderr: "pipe" });
      return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
    };
    expect(cli("collect", home, "--target", "2026-12-01", "--run", "r1").code).toBe(0);
    expect(cli("desk", home, "--run", "r1").code).toBe(0);
    const desk = join(home, "runs", "r1", "desk");
    expect(readFileSync(join(desk, "TASK.md"), "utf8")).toContain("## Edit, do not log");

    const write = (briefs: string[]) => {
      const copy = JSON.parse(readFileSync(join(desk, "copy.template.json"), "utf8")) as IssueCopy;
      Object.assign(copy.lead!, { title: "Watering moves earlier", paragraphs: ["Watering moves to an earlier hour on Saturdays."] });
      Object.assign(copy.second!, { title: "The pantry in winter", paragraphs: ["The pantry keeps its Saturday hours through February."] });
      copy.briefs = briefs.map((paragraph, i) => ({ source_id: `fix-${i}`, paragraph }));
      writeFileSync(join(desk, "copy.json"), JSON.stringify(copy));
      const run = cli("compose", home, "--run", "r1");
      expect(run.err).toBe("");
      return { code: run.code, ...(JSON.parse(run.out) as { mayShip: boolean; failures: string[]; desk_check: { went: string; lines: string[]; goesOut: string } }) };
    };
    const log = (word: string) => Array.from({ length: 6 }, (_, i) => `Monday at 17:0${i}, Dev Anand ${word} part ${i} of the seed-swap site.`);

    const first = write(log("changed"));
    expect(first.failures).toEqual([]);
    expect([first.code, first.desk_check.went]).toEqual([1, "returned"]);
    expect(first.desk_check.lines).toHaveLength(2);
    // The same page again is no new try.
    expect(write(log("changed")).desk_check.went).toBe("returned");
    expect(write(log("rewrote")).desk_check.went).toBe("returned");
    const third = write(log("corrected"));
    expect([third.code, third.desk_check.went, third.desk_check.goesOut]).toEqual([0, "stands", join(desk, "versions", "3.html")]);

    // That round is over. A page handed in later opens a new one.
    const edited = write(["Dev Anand changed the sign-up form so that two people can share a bed."]);
    expect([edited.code, edited.desk_check.went, edited.desk_check.goesOut]).toEqual([0, "stands", join(desk, "versions", "4.html")]);
    const verify = cli("verify", home, join(desk, "versions", "3.html"), "--run", "r1");
    expect(verify.code).toBe(0);
    expect(verify.out).toContain("DESK  6 short items are changes to programs");
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});
