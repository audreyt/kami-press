/**
 * Opt-in five-width browser QA. Every viewport gets its own installed, sandboxed Chrome with a
 * throwaway profile, so no window, cache or animation clock is shared between widths. The page is
 * settled (lazy images, fonts) and then judged by the gate that `emitBrowserGateScript` generates.
 * Nothing here is added to the paper: an issue stays a single zero-JS file.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { accessSync, constants, existsSync, mkdtempSync, realpathSync, statSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import type { Readable, Writable } from "node:stream";
import { pathToFileURL } from "node:url";

import { emitBrowserGateScript } from "./gates";
import type { PressConfig } from "./types";

export interface BrowserViewport {
  width: number;
  height: number;
  mobile: boolean;
}

export const BROWSER_QA_VIEWPORTS: readonly BrowserViewport[] = [
  { width: 320, height: 844, mobile: true },
  { width: 360, height: 844, mobile: true },
  { width: 375, height: 844, mobile: true },
  { width: 390, height: 844, mobile: true },
  { width: 1280, height: 1000, mobile: false },
];

export interface SettledPage {
  innerWidth: number;
  innerHeight: number;
  /** Document width beyond its own client width; unlike innerWidth, clientWidth does not grow when a phone zooms out. */
  overflowPx: number;
  visibility: string;
  fonts: { family: string; status: string }[];
  images: { alt: string; lazy: boolean; loaded: boolean; decoded: boolean }[];
}

/** What the generated gate returns. It comes from the page, so every field may be missing. */
export interface BrowserGateResult {
  width?: number;
  overflowPx?: number;
  brokenImgs?: string[];
  mottoOk?: boolean;
  mastState?: string;
  mastBad?: boolean;
  staleAccent?: boolean;
  PASS?: boolean;
}

export interface ViewportEvidence {
  browser: string;
  commandLine: readonly string[];
  networkOrigins: readonly string[];
  settled: SettledPage;
  gate: BrowserGateResult | null;
}

export interface ViewportVerdict {
  viewport: BrowserViewport;
  passed: boolean;
  problems: string[];
  evidence?: ViewportEvidence;
}

export interface BrowserQaReport {
  passed: boolean;
  viewports: ViewportVerdict[];
}

export interface BrowserQaOptions {
  htmlPath: string;
  config: PressConfig;
  priorAccents: readonly string[];
  chromePath: string;
  jobs?: number;
  timeoutMs?: number;
}

const WEAKENING_SWITCH = /^--(?:no-sandbox|disable-(?:setuid|gpu|seccomp-filter|namespace)-sandbox|disable-web-security)(?:=|$)/u;
const BUNDLED_BROWSER = /ms-playwright|puppeteer|chrome[- ]for[- ]testing|headless[-_]shell/iu;
const IMAGE_WAIT_MS = 5000;
const MAX_TIMEOUT_MS = 2_147_483_647;

/** The real path of a regular, executable file that no automation library downloaded. */
function installedChrome(path: string): string {
  if (!existsSync(path)) throw new Error(`Chrome not found at ${path}`);
  const real = realpathSync(path);
  if (!statSync(real).isFile()) throw new Error(`Not a browser executable: ${real}`);
  try {
    accessSync(real, constants.X_OK);
  } catch {
    throw new Error(`Not a browser executable: ${real}`);
  }
  if (BUNDLED_BROWSER.test(real)) {
    throw new Error(`Refusing a bundled automation browser: ${real}. Use the installed, updated Chrome.`);
  }
  return real;
}

/** The installed Chrome to drive: the one named, else the first found in the usual places. */
export function resolveChrome(explicit?: string): string {
  const named = explicit ?? process.env["KAMI_PRESS_CHROME"];
  if (named) return installedChrome(named);
  const found = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Google Chrome Classic.app/Contents/MacOS/Google Chrome",
    ...(process.env["PATH"] ?? "")
      .split(delimiter)
      .filter(Boolean)
      .flatMap((dir) =>
        ["google-chrome-stable", "google-chrome", "chromium", "chromium-browser"].map((name) => join(dir, name)),
      ),
  ].find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      "No installed Chrome found: pass --chrome <path> or set KAMI_PRESS_CHROME. kami-press never downloads a browser.",
    );
  }
  return installedChrome(found);
}

export function chromeArgs(profileDir: string, viewport: BrowserViewport): string[] {
  return [
    "--headless=new",
    "--remote-debugging-pipe",
    `--user-data-dir=${profileDir}`,
    `--window-size=${viewport.width},${viewport.height}`,
    // Browser.getBrowserCommandLine answers only under this switch; judgeViewport reads the real switches from it.
    "--enable-automation",
    "--no-first-run",
    "--no-default-browser-check",
    // A throwaway profile must not ask for, or write to, the keeper's keychain.
    "--use-mock-keychain",
    "--password-store=basic",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--disable-breakpad",
    "--no-pings",
    "--host-resolver-rules=MAP * ~NOTFOUND",
    // A backgrounded renderer stops its frames, and with them lazy loading and motion.
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "--disable-background-timer-throttling",
    "about:blank",
  ];
}

/** Runs in the page: bring every lazy image into view, wait for images and fonts, report what the gate does not. */
const SETTLE_SCRIPT = `(async () => {
  const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
  const root = document.documentElement;
  for (let y = 0; y < root.scrollHeight; y += Math.max(1, window.innerHeight >> 1)) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await frame();
  }
  const images = [];
  for (const img of document.querySelectorAll('img')) {
    if (img.closest('details:not([open])')) continue;
    img.scrollIntoView({ behavior: 'instant', block: 'center' });
    await frame();
    if (!img.complete) {
      await new Promise((done) => {
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, ${IMAGE_WAIT_MS});
      });
    }
    const loaded = img.complete && img.naturalWidth > 0;
    let decoded = loaded;
    if (loaded) try { await img.decode(); } catch { decoded = false; }
    images.push({ alt: img.alt || 'image', lazy: img.loading === 'lazy', loaded, decoded });
  }
  await document.fonts.ready;
  window.scrollTo({ top: 0, behavior: 'instant' });
  await frame();
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    overflowPx: root.scrollWidth - root.clientWidth,
    visibility: document.visibilityState,
    fonts: [...document.fonts].map((face) => ({ family: face.family, status: face.status })),
    images,
  };
})()`;

export function judgeViewport(viewport: BrowserViewport, evidence: ViewportEvidence): ViewportVerdict {
  const problems: string[] = [];
  const { settled, gate } = evidence;

  const weakened = evidence.commandLine.filter((arg) => WEAKENING_SWITCH.test(arg));
  if (weakened.length > 0) problems.push(`browser ran with weakened security: ${weakened.join(" ")}`);

  if (settled.innerWidth !== viewport.width || settled.innerHeight !== viewport.height) {
    problems.push(
      `layout viewport is ${settled.innerWidth}x${settled.innerHeight}, not ${viewport.width}x${viewport.height}` +
        (viewport.mobile ? " (a phone zooms out when the page is wider than its screen or has no viewport meta)" : ""),
    );
  }
  if (settled.overflowPx > 1) problems.push(`page is ${settled.overflowPx}px wider than its viewport`);
  if (settled.visibility !== "visible") {
    problems.push(`page was ${settled.visibility}, so lazy images and motion did not run`);
  }

  const badFonts = settled.fonts.filter((face) => face.status === "error" || face.status === "loading");
  if (badFonts.length > 0) {
    problems.push(`fonts did not load: ${[...new Set(badFonts.map((face) => face.family))].join(", ")}`);
  }
  const badImages = settled.images.filter((img) => !img.loaded || !img.decoded);
  if (badImages.length > 0) {
    problems.push(`images did not load and decode: ${badImages.map((img) => img.alt).join(", ")}`);
  }
  if (evidence.networkOrigins.length > 0) {
    problems.push(`page asked the network for ${evidence.networkOrigins.join(", ")}; an issue is one self-contained file`);
  }

  if (gate?.PASS !== true) {
    const why: string[] = [];
    if (typeof gate?.overflowPx === "number" && gate.overflowPx > 1) why.push(`horizontal overflow ${gate.overflowPx}px`);
    if (gate?.brokenImgs?.length) why.push(`broken images: ${gate.brokenImgs.join(", ")}`);
    if (gate?.mottoOk === false) why.push("motto differs between header, footer and press.json");
    if (gate?.mastBad === true) why.push(`masthead canvas is ${gate.mastState}`);
    if (gate?.staleAccent === true) why.push("accent repeats a recent issue");
    problems.push(`generated gate failed: ${why.join("; ") || "it returned no verdict"}`);
  }
  if (gate && gate.width !== viewport.width) {
    problems.push(`generated gate ran at width ${String(gate.width)}, not ${viewport.width}`);
  }

  return { viewport, passed: problems.length === 0, problems, evidence };
}

/** Run `worker` over `items` with at most `limit` in flight; results keep the order of `items`. */
export async function runBounded<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  // With no lane nothing runs, and the empty slots of `results` would pass any `every`.
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError(`limit must be a whole number of at least 1, not ${limit}`);
  const results = new Array<R>(items.length);
  let next = 0;
  const lane = async (): Promise<void> => {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}

/** DevTools messages on the pipe are JSON texts, each ended by a NUL byte. */
export function splitCdpFrames(buffered: Buffer): { frames: string[]; rest: Buffer } {
  const frames: string[] = [];
  let start = 0;
  for (let end = buffered.indexOf(0, start); end >= 0; end = buffered.indexOf(0, start)) {
    frames.push(buffered.subarray(start, end).toString("utf8"));
    start = end + 1;
  }
  return { frames, rest: buffered.subarray(start) };
}

interface CdpMessage {
  id?: number;
  method?: string;
  params?: unknown;
  sessionId?: string;
  result?: unknown;
  error?: { message: string };
}

interface Waiter {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
}

class CdpPipe {
  private nextId = 0;
  private rest: Buffer = Buffer.alloc(0);
  private failure: Error | null = null;
  private readonly replies = new Map<number, Waiter>();
  private readonly events = new Map<string, Waiter>();
  private readonly listeners: ((message: CdpMessage) => void)[] = [];

  constructor(
    private readonly toBrowser: Writable,
    fromBrowser: Readable,
  ) {
    fromBrowser.on("data", (chunk: Buffer) => this.receive(chunk));
    fromBrowser.on("error", (error: Error) => this.fail(error));
    toBrowser.on("error", (error: Error) => this.fail(error));
  }

  /** Reject everything that is waiting, now and later: the browser is gone or out of time. */
  fail(error: Error): void {
    this.failure ??= error;
    for (const waiter of [...this.replies.values(), ...this.events.values()]) waiter.reject(this.failure);
    this.replies.clear();
    this.events.clear();
  }

  send<T>(method: string, params: object = {}, sessionId?: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      if (this.failure) return reject(this.failure);
      const id = ++this.nextId;
      this.replies.set(id, { resolve: (value) => resolve(value as T), reject });
      this.toBrowser.write(`${JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })}\0`);
    });
  }

  /** The next `method` event of a session. Ask before the action that causes it. */
  once(method: string, sessionId: string): Promise<unknown> {
    return new Promise((resolve, reject) => {
      if (this.failure) return reject(this.failure);
      this.events.set(`${sessionId} ${method}`, { resolve, reject });
    });
  }

  on(listener: (message: CdpMessage) => void): void {
    this.listeners.push(listener);
  }

  private receive(chunk: Buffer): void {
    const { frames, rest } = splitCdpFrames(Buffer.concat([this.rest, chunk]));
    this.rest = rest;
    for (const frame of frames) {
      let message: CdpMessage;
      try {
        message = JSON.parse(frame) as CdpMessage;
      } catch {
        this.fail(new Error("the browser sent a message that is not DevTools JSON"));
        return;
      }
      if (message.id !== undefined) {
        const waiter = this.replies.get(message.id);
        this.replies.delete(message.id);
        if (message.error) waiter?.reject(new Error(message.error.message));
        else waiter?.resolve(message.result);
        continue;
      }
      const key = `${message.sessionId} ${message.method}`;
      const waiter = this.events.get(key);
      this.events.delete(key);
      waiter?.resolve(message.params);
      for (const listener of this.listeners) listener(message);
    }
  }
}

async function evaluate<T>(cdp: CdpPipe, sessionId: string, expression: string): Promise<T> {
  const reply = await cdp.send<{
    result: { value?: T };
    exceptionDetails?: { text: string; exception?: { description?: string } };
  }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
  if (reply.exceptionDetails) {
    throw new Error(`page script failed: ${reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text}`);
  }
  return reply.result.value as T;
}

async function collectEvidence(
  cdp: CdpPipe,
  url: string,
  viewport: BrowserViewport,
  gateScript: string,
): Promise<ViewportEvidence> {
  const { product } = await cdp.send<{ product: string }>("Browser.getVersion");
  const { arguments: commandLine } = await cdp.send<{ arguments: string[] }>("Browser.getBrowserCommandLine");
  const { targetId } = await cdp.send<{ targetId: string }>("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send<{ sessionId: string }>("Target.attachToTarget", { targetId, flatten: true });

  // Every http(s) request is refused and recorded: the QA never reaches the network on the keeper's behalf.
  const networkOrigins = new Set<string>();
  const refusals: Promise<unknown>[] = [];
  cdp.on((message) => {
    if (message.method !== "Fetch.requestPaused" || message.sessionId !== sessionId) return;
    const { requestId, request } = message.params as { requestId: string; request: { url: string } };
    networkOrigins.add(new URL(request.url).origin);
    refusals.push(cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }, sessionId));
  });

  try {
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Fetch.enable", { patterns: [{ urlPattern: "http://*" }, { urlPattern: "https://*" }] }, sessionId);
    await cdp.send(
      "Emulation.setDeviceMetricsOverride",
      { width: viewport.width, height: viewport.height, deviceScaleFactor: viewport.mobile ? 2 : 1, mobile: viewport.mobile },
      sessionId,
    );
    const [navigation] = await Promise.all([
      cdp.send<{ errorText?: string }>("Page.navigate", { url }, sessionId),
      cdp.once("Page.loadEventFired", sessionId),
    ]);
    if (navigation.errorText) throw new Error(`page did not open: ${navigation.errorText}`);

    const settled = await evaluate<SettledPage>(cdp, sessionId, SETTLE_SCRIPT);
    const gate = await evaluate<BrowserGateResult | null>(cdp, sessionId, gateScript);
    await Promise.all(refusals);
    return { browser: product, commandLine, networkOrigins: [...networkOrigins].sort(), settled, gate: gate ?? null };
  } finally {
    await Promise.allSettled(refusals);
  }
}

/** End a browser that was started and delete its profile. Returns what could not be cleaned up, if anything. */
async function discardBrowser(
  child: ChildProcess | undefined,
  gone: Promise<void> | undefined,
  profileDir: string | undefined,
): Promise<string | null> {
  if (child?.pid !== undefined) {
    // The profile is thrown away, so nothing needs a graceful shutdown. A pid that has already exited
    // may belong to another process by now, so only a browser that is still running is signalled.
    if (child.exitCode === null && child.signalCode === null) {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {
        child.kill("SIGKILL");
      }
    }
    await gone;
  }
  if (profileDir === undefined) return null;
  try {
    await rm(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    return null;
  } catch (error: unknown) {
    return `the throwaway profile ${profileDir} was not removed: ${error instanceof Error ? error.message : String(error)}`;
  }
}

/** Never throws: a browser that does not start, answer or clean up is a failed verdict for its viewport. */
async function inspectViewport(
  chromePath: string,
  url: string,
  viewport: BrowserViewport,
  gateScript: string,
  timeoutMs: number,
): Promise<ViewportVerdict> {
  let profileDir: string | undefined;
  let child: ChildProcess | undefined;
  let gone: Promise<void> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let verdict: ViewportVerdict;
  try {
    profileDir = mkdtempSync(join(tmpdir(), "kami-press-qa-"));
    // detached: the browser leads its own process group, so its helpers can be killed with it.
    const browser = spawn(chromePath, chromeArgs(profileDir, viewport), {
      stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"],
      detached: true,
    });
    child = browser;
    let stderrTail = "";
    let onGone = (_error: Error): void => {};
    gone = new Promise<void>((done) => {
      browser.once("error", (error) => {
        onGone(new Error(`Chrome did not start: ${error.message}`));
        done();
      });
      browser.once("exit", (code, signal) => {
        onGone(new Error(`Chrome exited (${code ?? signal}) before it answered: ${stderrTail.trim()}`));
        done();
      });
    });
    browser.stderr?.on("data", (chunk: Buffer) => {
      stderrTail = (stderrTail + chunk.toString("utf8")).slice(-300);
    });
    const toBrowser = browser.stdio[3];
    const fromBrowser = browser.stdio[4];
    if (!toBrowser || !fromBrowser) throw new Error("Chrome gave no debugging pipe");
    const cdp = new CdpPipe(toBrowser as Writable, fromBrowser as Readable);
    onGone = (error) => cdp.fail(error);
    timer = setTimeout(() => cdp.fail(new Error(`no verdict within ${timeoutMs} ms`)), timeoutMs);
    verdict = judgeViewport(viewport, await collectEvidence(cdp, url, viewport, gateScript));
  } catch (error: unknown) {
    verdict = { viewport, passed: false, problems: [error instanceof Error ? error.message : String(error)] };
  }
  clearTimeout(timer);
  const leftover = await discardBrowser(child, gone, profileDir);
  return leftover ? { ...verdict, passed: false, problems: [...verdict.problems, leftover] } : verdict;
}

export async function runBrowserQa(options: BrowserQaOptions): Promise<BrowserQaReport> {
  const jobs = options.jobs ?? 2;
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > BROWSER_QA_VIEWPORTS.length) {
    throw new RangeError(`jobs must be a whole number from 1 to ${BROWSER_QA_VIEWPORTS.length}, not ${jobs}`);
  }
  const timeoutMs = options.timeoutMs ?? 60_000;
  if (!(timeoutMs > 0 && timeoutMs <= MAX_TIMEOUT_MS)) {
    throw new RangeError(`timeoutMs must be above 0 and at most ${MAX_TIMEOUT_MS}, not ${timeoutMs}`);
  }
  const htmlPath = resolve(options.htmlPath);
  if (!existsSync(htmlPath) || !statSync(htmlPath).isFile()) throw new Error(`Issue file not found: ${htmlPath}`);
  const chromePath = installedChrome(options.chromePath);

  const gateScript = emitBrowserGateScript(options.config, options.priorAccents);
  const url = pathToFileURL(htmlPath).href;
  const viewports = await runBounded(BROWSER_QA_VIEWPORTS, jobs, (viewport) =>
    inspectViewport(chromePath, url, viewport, gateScript, timeoutMs),
  );
  return { passed: viewports.every((verdict) => verdict.passed), viewports };
}
