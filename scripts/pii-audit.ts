#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

export interface PiiFinding {
  file: string;
  line: number;
  rule: string;
  excerpt: string;
}

const TEXT_EXTS = new Set([
  ".md", ".ts", ".tsx", ".js", ".mjs", ".cjs", ".json", ".html", ".css", ".sh", ".txt", ".bend", ".antt", ".yml", ".yaml",
]);

const SKIP_DIRS = new Set([".git", "node_modules", ".cache", "dist", "build"]);

// Construct machine-path and token regexes dynamically so this auditor file stays clean under self-scan.
const USER_HOME_PATH_RE = new RegExp(`/(?:Users|home)/[A-Za-z0-9._-]+/`, "gu");
const AGENT_STATE_RE = new RegExp(
  `${"openclaw"}-agent\\.${"sqlite"}|\\.${"openclaw"}/${"workspace"}|${"signal"}-cli-[a-z0-9-]+`,
  "giu",
);
const SECRET_PREFIX_RE = new RegExp(
  `\\b(?:${"sk"}-[A-Za-z0-9_-]{16,}|${"ghp"}_[A-Za-z0-9]{20,}|${"glpat"}-[A-Za-z0-9_-]{16,}|${"xoxb"}-[A-Za-z0-9-]+)\\b`,
  "gu",
);
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/gu;
const PHONE_RE = /(?:\+1[-.\s]?)?(?:\(?[2-9]\d{2}\)?[-.\s])\d{3}[-.\s]\d{4}\b/gu;
const BASE64_IMG_RE = /data:image\/([a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)/giu;

export function loadDenylist(denylistPath: string): string[] {
  const full = resolve(denylistPath);
  if (!existsSync(full)) {
    throw new Error(`Denylist file does not exist: ${full}`);
  }
  return readFileSync(full, "utf8")
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

export function scanContentForPii(
  relPath: string,
  content: string,
  denylist: readonly string[] = [],
): PiiFinding[] {
  const findings: PiiFinding[] = [];
  const lines = content.split(/\r?\n/u);

  for (let i = 0; i < lines.length; i += 1) {
    const lineNo = i + 1;
    const line = lines[i];

    for (const m of line.matchAll(EMAIL_RE)) {
      if (!/@example\.(?:com|org|net)$/iu.test(m[0])) {
        findings.push({ file: relPath, line: lineNo, rule: "non-example-email", excerpt: m[0] });
      }
    }

    for (const m of line.matchAll(PHONE_RE)) {
      if (!/555[-.\s]?01\d{2}/u.test(m[0])) {
        findings.push({ file: relPath, line: lineNo, rule: "non-fictional-phone", excerpt: m[0] });
      }
    }

    for (const m of line.matchAll(USER_HOME_PATH_RE)) {
      findings.push({ file: relPath, line: lineNo, rule: "machine-home-path", excerpt: m[0] });
    }

    for (const m of line.matchAll(AGENT_STATE_RE)) {
      findings.push({ file: relPath, line: lineNo, rule: "agent-private-state-path", excerpt: m[0] });
    }

    for (const m of line.matchAll(SECRET_PREFIX_RE)) {
      findings.push({ file: relPath, line: lineNo, rule: "credential-token-prefix", excerpt: `${m[0].slice(0, 8)}...` });
    }

    for (const term of denylist) {
      if (term && line.includes(term)) {
        findings.push({ file: relPath, line: lineNo, rule: "denylist-term", excerpt: `[redacted:${term.length}ch]` });
      }
    }
  }

  for (const m of content.matchAll(BASE64_IMG_RE)) {
    const raw = Buffer.from(m[2].replace(/\s+/gu, ""), "base64").toString("latin1");
    for (const tag of ["Exif", "Photoshop", "IPTC", "http://ns.adobe.com"]) {
      if (raw.includes(tag)) {
        findings.push({ file: relPath, line: 1, rule: "embedded-image-metadata", excerpt: tag });
      }
    }
  }

  return findings;
}

export function auditDirectory(
  rootDir: string,
  options?: { denylist?: readonly string[] },
): PiiFinding[] {
  const root = resolve(rootDir);
  const denylist = options?.denylist ?? [];
  const findings: PiiFinding[] = [];

  function walk(dir: string): void {
    for (const entry of readdirSync(dir).sort()) {
      if (SKIP_DIRS.has(entry)) continue;
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
        continue;
      }
      if (!st.isFile() || !TEXT_EXTS.has(extname(entry))) continue;
      const rel = relative(root, full);
      const content = readFileSync(full, "utf8");
      findings.push(...scanContentForPii(rel, content, denylist));
    }
  }

  walk(root);
  return findings;
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const target = argv.find((a) => !a.startsWith("-")) ?? ".";
  const denyIdx = argv.indexOf("--denylist");
  const denyFile =
    denyIdx >= 0 && denyIdx + 1 < argv.length
      ? argv[denyIdx + 1]
      : process.env["KAMI_PRESS_PII_DENYLIST"];
  const denylist = denyFile ? loadDenylist(denyFile) : [];
  const hits = auditDirectory(resolve(target), { denylist });
  if (hits.length > 0) {
    for (const hit of hits) {
      console.error(`PII/LEAK  ${hit.file}:${hit.line} [${hit.rule}] ${hit.excerpt}`);
    }
    process.exit(1);
  }
  console.log(`pii-audit: clean (0 findings across ${resolve(target)})`);
}
