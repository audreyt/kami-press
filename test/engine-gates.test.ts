// not Bend: check the HTML inputs to the proved desk and the existing platform adapters.
import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { collectCapFeedWarnings, formatAlertSentence, parseCapWarning } from "../engine/cap_alerts";
import { checkAccentPolicy, contrastRatio, hexToRgb, oklabDeltaE, proposeNextAccent } from "../engine/color";
import { emitBrowserGateScript, verifyIssue } from "../engine/gates";
import {
  checkCalendarWeekdays,
  checkDropcaps,
  checkEngineTail,
  checkScriptsAndWaiver,
  previousIssueArticles,
} from "../engine/html_utils";
import { inspectEmbeddedImages } from "../engine/media";
import { checkPrivacyAndBannedCopy, checkProvenance } from "../engine/provenance";
import { copySqliteSnapshotStable, isTornSqliteError, withStableSqliteSnapshot } from "../engine/sqlite_snapshot";
import type { CapFeedConfig, EvidenceBundle, PressConfig } from "../engine/types";

const BASE_CONFIG: PressConfig = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "examples", "elm-street-gazette", "press.json"), "utf8"),
) as PressConfig;

describe("color & OKLab accent decay", () => {
  test("computes WCAG contrast, OKLab deltaE, detects residue, and proposes valid accent", () => {
    const paper = hexToRgb("#F4EFE4")!;
    const cedar = hexToRgb("#2C5E50")!;
    const cobalt = hexToRgb("#24477A")!;
    expect(contrastRatio(cedar, paper)).toBeGreaterThan(6);
    expect(oklabDeltaE(cedar, cobalt)).toBeGreaterThan(0.08);

    const prevHtml = `<style>:root{--paper:#F4EFE4;--accent:#2C5E50;--accent-deep:#1D4037;}</style>`;
    const proposed = proposeNextAccent([prevHtml], BASE_CONFIG.design);
    expect(proposed?.name).toBe("Cobalt Ink");

    const dirtyHtml = `<style>:root{--paper:#F4EFE4;--accent:#24477A;--accent-deep:#183155;}.x{color:rgb(44 94 80 / 50%);}</style>`;
    const checks = checkAccentPolicy(dirtyHtml, [prevHtml], BASE_CONFIG.design);
    const rotation = checks.find((c) => c.name.includes("residue"))!;
    expect(rotation.passed).toBe(false);
    expect(rotation.detail).toContain("#2C5E50");
  });
});

describe("media scrubber & lazy fold checks", () => {
  test("accepts clean JPEG/WebP and rejects EXIF markers, png, and lazy details images", () => {
    const cleanJpg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
    const dirtyJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66, 0xff, 0xd9]).toString("base64");
    const cleanWebp = Buffer.concat([
      Buffer.from("RIFF"),
      Buffer.from([4, 0, 0, 0]),
      Buffer.from("WEBP"),
    ]).toString("base64");
    const dirtyWebp = Buffer.concat([
      Buffer.from("RIFF"),
      Buffer.from([16, 0, 0, 0]),
      Buffer.from("WEBP"),
      Buffer.from("EXIF"),
      Buffer.from([4, 0, 0, 0]),
      Buffer.from("1234"),
    ]).toString("base64");

    expect(inspectEmbeddedImages(`<img src="data:image/jpeg;base64,${cleanJpg}">`).every((c) => c.passed)).toBe(true);
    expect(inspectEmbeddedImages(`<img src="data:image/webp;base64,${cleanWebp}">`).every((c) => c.passed)).toBe(true);
    expect(inspectEmbeddedImages(`<img src="data:image/jpeg;base64,${dirtyJpg}">`)[0]!.passed).toBe(false);
    expect(inspectEmbeddedImages(`<img src="data:image/webp;base64,${dirtyWebp}">`)[0]!.passed).toBe(false);
    expect(inspectEmbeddedImages(`<img src="data:image/png;base64,AA==">`)[0]!.passed).toBe(false);
    expect(inspectEmbeddedImages(`<details><img loading="lazy" src="data:image/jpeg;base64,${cleanJpg}"></details>`)[1]!.passed).toBe(false);
  });
});

describe("html structure, dropcap, calendar weekdays & previous articles", () => {
  test("enforces single #lead dropcap, engine tail, script safety, and calendar weekdays", () => {
    expect(checkDropcaps('<section id="lead"><p class="has-dropcap"><span class="dropcap">A</span>bc</p></section>')).toEqual([]);
    expect(checkDropcaps('<section id="second"><p class="has-dropcap"><span class="dropcap">B</span>cd</p></section>')).toEqual([
      "has-dropcap outside #lead (second)",
      ".dropcap outside #lead (second)",
    ]);
    expect(checkDropcaps('<article id="lead"><p>Lead</p></article><p class="has-dropcap">Leaked after lead closed</p>')).toEqual([
      "has-dropcap outside #lead (unknown)",
    ]);

    expect(checkEngineTail("<html><body>ok</body></html>")).toEqual([]);
    expect(checkEngineTail('<html><body><canvas class="mast-gl"></canvas></body></html>')).toEqual([
      "missing #mast-day with canvas.mast-gl",
      "missing #mast-terrain with canvas.mast-gl",
      "missing #mast-scene-fs with canvas.mast-gl",
    ]);

    expect(checkScriptsAndWaiver("<script>console.log(1)</script>", false)).toHaveLength(1);
    expect(checkScriptsAndWaiver("<script>fetch('/x')</script>", true)).toEqual(["inline script performs network access"]);

    const old = "2027-03-05 (Sat)";
    expect(checkCalendarWeekdays('<span class="schedule-time">2027年2月1日（星期一）</span>')).toEqual([]);
    expect(checkCalendarWeekdays('<span class="schedule-time">2027年13月1日（星期一）</span>')).toHaveLength(1);
    expect(checkCalendarWeekdays(`<p class="schedule-time-note">${old}</p>`)).toEqual([]);
    expect(checkCalendarWeekdays(`<p class="note schedule-time local">${old}</p>`)).toHaveLength(1);
    const calHtml = '<p class="dateline">2026-12-01 (Tuesday)</p><span class="schedule-time">2026-12-06 (Sunday)</span><span class="schedule-time">Dec 5 (Sat)</span><span class="schedule-time">12月6日（星期日）</span>';
    expect(checkCalendarWeekdays(calHtml)).toEqual([]);
    expect(checkCalendarWeekdays('<p class="dateline">2026-12-01</p><span class="schedule-time">2026-12-06 (Monday)</span>')).toHaveLength(1);

    const prevHtml = `<article id="lead"><span class="story-kicker">Main</span><h3 class="story-title">Lead Title</h3><a href="https://threads.com/post/1">Social</a><a href="https://example.org/story">Story</a></article>`;
    expect(previousIssueArticles(prevHtml, ["threads.com"])).toEqual(["- Lead (Main): Lead Title — https://example.org/story"]);
  });
});

describe("provenance, verbatim submissions & privacy boundaries", () => {
  const evidence: EvidenceBundle = {
    schema_version: 1,
    issue: 1,
    target_date: "2026-12-01",
    cutoff_ms: 0,
    frozen_at: "2026-12-01T00:00:00Z",
    items: [
      {
        source_id: "msg-1",
        author_id: "mele",
        kind: "message",
        arrived_at_ms: 1000,
        consent_scope: "garden",
        fresh: true,
        printable: true,
        verbatim_submission: false,
        text: "Mele Tupou confirmed the rain barrels are clean for Saturday work.",
      },
      {
        source_id: "sub-1",
        author_id: "ruth",
        kind: "submission",
        arrived_at_ms: 2000,
        consent_scope: "submission",
        fresh: true,
        printable: true,
        verbatim_submission: true,
        text: "Winter fog settles cleanly on the cedar bench.",
      },
    ],
    alerts: [],
  };

  test("rejects altered quotes, altered submissions, social-only links, and private leaks", () => {
    const clean = `<article id="lead"><p>"Mele Tupou confirmed the rain barrels are clean for Saturday work."</p></article><section id="second"><blockquote class="literary-quote" data-verbatim-submission="sub-1">Winter fog settles cleanly on the cedar bench.</blockquote></section>`;
    expect(checkProvenance(clean, evidence, BASE_CONFIG)).toEqual([]);

    const badQuote = clean.replace("barrels are clean", "barrels are dry");
    expect(checkProvenance(badQuote, evidence, BASE_CONFIG)[0]).toContain("ungrounded quote");

    const badSub = clean.replace("cedar bench", "oak bench");
    expect(checkProvenance(badSub, evidence, BASE_CONFIG)).toEqual(["submission sub-1 does not match verbatim source"]);

    const socialOnly = `<article id="lead"><p>Read the new interview in <a href="https://threads.com/t/1">this post</a>.</p></article>`;
    expect(checkProvenance(socialOnly, evidence, BASE_CONFIG)).toEqual(["named article or report linked only to a social post"]);

    const badEmail = ["alex", "civic-circle.invalid"].join("@");
    const badPhone = ["415", "890", "1234"].join("-");
    expect(checkPrivacyAndBannedCopy(`<p>${badEmail} ${badPhone} tomorrow morning</p>`, BASE_CONFIG)).toEqual([
      `email address leaked into reader copy: ${badEmail}`,
      `phone number leaked into reader copy: ${badPhone}`,
      "banned relative future phrase outside quotes: tomorrow morning",
    ]);
  });
});

describe("CAP 1.2 XML feed alerts & multi-tier wording", () => {
  const feeds: CapFeedConfig[] = [
    { code: "WIND", url: "https://cap.example.org/rss/wind", regional: false, multi: false, core: true },
    { code: "RAIN", url: "https://cap.example.org/rss/rain", regional: true, multi: false, core: true, home_area_pattern: "Elm District|Metro North" },
    { code: "FOG", url: "https://cap.example.org/rss/fog", regional: true, multi: false, core: false, home_area_pattern: "Elm District" },
  ];
  const cutoff = new Date("2026-12-01T04:30:00Z");

  test("parses CAP 1.2 XML, tolerates optional non-core failure, and fails closed on core CAP failure", async () => {
    const capWind = `<?xml version="1.0"?><alert><status>Actual</status><msgType>Alert</msgType><info><event>Strong Wind Advisory</event><severity>Severe</severity><effective>2026-12-01T04:25:00Z</effective><expires>2026-12-01T17:00:00Z</expires><headline>Wind Warning (Orange/Yellow)</headline><description>Gusts reaching Orange warning threshold in Coastal County; Yellow advisory in Valley County.</description><area><areaDesc>Coastal County</areaDesc></area></info></alert>`;
    const rssWind = `<feed><entry><updated>2026-12-01T04:25:00Z</updated><link href="https://cap.example.org/wind-1.cap"/></entry></feed>`;
    const rssFog = `<feed><entry><updated>2026-12-01T04:10:00Z</updated><link href="https://cap.example.org/fog-broken.cap"/></entry></feed>`;
    const emptyFeed = `<feed></feed>`;

    const res = await collectCapFeedWarnings(feeds, async (url) => {
      if (url.endsWith("/rss/wind")) return rssWind;
      if (url.endsWith("wind-1.cap")) return capWind;
      if (url.endsWith("/rss/rain")) return emptyFeed;
      if (url.endsWith("/rss/fog")) return rssFog;
      if (url.endsWith("fog-broken.cap")) throw new Error("timeout");
      throw new Error("unexpected " + url);
    }, cutoff);

    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0]!.code).toBe("WIND");
    const sentence = formatAlertSentence(res.warnings[0]!, { homeLabel: "Elm District", language: "en" });
    expect(sentence).toContain("outside the listed alert areas");

    expect(parseCapWarning(capWind.replace(">Alert<", ">Cancel<"), feeds[0]!, cutoff)).toBeNull();
    expect(parseCapWarning(capWind.replace("Coastal County", "Far South"), feeds[1]!, cutoff)).toBeNull();

    await expect(
      collectCapFeedWarnings(feeds, async (url) => {
        if (url.endsWith("/rss/wind")) return rssWind;
        if (url.endsWith("wind-1.cap")) throw new Error("502 on core wind CAP");
        return emptyFeed;
      }, cutoff),
    ).rejects.toThrow(/CAP feeds unavailable/);
  });
});

describe("SQLite WAL stability snapshot & Bend kernel integration", () => {
  test("copies WAL snapshot safely and retries torn SQLITE_CORRUPT snapshots up to 3 times", () => {
    expect(isTornSqliteError(new Error("SQLITE_CORRUPT: database disk image is malformed"))).toBe(true);
    const dir = mkdtempSync(join(tmpdir(), "kami-press-wal-"));
    const dbPath = join(dir, "state.sqlite");
    const liveDb = new Database(dbPath, { readwrite: true, create: true });
    try {
      liveDb.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE notes (id INT, body TEXT);");
      liveDb.query("INSERT INTO notes VALUES (1, 'porch cleanup')").run();
      expect(existsSync(`${dbPath}-wal`)).toBe(true);

      let attempts = 0;
      const rows = withStableSqliteSnapshot(
        dbPath,
        (_snap, db) => db.query("SELECT id, body FROM notes").all(),
        {
          opener: (p) => {
            attempts += 1;
            if (attempts === 1) throw new Error("SQLITE_CORRUPT: database disk image is malformed");
            const db = new Database(p, { readwrite: true, create: false });
            db.exec("PRAGMA query_only=ON");
            return db;
          },
        },
      );
      expect(attempts).toBe(2);
      expect(rows).toHaveLength(1);

      let mutatingCalls = 0;
      const dst = join(dir, "dst");
      mkdirSyncCheck(dst);
      expect(
        copySqliteSnapshotStable(dbPath, dst, {
          tries: 2,
          copyFn: (s, d) => {
            writeFileSync(d, readFileSync(s));
            if (s.endsWith("-wal")) {
              mutatingCalls += 1;
              writeFileSync(s, Buffer.from(`delta-${mutatingCalls}`));
            }
          },
        }),
      ).toBe(false);
    } finally {
      liveDb.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("verifyIssue wires static gates through the Bend kernel and emitBrowserGateScript guards mast-gl", () => {
    const html = readFileSync(join(import.meta.dir, "..", "examples", "elm-street-gazette", "issue-001.html"), "utf8");
    const evidence = JSON.parse(
      readFileSync(join(import.meta.dir, "..", "examples", "elm-street-gazette", "evidence", "index.json"), "utf8"),
    ) as EvidenceBundle;

    const ok = verifyIssue({ issueHtml: html, config: BASE_CONFIG, evidence });
    expect(ok.mayShip).toBe(true);
    expect(ok.passed).toBe(true);

    const refusedByKernel = verifyIssue({
      issueHtml: html,
      config: BASE_CONFIG,
      evidence,
      review: {
        route: "pass",
        failsafe: true,
        integrity_verdict: "PASS",
        integrity_blockers: 0,
        hard_dimension_failed: true,
        developmental_blockers: 1,
        attempt: 4,
        max_attempts: 4,
        final_review_verdict: "PASS",
        expected_claims: 1,
        checked_claims: 1,
        unresolved_claims: 0,
      },
    });
    expect(refusedByKernel.mayShip).toBe(false);
    expect(refusedByKernel.reviewDecision).toBe("fail");

    const script = emitBrowserGateScript(BASE_CONFIG, ["#2C5E50"]);
    expect(script).toContain("hasMastGl && mastState === 'absent'");
  });
});

function mkdirSyncCheck(p: string): void {
  if (!existsSync(p)) {
    const { mkdirSync } = require("node:fs") as typeof import("node:fs");
    mkdirSync(p, { recursive: true });
  }
}
