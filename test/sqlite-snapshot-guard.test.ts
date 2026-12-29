// not Bend: bun:test integration suite exercising real bun:sqlite files and node:fs copy hooks against engine/snapshot-guard/kernel.bend.
import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { copySqliteSnapshotStable, withStableSqliteSnapshot } from "../engine/sqlite_snapshot";

function createTestWalDb(dir: string): { dbPath: string; liveDb: Database } {
  const dbPath = join(dir, "state.sqlite");
  const liveDb = new Database(dbPath, { readwrite: true, create: true });
  liveDb.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE kv (k TEXT, v INT);");
  liveDb.query("INSERT INTO kv VALUES ('answer', 42)").run();
  return { dbPath, liveDb };
}

describe("sqlite_snapshot unstable-copy guard", () => {
  test("never calls opener or reader when source continuously changes across all retries", () => {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-snap-guard-"));
    const { dbPath, liveDb } = createTestWalDb(dir);
    try {
      let tick = 1_700_000_000;
      let openerCalls = 0;
      let readerCalls = 0;
      const retries: Array<{ attempt: number; error: string }> = [];

      expect(() =>
        withStableSqliteSnapshot(
          dbPath,
          (_snap, db) => {
            readerCalls += 1;
            return db.query("SELECT v FROM kv").all();
          },
          {
            attempts: 3,
            copyTries: 2,
            copyFn: (src, dst) => {
              const info = statSync(src);
              copyFileSync(src, dst);
              utimesSync(dst, info.atime, info.mtime);
              if (src === dbPath) {
                tick += 10;
                utimesSync(src, tick, tick);
              }
            },
            opener: (p) => {
              openerCalls += 1;
              return new Database(p, { readwrite: true, create: false });
            },
            onRetry: (attempt, error) => retries.push({ attempt, error }),
          },
        ),
      ).toThrow(/unstable snapshot/i);

      expect(openerCalls).toBe(0);
      expect(readerCalls).toBe(0);
      expect(retries).toHaveLength(2);
    } finally {
      liveDb.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("opens and reads exactly once when snapshot stabilizes on the final attempt", () => {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-snap-last-"));
    const { dbPath, liveDb } = createTestWalDb(dir);
    try {
      let tick = 1_700_000_000;
      let dbCopies = 0;
      let openerCalls = 0;
      let readerCalls = 0;
      const retries: number[] = [];

      const rows = withStableSqliteSnapshot(
        dbPath,
        (_snap, db) => {
          readerCalls += 1;
          return db.query("SELECT v FROM kv").all() as Array<{ v: number }>;
        },
        {
          attempts: 3,
          copyTries: 2,
          copyFn: (src, dst) => {
            const info = statSync(src);
            copyFileSync(src, dst);
            utimesSync(dst, info.atime, info.mtime);
            if (src === dbPath) {
              dbCopies += 1;
              const driftingDbCopies = 5;
              if (dbCopies <= driftingDbCopies) {
                tick += 10;
                utimesSync(src, tick, tick);
              }
            }
          },
          opener: (p) => {
            openerCalls += 1;
            const db = new Database(p, { readwrite: true, create: false });
            db.exec("PRAGMA query_only=ON");
            return db;
          },
          onRetry: (attempt) => retries.push(attempt),
        },
      );

      expect(rows).toEqual([{ v: 42 }]);
      expect(openerCalls).toBe(1);
      expect(readerCalls).toBe(1);
      expect(retries).toEqual([1, 2]);
    } finally {
      liveDb.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("fails closed on zero budgets, symlink sources, and non-torn reader errors without retrying", () => {
    const dir = mkdtempSync(join(tmpdir(), "kami-press-snap-edge-"));
    const { dbPath, liveDb } = createTestWalDb(dir);
    try {
      const dst = join(dir, "dst");
      mkdirSync(dst, { recursive: true });
      expect(copySqliteSnapshotStable(dbPath, dst, { tries: 0 })).toBe(false);

      let openerCalls = 0;
      expect(() =>
        withStableSqliteSnapshot(
          dbPath,
          () => 1,
          {
            attempts: 0,
            opener: (p) => {
              openerCalls += 1;
              return new Database(p, { readwrite: true, create: false });
            },
          },
        ),
      ).toThrow(/unstable snapshot/i);
      expect(openerCalls).toBe(0);

      let nonTornTries = 0;
      expect(() =>
        withStableSqliteSnapshot(
          dbPath,
          () => {
            nonTornTries += 1;
            throw new Error("plain application failure");
          },
          { attempts: 3 },
        ),
      ).toThrow(/plain application failure/);
      expect(nonTornTries).toBe(1);

      const linkPath = join(dir, "link.sqlite");
      symlinkSync(dbPath, linkPath);
      expect(() => copySqliteSnapshotStable(linkPath, dst)).toThrow(/non-regular source/);

      const missingPath = join(dir, "absent.sqlite");
      expect(() => copySqliteSnapshotStable(missingPath, dst)).toThrow(/missing required SQLite file/);

      const noCompanions = join(dir, "plain.sqlite");
      writeFileSync(noCompanions, "not-checked-here");
      expect(() => copySqliteSnapshotStable(noCompanions, dst, { requireCompanionFiles: true })).toThrow(
        /missing required SQLite file/,
      );
    } finally {
      liveDb.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
