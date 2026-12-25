/**
 * desk_check.ts — is this paper edited, or only logged?
 *
 * The reader takes facts from the finished page, the frozen evidence and the
 * circle's own record. It uses no model and no network, and the writer reports
 * nothing. The Bend kernel (kernel/desk-check) judges the facts and says which
 * of the writer's versions goes out. A refusal returns to the writer as plain
 * lines. It never costs the readers their paper: once one version has passed
 * every other gate, exactly one goes out.
 *
 * The reader understands English and Mandarin pages and reads by form. It can
 * misread a correct sentence; the price is one more round for the writer.
 */
import kernel from "../kernel/desk-check/kernel.generated.mjs";
import type { ActName, BendList, ReasonName, SortName } from "../kernel/desk-check/kernel.generated.mjs";
import { decodeEntities, stripMachinery } from "./html_utils";
import type { DeskLimits, EvidenceBundle, EvidenceItem, EvidenceKind, PressConfig } from "./types";

export interface DeskItem {
  who: number;
  kind: SortName;
  clock: boolean;
  chars: number;
  sourced: boolean;
  label: string;
}
export interface DeskNotice {
  quoted: number;
  whole: boolean;
  plain: boolean;
}
export interface DeskStory {
  name: "lead" | "second";
  told: number;
  source: number;
  retold: number;
  clocks: number;
}
export interface DeskDeed {
  who: number;
  act: ActName;
}
export interface DeskTelling {
  who: number;
  act: ActName;
  records: DeskDeed[];
  label: string;
}
export interface DeskFacts {
  lead: SortName;
  news: number;
  items: DeskItem[];
  notices: DeskNotice[];
  twice: string[];
  stray: string[];
  miscredit: string[];
  relation: string[];
  stories: DeskStory[];
  tellings: DeskTelling[];
}
export interface DeskJudgement {
  verdict: "release" | "refuse";
  reasons: ReasonName[];
  /** One plain sentence for the writer per reason. */
  lines: string[];
  facts: DeskFacts;
}
/** One version the writer handed in. safe: every other gate passed, so it could be sent. */
export interface DeskTry {
  sha256: string;
  safe: boolean;
  reasons: ReasonName[];
}

export const DESK_TRIES = 2;

/** Round example numbers, as in kernel/desk-check/papers.bend. Measure your own issues and set `desk_check.limits`. */
const MANDARIN: DeskLimits = {
  programs: 5, program_chars: 500, chain: 4, quote: 40, twice: 1, stretch: 5, small: 200, again: 3, times: 2,
};
/** The same amounts in English, which needs about three letters where Mandarin needs one character. */
const ENGLISH: DeskLimits = { ...MANDARIN, program_chars: 1500, quote: 120, small: 600 };

export function deskLimits(config: PressConfig): DeskLimits {
  const base = isMandarin(config) ? MANDARIN : ENGLISH;
  return { ...base, ...config.desk_check?.limits };
}

const isMandarin = (config: PressConfig): boolean => config.publication.language.toLowerCase().startsWith("zh");

const SORT: Record<EvidenceKind, SortName> = {
  message: "Household",
  submission: "Household",
  calendar: "Household",
  "public-post": "Work",
  activity: "Program",
  news: "Season",
};
const ACT: Record<NonNullable<EvidenceItem["act"]>, ActName> = {
  wrote: "Wrote",
  opened: "Opened",
  merged: "Merged",
  spoke: "Spoke",
  moved: "Moved",
};

const NUMERAL = "[零〇一二三四五六七八九十兩\\d]";
const EN_DAY = "(?:mon|tues|wednes|thurs|fri|satur|sun)day";
const OPENS_WITH_CLOCK = new RegExp(
  `^(?:(?:on\\s+)?${EN_DAY},?\\s+)?(?:(?:morning|afternoon|evening)\\s+)?(?:at\\s+)?\\d{1,2}[:.]\\d{2}\\b`
    + `|^(?:(?:週|星期)[一二三四五六日天])?(?:凌晨|清晨|早上|上午|中午|下午|傍晚|晚上|深夜)?(?:\\d{1,2}[:：]\\d{2}|${NUMERAL}+[時點])`,
  "iu",
);
const CLOCK_TIME = new RegExp(
  `\\b\\d{1,2}[:.]\\d{2}(?:\\s*[ap]\\.?m\\.?)?|\\b(?:a|an|one|two|three|four|five|ten|\\d+)\\s+(?:minutes?|hours?)\\s+(?:later|after|before|earlier)\\b`
    + `|${NUMERAL}+[時點](?:${NUMERAL}+分|半|整)|(?:隔|過了?)?${NUMERAL}+(?:分鐘|小時)(?:後|前)`,
  "giu",
);
// Where a sentence says when something begins or ends, the time is the news and is not counted.
const APPOINTED =
  /\b(?:opens?|begins?|starts?|closes?|ends?|leaves?|arrives?|runs?|until|from)\b|開始|開幕|開演|開放|集合|出發|抵達|起飛|截止|舉行|上課|開會|報到|開門|營業/iu;
const DAY_NAME = new RegExp(`\\b${EN_DAY}\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|(?:週|星期)[一二三四五六日天]|${NUMERAL}+月${NUMERAL}+[日號]`, "giu");

/** What a verb says was done. A deed that is asked for, awaited or only possible is not told as done. */
const TOLD: ReadonlyArray<readonly [RegExp, ActName]> = [
  [/\b(?:wrote|written|fixed|built|made|added|repaired|rewrote|changed|corrected|designed)\b|寫了|寫好|補上|加上|做了|做好|修好|修正|修復|改了|改好|改成|重寫/giu, "Wrote"],
  [/\b(?:proposed|opened|submitted|suggested|reported)\b|提議|提出|送出/giu, "Opened"],
  [/\bmerged\b|併入|合併了/giu, "Merged"],
];
const NOT_DONE = /\b(?:will|would|could|should|may|might|to be|asked?|hopes?|plans?|if|not|been|was|were)\s*$|(?:請|等|待|未|沒|若|如果|希望|建議|將|打算|準備|可以|需要|想|要|由|獲|被)$/iu;

/** Words that say how two persons are related. */
const RELATION_WORDS = [
  "brother and sister", "brother-and-sister", "brothers", "sisters", "siblings", "husband and wife", "couple", "newlyweds",
  "father and son", "father and daughter", "mother and son", "mother and daughter", "cousins", "old friends", "best friends",
  "兄妹", "姐弟", "姊弟", "兄弟", "姐妹", "姊妹", "手足", "夫妻", "夫婦", "伉儷", "母女", "母子", "父女", "父子", "祖孫", "婆媳", "老友", "好友", "摯友",
];

interface Unit {
  name: "lead" | "second" | "brief" | "submission" | "schedule";
  html: string;
  label: string;
  cited: EvidenceItem[];
}

const flat = (text: string): string => text.replace(/\s+/gu, "");
const size = (text: string): number => [...flat(text)].length;
const readable = (html: string): string =>
  decodeEntities(stripMachinery(html).replace(/<[^>]+>/gu, " ")).replace(/\s+/gu, " ").trim();
const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(`\\b${name}=["']([^"']+)["']`, "iu").exec(tag)?.[1];

function sectionHtml(html: string, id: string): string {
  return new RegExp(`<(section|article)\\b[^>]*\\bid=["']${id}["'][^>]*>[\\s\\S]*?</\\1\\s*>`, "iu").exec(html)?.[0] ?? "";
}

/** The body of a story as printed, without its kicker, title and source note. */
function storyHtml(html: string): string {
  return html
    .replace(/<h[1-6]\b[\s\S]*?<\/h[1-6]\s*>/giu, " ")
    .replace(/<(p|span|div)\b[^>]*\bclass=["'][^"']*(?:story-kicker|section-label|source-note)[^"']*["'][^>]*>[\s\S]*?<\/\1\s*>/giu, " ");
}

/** The paper's own words: quoted speech, titles of works and text printed verbatim are somebody else's. */
function ownWords(html: string): string {
  return readable(html.replace(/<(blockquote|q)\b[\s\S]*?<\/\1\s*>/giu, " … ")).replace(
    /「[^」]*」|〈[^〉]*〉|《[^》]*》|“[^”]*”|"[^"\n]*"/gu,
    " … ",
  );
}

const sentences = (text: string): string[] => text.split(/[。！？；]|[.!?;](?=\s|$)/u).filter((s) => s.trim() !== "");

/** The records a piece of the page rests on: named by id, by link, or by words it quotes from them. */
function citedBy(html: string, evidence: EvidenceBundle): EvidenceItem[] {
  const ids = new Set([...html.matchAll(/\bdata-(?:source-id|verbatim-submission)=["']([^"']+)["']/giu)].map((m) => m[1]!));
  const links = new Set([...html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["']/giu)].map((m) => decodeEntities(m[1]!)));
  const quotes = [...readable(html).matchAll(/「([^」]+)」|“([^”]+)”|"([^"\n]+)"/gu)]
    .map((m) => flat(m[1] ?? m[2] ?? m[3] ?? "").replace(/[。，,.!！?？]+$/u, ""))
    .filter((q) => [...q].length >= 8);
  return evidence.items.filter((item) => {
    if (ids.has(item.source_id)) return true;
    if (item.links?.some((link) => links.has(link))) return true;
    const text = flat(item.text);
    return quotes.some((q) => text.includes(q));
  });
}

function unitsOf(html: string, evidence: EvidenceBundle): Unit[] {
  const units: Unit[] = [];
  const add = (name: Unit["name"], piece: string): void => {
    if (!piece) return;
    const title = /<(h[1-6]|strong)\b[^>]*>([\s\S]*?)<\/\1\s*>/iu.exec(piece)?.[2];
    units.push({ name, html: piece, label: readable(title ?? piece).slice(0, 40), cited: citedBy(piece, evidence) });
  };
  add("lead", sectionHtml(html, "lead"));
  add("second", sectionHtml(html, "second"));
  for (const m of html.matchAll(/<section\b[^>]*\bid=["'](submission-\d+)["']/giu)) add("submission", sectionHtml(html, m[1]!));
  for (const m of sectionHtml(html, "briefs").matchAll(/<li\b[\s\S]*?<\/li\s*>/giu)) add("brief", m[0]);
  for (const m of sectionHtml(html, "schedule").matchAll(/<li\b[\s\S]*?<\/li\s*>/giu)) add("schedule", m[0]);
  return units;
}

/** What the finished page tells, taken by form. */
export function readDeskFacts(issueHtml: string, config: PressConfig, evidence: EvidenceBundle): DeskFacts {
  const html = stripMachinery(issueHtml);
  const units = unitsOf(html, evidence);
  const members = config.circle.members;
  const order = new Map(members.map((m, i) => [m.id, i + 1]));
  const number = (id: string): number => order.get(id) ?? 0;

  /** The member a verb is told of: the nearest name before it that neither owns nor receives. */
  const doer = (before: string): string | null => {
    const named = members
      .map((m) => ({ id: m.id, name: m.display_name, at: before.lastIndexOf(m.display_name) }))
      .filter(({ name, at }) => at >= 0 && !/^(?:的|['’]s\b)/u.test(before.slice(at + name.length)))
      .filter(({ at }) => !/(?:替|幫|給|向|對|為|和|與|跟|請|\b(?:for|to|with|and|by))\s*$/iu.test(before.slice(0, at)))
      .sort((a, b) => b.at - a.at)[0];
    return named?.id ?? null;
  };

  const sortOf = (cited: readonly EvidenceItem[]): SortName => {
    const sorts = cited.map((item) => SORT[item.kind]);
    return (["Household", "Work", "Program", "Season"] as const).find((sort) => sorts.includes(sort)) ?? "Season";
  };

  const items: DeskItem[] = units
    .filter((unit) => unit.name === "brief")
    .map((unit) => {
      const body = readable(unit.html.replace(/<strong\b[\s\S]*?<\/strong\s*>\s*(?:[—–-]\s*)?/iu, ""));
      return {
        who: unit.cited.map((item) => number(item.author_id)).find((n) => n > 0) ?? 0,
        kind: sortOf(unit.cited),
        clock: OPENS_WITH_CLOCK.test(body),
        chars: size(readable(unit.html)),
        sourced: unit.cited.length > 0,
        label: unit.label,
      };
    });

  const notices: DeskNotice[] = evidence.alerts.flatMap((alert) => {
    for (const m of html.matchAll(/<p\b[^>]*\bclass=["'][^"']*\bweather-note\b[^"']*["'][^>]*>([\s\S]*?)<\/p\s*>/giu)) {
      const text = readable(m[1]!);
      const at = flat(text).indexOf(flat(alert.overview));
      if (at < 0) continue;
      const before = flat(text).slice(0, at).replace(flat(alert.title), "");
      return [{ quoted: size(alert.overview), whole: true, plain: size(before.replace(/[^\p{L}\p{N}]/gu, "")) >= 6 }];
    }
    return [];
  });

  const places = new Map<string, number>();
  for (const unit of units) {
    if (unit.name === "schedule") continue; // A date in the calendar and its story are one telling.
    for (const item of unit.cited) places.set(item.source_id, (places.get(item.source_id) ?? 0) + 1);
  }

  const stray: string[] = [];
  for (const unit of units) {
    const own = new Set(unit.cited.map((item) => item.source_id));
    for (const m of unit.html.matchAll(/<img\b[^>]*>/giu)) {
      const of = attribute(m[0], "data-media-of");
      if (of !== undefined && !own.has(of)) stray.push(unit.label);
    }
  }

  const stories: DeskStory[] = units.flatMap((unit) => {
    if (unit.name !== "lead" && unit.name !== "second") return [];
    const body = storyHtml(unit.html);
    const words = ownWords(body);
    const days = new Map<string, number>();
    for (const m of words.matchAll(DAY_NAME)) days.set(m[0].toLowerCase(), (days.get(m[0].toLowerCase()) ?? 0) + 1);
    const household = unit.cited.filter((item) => SORT[item.kind] === "Household");
    // A photograph carries more than its caption: a story that has one is not measured by length.
    const measured = household.length > 0 && household.length === unit.cited.length && household.every((item) => !item.media?.length);
    return [{
      name: unit.name,
      told: size(readable(body)),
      source: measured ? household.reduce((n, item) => n + size(item.text), 0) : 0,
      retold: Math.max(0, ...days.values()),
      clocks: sentences(words).filter((s) => !APPOINTED.test(s)).reduce((n, s) => n + [...s.matchAll(CLOCK_TIME)].length, 0),
    }];
  });

  const tellings: DeskTelling[] = [];
  const miscredit: string[] = [];
  const relation = new Set<string>();
  const said = flat(evidence.items.filter((item) => item.fresh && item.printable).map((item) => item.text).join("\n")).toLowerCase();
  for (const unit of units) {
    if (unit.name === "submission") continue;
    const words = ownWords(unit.html.replace(/<p\b[^>]*\bclass=["'][^"']*source-note[^"']*["'][^>]*>[\s\S]*?<\/p\s*>/giu, " "));
    const recorded = unit.cited.filter((item) => item.act !== undefined);
    const records = recorded.map((item) => ({ who: number(item.author_id), act: ACT[item.act!] }));
    const credited = new Set<string>();
    for (const sentence of sentences(words)) {
      for (const [verbs, act] of TOLD) {
        for (const m of sentence.matchAll(verbs)) {
          const before = sentence.slice(0, m.index);
          if (NOT_DONE.test(before)) continue;
          const who = doer(before);
          if (who === null) continue;
          if (act !== "Merged") credited.add(who);
          // A record without an act says only that it exists. Then the reader measures nothing and does not guess.
          if (records.length > 0) tellings.push({ who: number(who), act, records, label: unit.label });
        }
      }
      if (config.circle.relations !== undefined) {
        const here = members.filter((m) => sentence.includes(m.display_name));
        const joined = here.length >= 2 ? here : members.filter((m) => words.includes(m.display_name));
        for (const word of RELATION_WORDS) {
          if (!sentence.toLowerCase().includes(word)) continue;
          const licensed = config.circle.relations.some((r) =>
            r.words.some((w) => w.toLowerCase() === word) && r.members.every((id) => joined.some((m) => m.id === id)));
          if (joined.length > 0 && !licensed && !said.includes(flat(word))) relation.add(word);
        }
      }
    }
    const makers = new Set(
      recorded.filter((item) => item.act === "wrote" || item.act === "opened").map((item) => item.author_id).filter((id) => order.has(id)),
    );
    if (credited.size > 0 && [...makers].some((id) => !credited.has(id))) miscredit.push(unit.label);
  }

  const lead = units.find((unit) => unit.name === "lead");
  return {
    lead: sortOf(lead?.cited ?? []),
    news: evidence.items.filter((item) => item.fresh && item.printable && SORT[item.kind] === "Household").length,
    items,
    notices,
    twice: [...places].filter(([, n]) => n > 1).map(([id]) => id),
    stray,
    miscredit,
    relation: [...relation],
    stories,
    tellings,
  };
}

const list = <T>(xs: readonly T[]): BendList<T> =>
  xs.reduceRight<BendList<T>>((tail, head) => ({ $: "Con", head, tail }), { $: "Nil" });
const unlist = <T>(xs: BendList<T>): T[] => {
  const out: T[] = [];
  for (let rest = xs; rest.$ === "Con"; rest = rest.tail) out.push(rest.head);
  return out;
};

export function judgeDeskFacts(facts: DeskFacts, limits: DeskLimits, mandarin: boolean): DeskJudgement {
  const verdict = kernel.judge({ $: "Limits", ...limits }, {
    $: "Paper",
    lead: { $: facts.lead },
    news: facts.news,
    items: list(facts.items.map(({ who, kind, clock, chars, sourced }) => ({ $: "Item" as const, who, kind: { $: kind }, clock, chars, sourced }))),
    notices: list(facts.notices.map((n) => ({ $: "Notice" as const, ...n }))),
    twice: facts.twice.length,
    stray: facts.stray.length,
    miscredit: facts.miscredit.length,
    relation: facts.relation.length,
    stories: list(facts.stories.map(({ told, source, retold, clocks }) => ({ $: "Story" as const, told, source, retold, clocks }))),
    tellings: list(facts.tellings.map(({ who, act, records }) => ({
      $: "Telling" as const,
      who,
      act: { $: act },
      records: list(records.map((d) => ({ $: "Deed" as const, who: d.who, act: { $: d.act } }))),
    }))),
  });
  const reasons = verdict.$ === "Refuse" ? unlist(verdict.reasons).map((r) => r.$) : [];
  return {
    verdict: reasons.length > 0 ? "refuse" : "release",
    reasons,
    lines: reasons.map((reason) => explain(reason, facts, limits)[mandarin ? 1 : 0]),
    facts,
  };
}

/** Read the page and judge it by the limits of this press. */
export function deskCheck(issueHtml: string, config: PressConfig, evidence: EvidenceBundle): DeskJudgement {
  return judgeDeskFacts(readDeskFacts(issueHtml, config, evidence), deskLimits(config), isMandarin(config));
}

/** Which of the writer's versions goes out, if no more are handed in. marked: with its faults named to the keeper. */
export function settleDesk(tries: readonly DeskTry[], allowed = DESK_TRIES): { sent: number | null; marked: boolean } {
  const outcome = kernel.settle(list(tries.map((t) => ({
    $: "Try" as const,
    safe: t.safe,
    verdict: t.reasons.length > 0
      ? { $: "Refuse" as const, reasons: list(t.reasons.map((reason) => ({ $: reason }))) }
      : { $: "Release" as const },
  }))), allowed);
  return outcome.$ === "Sent" ? { sent: outcome.nth, marked: outcome.marked } : { sent: null, marked: false };
}

/**
 * What the press does with the newest version.
 *   advice    another gate refuses it: the desk lines go to the writer together with that gate's findings, and no try is used
 *   returned  it could be sent, the desk check refuses it and a try is left: it goes back to the writer
 *   earlier   an earlier version that could be sent has lighter faults: that one goes out
 *   stands    it goes out: released, or the tries are used up and its faults are named to the keeper
 */
export type DeskRound = "advice" | "returned" | "earlier" | "stands";

export function deskRound(tries: readonly DeskTry[], allowed = DESK_TRIES): { went: DeskRound; sent: number | null } {
  const { sent } = settleDesk(tries, allowed);
  const newest = tries.at(-1);
  if (newest === undefined || !newest.safe) return { went: "advice", sent };
  // The kernel itself says whether it would still read one more version: a released one handed in next would be sent.
  const more = settleDesk([...tries, { sha256: "", safe: true, reasons: [] }], allowed).sent === tries.length;
  if (newest.reasons.length > 0 && more) return { went: "returned", sent };
  return { went: sent === tries.length - 1 ? "stands" : "earlier", sent };
}

const quoteAll = (labels: readonly string[], open: string, close: string): string =>
  [...new Set(labels)].map((l) => `${open}${l}${close}`).join(open === "「" ? "、" : ", ");

/** The reason as one sentence for the writer: what was found, what is allowed, what to do. [English, Mandarin] */
function explain(reason: ReasonName, f: DeskFacts, l: DeskLimits): readonly [string, string] {
  const programs = f.items.filter((item) => item.kind === "Program");
  const chars = programs.reduce((n, item) => n + item.chars, 0);
  const en = (labels: readonly string[]): string => quoteAll(labels, "“", "”");
  const zh = (labels: readonly string[]): string => quoteAll(labels, "「", "」");
  switch (reason) {
    case "ProgramLeads":
      return [`A change to a program leads although the circle has ${f.news} pieces of news of its own. Let one of those lead.`,
        `頭題寫的是程式改動，而圈內這一期有 ${f.news} 則自己的消息。請讓其中一則當頭題。`];
    case "TooManyPrograms":
      return [`${programs.length} short items are changes to programs, and at most ${l.programs} may be. Join them, or leave some out.`,
        `簡訊裡有 ${programs.length} 則程式改動，最多 ${l.programs} 則。合併，或不登。`];
    case "ProgramsTooLong":
      return [`Changes to programs take ${chars} characters, and at most ${l.program_chars} are allowed. Keep what was done and for whom it is useful.`,
        `程式改動共 ${chars} 字，最多 ${l.program_chars} 字。只留做了什麼、對誰有用。`];
    case "ClockChain":
      return ["Item after item, or one story, tells when each thing happened. When a message arrived is no news: open with a person, a place or a thing, and give a time only where the story turns on it.",
        "一則接一則，或一篇故事裡，都在報時刻。訊息幾點到不是新聞：用人、地方或東西開頭，時刻只在故事靠它轉折時才寫。"];
    case "OverQuoted":
      return [`Official text is quoted for more than ${l.quote} characters. Quote one sentence.`, `官方文字引了超過 ${l.quote} 字。只引一句。`];
    case "NoPlainSentence":
      return ["An official notice stands there without a word from the paper. Say first, in a sentence of your own, what it means for the readers.",
        "官方通知前面沒有報紙自己的話。先用一句話說它和讀者有什麼關係。"];
    case "ToldTwice":
      return [`The same source is told in more than one place: ${en(f.twice)}.`, `同一筆來源寫了不只一處：${zh(f.twice)}。`];
    case "StrayPhoto":
      return [`A picture stands in a story that is not its own: ${en(f.stray)}.`, `照片放到了別人的故事裡：${zh(f.stray)}。`];
    case "Padded": {
      const long = f.stories.filter((s) => s.source > 0 && s.told > Math.max(l.stretch * s.source, l.small));
      const retold = f.stories.filter((s) => s.retold > l.again);
      return [
        [...long.map((s) => `The ${s.name} story has ${s.told} characters and its source ${s.source}; let a small story be small.`),
          ...retold.map((s) => `The ${s.name} story names one day ${s.retold} times; ${l.again} is the most.`)].join(" "),
        [...long.map((s) => `${s.name === "lead" ? "頭題" : "次題"}寫了 ${s.told} 字，來源只有 ${s.source} 字；小消息寫小。`),
          ...retold.map((s) => `${s.name === "lead" ? "頭題" : "次題"}把同一天說了 ${s.retold} 次，最多 ${l.again} 次。`)].join(""),
      ];
    }
    case "Unsourced": {
      const bare = f.items.filter((item) => !item.sourced).map((item) => item.label);
      return [`No record of this issue bears out: ${en(bare)}.`, `在本期來源裡找不到依據：${zh(bare)}。`];
    }
    case "Miscredit":
      return [`The record names somebody else as the maker: ${en(f.miscredit)}.`, `做的人寫錯了，要照來源紀錄：${zh(f.miscredit)}。`];
    case "Misattributed": {
      const labels = f.tellings
        .filter((t) => !t.records.some((d) => d.who > 0 && d.who === t.who && (d.act === t.act || (t.act === "Opened" && d.act === "Wrote")))
          || (t.act === "Wrote" && t.records.some((d) => d.who === t.who && d.act === "Moved")))
        .map((t) => t.label);
      return [`Say what the record shows this person did: to write, to propose and to merge are three things, and to bring a branch up to date is none of them. See ${en(labels)}.`,
        `誰做了什麼，照紀錄寫：寫、提出、併入是三件事，把分支跟上進度則都不算。見${zh(labels)}。`];
    }
    case "Relation":
      return [`Neither the circle's record nor a source of this issue says so: ${en(f.relation)}. Leave the word out.`,
        `圈內的關係紀錄和本期來源都沒有這麼說：${zh(f.relation)}。這個詞不寫。`];
  }
}
