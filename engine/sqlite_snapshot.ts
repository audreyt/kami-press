// not Bend: bun:sqlite Database handles and node:fs snapshot copy/stat/mkdtemp I/O; source validation, copy-pass stability, open-on-stable and torn-retry decisions live in engine/snapshot-guard/kernel.bend.
import { Database } from "bun:sqlite";
import { copyFileSync, existsSync, lstatSync, mkdtempSync, rmSync, statSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import SnapshotGuard from "./snapshot-guard/kernel.mjs";

const TORN_SQLITE_ERROR_RE = /malformed|not a database|SQLITE_CORRUPT|SQLITE_NOTADB/i;

export function isTornSqliteError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return TORN_SQLITE_ERROR_RE.test(text);
}

function defaultCopyWithTimes(source: string, destination: string): void {
  const info = statSync(source);
  copyFileSync(source, destination);
  utimesSync(destination, info.atime, info.mtime);
}

/**
 * Copy SQLite db + `-wal` + `-shm` only once sizes and mtimes hold steady across
 * the copy pass, avoiding torn WAL reads on active agent/transcript databases.
 */
export function copySqliteSnapshotStable(
  dbPath: string,
  destDir: string,
  options?: {
    tries?: number;
    copyFn?: (source: string, destination: string) => void;
    requireCompanionFiles?: boolean;
  },
): boolean {
  const tries = options?.tries ?? 5;
  const validBudget = Number.isInteger(tries) && tries > 0;
  const copyFn = options?.copyFn ?? defaultCopyWithTimes;
  const requireCompanions = options?.requireCompanionFiles ?? false;
  const sources = ["", "-wal", "-shm"].map((suffix) => dbPath + suffix);

  for (let i = 0; i < sources.length; i += 1) {
    const src = sources[i]!;
    const exists = existsSync(src);
    let regularNonSymlink = false;
    if (exists) {
      const st = lstatSync(src);
      regularNonSymlink = !st.isSymbolicLink() && st.isFile();
    }
    const action = SnapshotGuard.source_file_action(exists, regularNonSymlink, i === 0, requireCompanions);
    if (action.$ === "SaRejectNonRegular") {
      throw new Error(`sqlite_snapshot: refusing non-regular source ${src}`);
    }
    if (action.$ === "SaRejectMissing") {
      throw new Error(`sqlite_snapshot: missing required SQLite file ${src}`);
    }
  }

  if (!validBudget) {
    return SnapshotGuard.copy_step(false, false, false).$ === "CsAccept";
  }

  const signature = (): string =>
    sources
      .map((src) => {
        try {
          const st = statSync(src);
          return `${st.size}:${st.mtimeMs}`;
        } catch {
          return "absent";
        }
      })
      .join("|");

  for (let attempt = 0; attempt < tries; attempt += 1) {
    const before = signature();
    for (const src of sources) {
      const dst = join(destDir, basename(src));
      rmSync(dst, { force: true });
      if (existsSync(src)) {
        copyFn(src, dst);
      }
    }
    const step = SnapshotGuard.copy_step(validBudget, signature() === before, attempt + 1 < tries);
    if (step.$ === "CsAccept") return true;
    if (step.$ === "CsUnstable") return false;
  }
  return false;
}

function defaultReadOnlyOpener(snapshotDbPath: string): Database {
  const db = new Database(snapshotDbPath, { readwrite: true, create: false });
  db.exec("PRAGMA query_only=ON");
  return db;
}

/**
 * Read from a temporary quiet-window SQLite snapshot with bounded retries if an
 * active WAL transaction produces a torn snapshot (`SQLITE_CORRUPT` / malformed).
 */
export function withStableSqliteSnapshot<T>(
  dbPath: string,
  reader: (snapshotDbPath: string, db: Database) => T,
  options?: {
    attempts?: number;
    copyTries?: number;
    copyFn?: (source: string, destination: string) => void;
    requireCompanionFiles?: boolean;
    opener?: (snapshotDbPath: string) => Database;
    onRetry?: (attempt: number, error: string) => void;
  },
): T {
  const attempts = options?.attempts ?? 3;
  const validAttempts = Number.isInteger(attempts) && attempts > 0;
  const opener = options?.opener ?? defaultReadOnlyOpener;
  if (!validAttempts) {
    SnapshotGuard.open_step(false, false, false);
    throw new Error("sqlite_snapshot: unstable snapshot after retries");
  }
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-sqlite-"));
    try {
      const stable = copySqliteSnapshotStable(dbPath, dir, {
        ...(options?.copyTries !== undefined ? { tries: options.copyTries } : {}),
        ...(options?.copyFn !== undefined ? { copyFn: options.copyFn } : {}),
        ...(options?.requireCompanionFiles !== undefined
          ? { requireCompanionFiles: options.requireCompanionFiles }
          : {}),
      });
      const openDecision = SnapshotGuard.open_step(validAttempts, stable, attempt + 1 < attempts);
      if (!SnapshotGuard.may_open(openDecision)) {
        if (openDecision.$ === "OsRetryUnstable") {
          options?.onRetry?.(attempt + 1, "sqlite_snapshot: unstable snapshot");
          continue;
        }
        throw new Error("sqlite_snapshot: unstable snapshot after retries");
      }
      const snapPath = join(dir, basename(dbPath));
      const db = opener(snapPath);
      try {
        return reader(snapPath, db);
      } finally {
        db.close();
      }
    } catch (error) {
      const errDecision = SnapshotGuard.error_step(isTornSqliteError(error), attempt + 1 < attempts);
      if (errDecision.$ === "EsRetryTorn") {
        const msg = error instanceof Error ? error.message : String(error);
        options?.onRetry?.(attempt + 1, msg);
        continue;
      }
      throw error;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  throw new Error("sqlite_snapshot: retries exhausted");
}
