import { describe, expect, test } from "bun:test";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  BROWSER_QA_VIEWPORTS,
  chromeArgs,
  judgeViewport,
  resolveChrome,
  runBounded,
  runBrowserQa,
  splitCdpFrames,
  type BrowserQaReport,
  type ViewportEvidence,
} from "../engine/browser_qa";
import type { PressConfig } from "../engine/types";

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const EXAMPLE = join(REPO_ROOT, "examples", "elm-street-gazette");
const ISSUE = join(EXAMPLE, "issue-001.html");
const CONFIG = JSON.parse(readFileSync(join(EXAMPLE, "press.json"), "utf8")) as PressConfig;
const PHONE = BROWSER_QA_VIEWPORTS[0]!;
const CHROME = process.env["KAMI_PRESS_CHROME"];
const ORDER = ["320x844", "360x844", "375x844", "390x844", "1280x1000"];

function evidence(over: Partial<ViewportEvidence> = {}): ViewportEvidence {
  return {
    browser: "Chrome/0",
    commandLine: ["chrome", "--headless=new"],
    networkOrigins: [],
    settled: { innerWidth: 320, innerHeight: 844, overflowPx: 0, visibility: "visible", fonts: [], images: [] },
    gate: {
      width: 320,
      overflowPx: 0,
      brokenImgs: [],
      mottoOk: true,
      mastState: "absent",
      mastBad: false,
      staleAccent: false,
      PASS: true,
    },
    ...over,
  };
}

describe("five-width verdicts", () => {
  test("the five viewports are fixed and ordered", () => {
    expect(BROWSER_QA_VIEWPORTS.map((v) => `${v.width}x${v.height}`)).toEqual(ORDER);
    expect(BROWSER_QA_VIEWPORTS.map((v) => v.mobile)).toEqual([true, true, true, true, false]);
  });

  test("a page that settles at the asked viewport with a passing gate passes", () => {
    expect(judgeViewport(PHONE, evidence())).toMatchObject({ passed: true, problems: [] });
  });

  test("a phone that zoomed out to fit a 520px block fails although the gate says PASS", () => {
    // The generated gate subtracts innerWidth, which grew with the page: it reports no overflow.
    const verdict = judgeViewport(
      PHONE,
      evidence({
        settled: { innerWidth: 520, innerHeight: 1372, overflowPx: 200, visibility: "visible", fonts: [], images: [] },
        gate: { ...evidence().gate, width: 520, overflowPx: 0, PASS: true },
      }),
    );
    expect(verdict.passed).toBe(false);
    expect(verdict.problems).toEqual([
      "layout viewport is 520x1372, not 320x844 (a phone zooms out when the page is wider than its screen or has no viewport meta)",
      "page is 200px wider than its viewport",
      "generated gate ran at width 520, not 320",
    ]);
  });

  test("a gate that ran at another width fails on that alone", () => {
    const verdict = judgeViewport(PHONE, evidence({ gate: { ...evidence().gate, width: 360 } }));
    expect(verdict.problems).toEqual(["generated gate ran at width 360, not 320"]);
  });

  test("a hidden page, a failed font, an unloaded lazy image and a network request each fail", () => {
    const settled = evidence().settled;
    const failing: Partial<ViewportEvidence>[] = [
      { settled: { ...settled, visibility: "hidden" } },
      { settled: { ...settled, fonts: [{ family: "Missing Face", status: "error" }] } },
      { settled: { ...settled, images: [{ alt: "porch", lazy: true, loaded: false, decoded: false }] } },
      { settled: { ...settled, images: [{ alt: "porch", lazy: true, loaded: true, decoded: false }] } },
      { networkOrigins: ["https://example.org"] },
    ];
    for (const over of failing) expect(judgeViewport(PHONE, evidence(over)).passed).toBe(false);

    const unused = { settled: { ...settled, fonts: [{ family: "Unused Face", status: "unloaded" }] } };
    expect(judgeViewport(PHONE, evidence(unused)).passed).toBe(true);
  });

  test("a gate without a verdict, or with a failing one, fails and says why", () => {
    expect(judgeViewport(PHONE, evidence({ gate: null })).problems).toEqual([
      "generated gate failed: it returned no verdict",
    ]);
    const stale = judgeViewport(PHONE, evidence({ gate: { ...evidence().gate, staleAccent: true, PASS: false } }));
    expect(stale.problems).toEqual(["generated gate failed: accent repeats a recent issue"]);
  });

  test("the driver's own switches keep the sandbox; a browser that reports a weakened one fails", () => {
    const args = chromeArgs("/tmp/profile-a", PHONE);
    expect(args).toContain("--remote-debugging-pipe");
    expect(args).toContain("--user-data-dir=/tmp/profile-a");
    expect(args).toContain("--window-size=320,844");
    expect(judgeViewport(PHONE, evidence({ commandLine: args })).passed).toBe(true);

    for (const flag of ["--no-sandbox", "--disable-setuid-sandbox", "--disable-web-security"]) {
      const verdict = judgeViewport(PHONE, evidence({ commandLine: [...args, flag] }));
      expect(verdict.problems).toEqual([`browser ran with weakened security: ${flag}`]);
    }
  });
});

describe("driver plumbing", () => {
  test("DevTools frames are cut at NUL bytes and a partial frame is carried over", () => {
    const whole = Buffer.from('{"id":1}\0{"method":"報"}\0{"id":2', "utf8");
    const first = splitCdpFrames(whole.subarray(0, 21));
    expect(first.frames).toEqual(['{"id":1}']);
    const second = splitCdpFrames(Buffer.concat([first.rest, whole.subarray(21)]));
    expect(second.frames).toEqual(['{"method":"報"}']);
    expect(second.rest.toString("utf8")).toBe('{"id":2');
  });

  test("at most two run at once and results keep the input order", async () => {
    const items = [0, 1, 2, 3, 4];
    const started = items.map(() => Promise.withResolvers<void>());
    const release = items.map(() => Promise.withResolvers<void>());
    let inFlight = 0;
    let most = 0;
    const all = runBounded(items, 2, async (item) => {
      most = Math.max(most, ++inFlight);
      started[item]!.resolve();
      await release[item]!.promise;
      inFlight -= 1;
      return item * 10;
    });

    await Promise.all([started[0]!.promise, started[1]!.promise]);
    release[1]!.resolve();
    await started[2]!.promise;
    release[2]!.resolve();
    await started[3]!.promise;
    release[0]!.resolve();
    await started[4]!.promise;
    release[4]!.resolve();
    release[3]!.resolve();

    expect(await all).toEqual([0, 10, 20, 30, 40]);
    expect(most).toBe(2);
  });

  test("no lanes is refused: empty result rows would pass every check", async () => {
    for (const limit of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(runBounded([1, 2], limit, async (item) => item)).rejects.toThrow(RangeError);
    }
  });

  test("a missing browser, a directory and a bundled automation browser are refused", () => {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-chrome-"));
    try {
      expect(() => resolveChrome(join(dir, "absent"))).toThrow("Chrome not found");
      expect(() => resolveChrome(dir)).toThrow("Not a browser executable");
      const bundled = join(dir, "ms-playwright", "chromium-1", "chrome");
      mkdirSync(dirname(bundled), { recursive: true });
      writeFileSync(bundled, "", { mode: 0o755 });
      expect(() => resolveChrome(bundled)).toThrow("bundled automation browser");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("runBrowserQa inputs", () => {
  const base = { htmlPath: ISSUE, config: CONFIG, priorAccents: [], chromePath: process.execPath };

  test("jobs and timeout outside their range are refused before any browser starts", async () => {
    for (const jobs of [0, -1, 1.5, 6, Number.NaN]) {
      await expect(runBrowserQa({ ...base, jobs })).rejects.toThrow("jobs must be a whole number from 1 to 5");
    }
    for (const timeoutMs of [0, -5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(runBrowserQa({ ...base, timeoutMs })).rejects.toThrow("timeoutMs must be above 0");
    }
  });

  test("an issue that is missing or a directory, and a browser that is not executable, are refused", async () => {
    await expect(runBrowserQa({ ...base, htmlPath: join(EXAMPLE, "absent.html") })).rejects.toThrow("Issue file not found");
    await expect(runBrowserQa({ ...base, htmlPath: EXAMPLE })).rejects.toThrow("Issue file not found");
    await expect(runBrowserQa({ ...base, chromePath: ISSUE })).rejects.toThrow("Not a browser executable");
  });
});

describe.skipIf(process.platform === "win32")("a browser that does not behave", () => {
  async function withFakeBrowser(
    script: string,
    timeoutMs: number,
    check: (report: BrowserQaReport) => void,
  ): Promise<void> {
    const scratch = mkdtempSync(join(tmpdir(), "kami-press-fake-"));
    const fake = join(scratch, "fake-browser");
    const profiles = join(scratch, "profiles");
    const before = process.env["TMPDIR"];
    try {
      writeFileSync(fake, script.replaceAll("$SCRATCH", scratch));
      chmodSync(fake, 0o755);
      mkdirSync(profiles);
      process.env["TMPDIR"] = profiles;
      const report = await runBrowserQa({ htmlPath: ISSUE, config: CONFIG, priorAccents: [], chromePath: fake, jobs: 5, timeoutMs });
      expect(report.passed).toBe(false);
      expect(report.viewports.map(({ viewport }) => `${viewport.width}x${viewport.height}`)).toEqual(ORDER);
      expect(report.viewports.every((verdict) => !verdict.passed && verdict.problems.length > 0)).toBe(true);
      expect(readdirSync(profiles)).toEqual([]);
      const alive = Bun.spawnSync(["ps", "-axo", "command"]).stdout.toString("utf8").split("\n");
      expect(alive.filter((command) => command.includes(scratch))).toEqual([]);
      check(report);
    } finally {
      if (before === undefined) delete process.env["TMPDIR"];
      else process.env["TMPDIR"] = before;
      rmSync(scratch, { recursive: true, force: true });
    }
  }

  test("one that exits at once fails all five widths and leaves no profile", async () => {
    await withFakeBrowser("#!/bin/sh\nexit 3\n", 30_000, () => {});
  });

  test("one that is no program at all fails all five widths and leaves no profile", async () => {
    await withFakeBrowser("\u0000\u0001 not a program\n", 30_000, () => {});
  });

  test("one that never answers is killed at the timeout, helper included, and leaves no profile", async () => {
    // The helper keeps the scratch path in its command line, so the process list shows whether it outlived the kill.
    const script = "#!/bin/sh\n/bin/sh -c 'sleep 30; :' \"$SCRATCH/helper\" &\nwait\n";
    await withFakeBrowser(script, 1500, (report) => {
      expect(report.viewports.map((verdict) => verdict.problems)).toEqual(ORDER.map(() => ["no verdict within 1500 ms"]));
    });
  });

  test("one that writes something else on the pipe fails without crashing the driver", async () => {
    await withFakeBrowser("#!/bin/sh\nprintf 'not json\\000' >&4\nexec sleep 30\n", 30_000, (report) => {
      expect(report.viewports.map((verdict) => verdict.problems)).toEqual(
        ORDER.map(() => ["the browser sent a message that is not DevTools JSON"]),
      );
    });
  });
});

describe.skipIf(!CHROME)("installed Chrome (set KAMI_PRESS_CHROME to run)", () => {
  const cli = join(REPO_ROOT, "cli", "kami-press.ts");
  const qa = (home: string, html: string, ...flags: string[]) =>
    Bun.spawnSync([process.execPath, cli, "browser-qa", home, html, "--chrome", CHROME!, ...flags], {
      stdout: "pipe",
      stderr: "pipe",
    });
  const verdicts = (stdout: string): string[] =>
    stdout.split("\n").filter((line) => /^(PASS|FAIL) {2}\d/u.test(line)).map((line) => line.split(" — ")[0]!);

  test("both worked examples pass all five widths, reported in order", () => {
    for (const dir of ["elm-street-gazette", "elm-street-gazette-zh-tw"]) {
      const home = join(REPO_ROOT, "examples", dir);
      const run = qa(home, join(home, "issue-001.html"));
      expect(run.exitCode).toBe(0);
      expect(verdicts(run.stdout.toString("utf8"))).toEqual(ORDER.map((size) => `PASS  ${size}`));
    }
  }, 120_000);

  test("a 520px block fails the four phone widths, a torn lazy image fails all, a sound one is decoded", () => {
    const home = mkdtempSync(join(tmpdir(), "kami-press-qa-test-"));
    try {
      const issue = readFileSync(ISSUE, "utf8");
      writeFileSync(join(home, "press.json"), readFileSync(join(EXAMPLE, "press.json")));
      const page = (name: string, extra: string): string => {
        const file = join(home, name);
        writeFileSync(file, issue.replace("</body>", `${extra}\n</body>`));
        return file;
      };
      const below = '<div style="height:4000px"></div><img loading="lazy" width="40" height="40"';

      const wide = qa(home, page("wide.html", '<div style="width:520px;height:20px">wide</div>'));
      expect(wide.exitCode).toBe(1);
      expect(verdicts(wide.stdout.toString("utf8"))).toEqual([
        "FAIL  320x844",
        "FAIL  360x844",
        "FAIL  375x844",
        "FAIL  390x844",
        "PASS  1280x1000",
      ]);
      expect(wide.stdout.toString("utf8")).toContain("page is 200px wider than its viewport");
      expect(wide.stdout.toString("utf8")).toContain("generated gate ran at width 520, not 320");

      const torn = qa(home, page("torn.html", `${below} alt="torn" src="data:image/gif;base64,AAAA">`));
      expect(torn.exitCode).toBe(1);
      expect(verdicts(torn.stdout.toString("utf8"))).toEqual(ORDER.map((size) => `FAIL  ${size}`));

      const gif = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
      const sound = qa(home, page("sound.html", `${below} alt="porch" src="${gif}">`), "--json");
      expect(sound.exitCode).toBe(0);
      const report = JSON.parse(sound.stdout.toString("utf8")) as BrowserQaReport;
      for (const { evidence: seen } of report.viewports) {
        expect(seen?.settled.images).toEqual([{ alt: "porch", lazy: true, loaded: true, decoded: true }]);
      }
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  }, 120_000);
});
