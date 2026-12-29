// not Bend: read HTML fields and UTC dates; desk-check owns the year convention.
import calendar from "../kernel/desk-check/kernel.generated.mjs";

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  middot: "·",
};

// not Bend: read HTML attributes, text and article boundaries for the editorial desk.
export function decodeEntities(raw: string): string {
  return raw.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/giu, (full, body: string) => {
    if (body.startsWith("#x") || body.startsWith("#X")) {
      const cp = Number.parseInt(body.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    if (body.startsWith("#")) {
      const cp = Number.parseInt(body.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? full;
  });
}

export function stripMachinery(html: string): string {
  return html
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1\s*>/giu, "")
    .replace(/<!--[\s\S]*?-->/gu, "");
}

export function visibleText(html: string): string {
  return decodeEntities(stripMachinery(html).replace(/<[^>]+>/gu, " "))
    .replace(/\s+/gu, " ")
    .trim();
}

export function enclosingSectionId(beforeHtml: string): string | null {
  const stack: Array<{ tag: string; id: string | null }> = [];
  for (const m of beforeHtml.matchAll(/<(\/?)(section|article)\b([^>]*)>/giu)) {
    const isClose = m[1] === "/";
    const tag = m[2]!.toLowerCase();
    if (!isClose) {
      const attrs = m[3] ?? "";
      const idMatch = /\bid=["']([^"']+)["']/iu.exec(attrs);
      stack.push({ tag, id: idMatch?.[1] ?? null });
    } else {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i]!.tag === tag) {
          stack.splice(i);
          break;
        }
      }
    }
  }
  for (let i = stack.length - 1; i >= 0; i -= 1) {
    if (stack[i]!.id !== null) return stack[i]!.id;
  }
  return null;
}

const DEFAULT_PREV_SECTIONS: ReadonlyArray<readonly [string, string]> = [
  ["lead", "Lead"],
  ["lead-companion", "Companion"],
  ["second", "Second"],
  ["fukan", "Fukan"],
];

/** Summarize published section titles and non-social links from the previous issue. */
export function previousIssueArticles(
  prevHtml: string,
  socialHosts: readonly string[] = ["threads.com", "threads.net", "x.com", "twitter.com", "bsky.app"],
): string[] {
  type Article = { label: string; title?: string; kicker?: string; urls: string[] };
  const articles = new Map<string, Article>();
  let current: Article | undefined;
  let hidden = 0;
  let field: "kicker" | "title" | undefined;

  // Bind text and references to their own section, restoring its parent at the end tag.
  new HTMLRewriter()
    .on("script, style, svg, template, footer", {
      element(node) {
        hidden += 1;
        node.onEndTag(() => { hidden -= 1; });
      },
    })
    .on("section, article", {
      element(node) {
        if (hidden) return;
        const parent = current;
        node.onEndTag(() => { current = parent; });
        const id = node.getAttribute("id")?.toLowerCase();
        const section = DEFAULT_PREV_SECTIONS.find(([key]) => key === id);
        current = undefined;
        if (!section || articles.has(section[0])) return;
        current = { label: section[1], urls: [] };
        articles.set(section[0], current);
      },
    })
    .on("h1.story-title, h2.story-title, h3.story-title, h4.story-title, span.story-kicker", {
      element(node) {
        if (!current || hidden) return;
        const prior = field;
        node.onEndTag(() => { field = prior; });
        const key = node.tagName === "span" ? "kicker" : "title";
        field = current[key] === undefined ? key : undefined;
        if (field) current[field] = "";
      },
      text(chunk) {
        if (current && field && !hidden) current[field] += chunk.text;
      },
    })
    .on("br", {
      element() {
        if (current && field && !hidden) current[field] += " ";
      },
    })
    .on("a[href]", {
      element(node) {
        if (!current || hidden || current.urls.length >= 3) return;
        const url = decodeEntities(node.getAttribute("href") ?? "").trim();
        const host = /^https:\/\/([^/"?#]+)/iu.exec(url)?.[1]?.toLowerCase();
        if (!host || socialHosts.some((s) => host === s || host.endsWith(`.${s}`))) return;
        if (!current.urls.includes(url)) current.urls.push(url);
      },
    })
    .transform(prevHtml);

  const text = (raw: string | undefined) => decodeEntities(raw ?? "").replace(/\s+/gu, " ").trim();
  const out: string[] = [];
  for (const article of articles.values()) {
    const title = text(article.title);
    if (!title) continue;
    const kicker = text(article.kicker);
    const { label, urls } = article;
    const prefix = kicker ? `${label} (${kicker})` : label;
    out.push(`- ${prefix}: ${title}${urls.length > 0 ? ` — ${urls.join(", ")}` : ""}`);
  }
  return out;
}

/** Enforce at most one `.has-dropcap` and one `.dropcap`, strictly inside `#lead`. */
export function checkDropcaps(html: string): string[] {
  const cleaned = html
    .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, "")
    .replace(/<!--[\s\S]*?-->/gu, "");
  const hasDropcap: Array<string | null> = [];
  const dropcapSpans: Array<string | null> = [];

  for (const m of cleaned.matchAll(/<([a-z0-9]+)\b([^>]*)>/giu)) {
    const attrs = m[2] ?? "";
    const clsMatch = /\bclass=["']([^"']*)["']/iu.exec(attrs);
    if (!clsMatch) continue;
    const classes = clsMatch[1]!.split(/\s+/u).filter(Boolean);
    if (!classes.includes("has-dropcap") && !classes.includes("dropcap")) continue;
    const sec = enclosingSectionId(cleaned.slice(0, m.index ?? 0));
    if (classes.includes("has-dropcap")) hasDropcap.push(sec);
    if (classes.includes("dropcap")) dropcapSpans.push(sec);
  }

  const problems: string[] = [];
  if (hasDropcap.length > 1) problems.push(`too many has-dropcap elements (${hasDropcap.length}, max 1)`);
  if (dropcapSpans.length > 1) problems.push(`too many .dropcap elements (${dropcapSpans.length}, max 1)`);
  for (const sec of hasDropcap) {
    if (sec !== "lead") problems.push(`has-dropcap outside #lead (${sec ?? "unknown"})`);
  }
  for (const sec of dropcapSpans) {
    if (sec !== "lead") problems.push(`.dropcap outside #lead (${sec ?? "unknown"})`);
  }
  return [...new Set(problems)];
}

/** Enforce closing `</body>`/`</html>` and required runtime nodes when `<canvas class="mast-gl">` exists. */
export function checkEngineTail(html: string): string[] {
  const problems: string[] = [];
  if (!/<\/body\s*>/iu.test(html)) problems.push("missing </body>");
  if (!/<\/html\s*>/iu.test(html)) problems.push("missing </html>");
  if (/<canvas\b[^>]*\bclass=["'][^"']*\bmast-gl\b/iu.test(html)) {
    for (const req of ["mast-day", "mast-terrain", "mast-scene-fs"]) {
      if (!new RegExp(`\\bid=["']${req}["']`, "iu").test(html)) {
        problems.push(`missing #${req} with canvas.mast-gl`);
      }
    }
  }
  return problems;
}

const EN_MONTHS: Readonly<Record<string, number>> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const EN_WEEKDAYS: Readonly<Record<string, number>> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5, sat: 6, saturday: 6,
};

const CJK_WEEKDAYS = "日一二三四五六";
function parseCjkInt(raw: string): number {
  if (/^\d+$/u.test(raw)) return Number(raw);
  const tenDigits = "〇一二三四五六七八九";
  const norm = raw
    .replaceAll("零", "〇")
    .replaceAll("壹", "一")
    .replaceAll("貳", "二")
    .replaceAll("參", "三")
    .replaceAll("肆", "四")
    .replaceAll("伍", "五")
    .replaceAll("陸", "六")
    .replaceAll("柒", "七")
    .replaceAll("捌", "八")
    .replaceAll("玖", "九")
    .replaceAll("拾", "十")
    .replaceAll("廿", "二十")
    .replaceAll("卅", "三十");
  if (!norm.includes("十") && !norm.includes("百") && !norm.includes("千")) {
    return Number(
      [...norm]
        .map((c) => {
          const i = tenDigits.indexOf(c);
          return i >= 0 ? String(i) : c;
        })
        .join(""),
    );
  }
  let total = 0;
  let digit = 0;
  for (const ch of norm) {
    const unit = ch === "千" ? 1000 : ch === "百" ? 100 : ch === "十" ? 10 : 0;
    if (unit > 0) {
      total += (digit || 1) * unit;
      digit = 0;
    } else {
      const idx = tenDigits.indexOf(ch);
      digit = idx >= 0 ? idx : Number(ch);
    }
  }
  return total + digit;
}

function validUtcDate(year: number, month: number, day: number): Date | null {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return d;
}

function resolveMastheadDate(html: string): Date | null {
  const cleaned = stripMachinery(html);
  for (const m of cleaned.matchAll(/<[^>]+\bclass=["'][^"']*\b(?:dateline|date-primary)\b[^"']*["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/giu)) {
    const text = decodeEntities(m[1]!.replace(/<[^>]+>/gu, " ")).trim();
    const iso = /(\d{4})-(\d{2})-(\d{2})/u.exec(text);
    if (iso) return validUtcDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
    const en = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(\d{4})/iu.exec(text);
    if (en) {
      const month = EN_MONTHS[en[1]!.toLowerCase()];
      if (month) return validUtcDate(Number(en[3]), month, Number(en[2]));
    }
    const cjk = /(?:中華民國|民國)?([〇零一二三四五六七八九十百千廿卅壹貳參肆伍陸柒捌玖\d]+)年([〇零一二三四五六七八九十廿卅\d]+)月([〇零一二三四五六七八九十廿卅\d]+)日/u.exec(text);
    if (cjk) {
      let y = parseCjkInt(cjk[1]!);
      if (text.includes("民國") && y < 1900) y += 1911;
      return validUtcDate(y, parseCjkInt(cjk[2]!), parseCjkInt(cjk[3]!));
    }
  }
  return null;
}

/** The existing convention for labels without a year. Month is one-based. */
export function abbreviatedYear(anchor: Date, month: number): number {
  return calendar.implicit_year(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, month);
}

/** Validate declared weekdays in `.schedule-time` items against the calendar date anchored at the masthead. */
export function checkCalendarWeekdays(html: string): string[] {
  const cleaned = stripMachinery(html);
  const times = [...cleaned.matchAll(/<[^>]+\sclass\s*=\s*["'](?:[^"']*\s)?schedule-time(?:\s[^"']*)?["'][^>]*>([\s\S]*?)<\/[a-z0-9]+>/giu)]
    .map((m) => decodeEntities(m[1]!.replace(/<[^>]+>/gu, " ")).replace(/\s+/gu, " ").trim());
  if (times.length === 0) return [];

  const anchor = resolveMastheadDate(html);
  const problems: string[] = [];

  for (const label of times) {
    const iso = /(\d{4})-(\d{2})-(\d{2})\s*[（(]\s*(Sun(?:day)?|Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:r(?:s(?:day)?)?)?|Fri(?:day)?|Sat(?:urday)?)\s*[）)]/iu.exec(label);
    if (iso) {
      const d = validUtcDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
      const want = EN_WEEKDAYS[iso[4]!.toLowerCase()];
      if (!d || want === undefined || d.getUTCDay() !== want) {
        problems.push(`calendar weekday mismatch in "${label}"`);
      }
      continue;
    }

    const enMonthDay = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})\s*[（(]\s*(Sun(?:day)?|Mon(?:day)?|Tue(?:s(?:day)?)?|Wed(?:nesday)?|Thu(?:r(?:s(?:day)?)?)?|Fri(?:day)?|Sat(?:urday)?)\s*[）)]/iu.exec(label);
    if (enMonthDay) {
      if (!anchor) {
        problems.push(`schedule weekday "${label}" cannot resolve masthead year`);
        continue;
      }
      const month = EN_MONTHS[enMonthDay[1]!.toLowerCase()]!;
      const day = Number(enMonthDay[2]);
      const d = validUtcDate(abbreviatedYear(anchor, month), month, day);
      const want = EN_WEEKDAYS[enMonthDay[3]!.toLowerCase()];
      if (!d || want === undefined || d.getUTCDay() !== want) {
        problems.push(`calendar weekday mismatch in "${label}"`);
      }
      continue;
    }

    const cjk = /(?:(\d{4})年)?([〇零一二三四五六七八九十\d]+)月([〇零一二三四五六七八九十廿卅\d]+)日[（(]星期([一二三四五六日天])[）)]/u.exec(label);
    if (cjk) {
      const month = parseCjkInt(cjk[2]!);
      const day = parseCjkInt(cjk[3]!);
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        problems.push(`calendar weekday mismatch in "${label}"`);
        continue;
      }
      const year = cjk[1] ? Number(cjk[1]) : anchor && abbreviatedYear(anchor, month);
      if (year === null) {
        problems.push(`schedule weekday "${label}" cannot resolve masthead year`);
        continue;
      }
      const d = validUtcDate(year, month, day);
      const wRaw = cjk[4] === "天" ? "日" : cjk[4]!;
      const want = CJK_WEEKDAYS.indexOf(wRaw);
      if (!d || want < 0 || d.getUTCDay() !== want) {
        problems.push(`calendar weekday mismatch in "${label}"`);
      }
    }
  }
  return problems;
}

export function findLeakedCommentMarkers(html: string): string[] {
  const withoutScripts = html.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/giu, "");
  const scrubbed = withoutScripts.replace(/<!--[\s\S]*?-->/gu, "");
  const problems: string[] = [];
  if (scrubbed.includes("<!--")) problems.push("unclosed <!-- comment marker");
  if (scrubbed.includes("-->")) problems.push("stray --> closing comment marker");
  return problems;
}

export function findNakedUrls(html: string): string[] {
  const withoutAnchors = stripMachinery(html)
    .replace(/<a\b[\s\S]*?<\/a\s*>/giu, " ")
    .replace(/<[^>]+>/gu, " ");
  const text = decodeEntities(withoutAnchors);
  return [...text.matchAll(/\bhttps?:\/\/[^\s"'<>）)]+/giu)].map((m) => m[0]);
}

export function findUrlAnchors(html: string): string[] {
  const out: string[] = [];
  for (const m of stripMachinery(html).matchAll(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/giu)) {
    const label = decodeEntities(m[1]!.replace(/<[^>]+>/gu, "")).trim();
    if (/^https?:\/\//iu.test(label)) out.push(label);
  }
  return out;
}

export function checkScriptsAndWaiver(html: string, allowScripts: boolean): string[] {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/giu)];
  if (scripts.length === 0) return [];
  if (!allowScripts) {
    return [`zero <script> policy violated (${scripts.length} script tag(s) found)`];
  }
  const problems: string[] = [];
  for (const m of scripts) {
    const attrs = m[1] ?? "";
    const body = m[2] ?? "";
    if (/\bsrc\s*=/iu.test(attrs)) problems.push("external <script src> is forbidden");
    if (/\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|sendBeacon/u.test(body)) {
      problems.push("inline script performs network access");
    }
    if (/document\.write\s*\(/u.test(body)) problems.push("inline script uses document.write");
  }
  return [...new Set(problems)];
}
