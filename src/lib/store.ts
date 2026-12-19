import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import type { Hit } from "./stats";

// shortcut: a local SQLite file stands in for Neon; Vercel's disk doesn't keep it, so R1 swaps these two functions for Postgres.
let db: DatabaseSync | undefined;
// Opened on first use, not on import: the build loads this module in several workers at once, and they locked each other out.
function open() {
  if (db) return db;
  mkdirSync("data", { recursive: true });
  db = new DatabaseSync(process.env.PORCH_DB ?? "data/porch.db");
  db.exec("PRAGMA busy_timeout = 5000"); // wait for another process's write instead of failing at once
  db.exec("CREATE TABLE IF NOT EXISTS hits (ts INTEGER NOT NULL, kind TEXT NOT NULL, link TEXT, ref TEXT, device TEXT NOT NULL)");
  return db;
}

export function addHit(h: Hit) {
  open().prepare("INSERT INTO hits (ts, kind, link, ref, device) VALUES (?, ?, ?, ?, ?)").run(h.ts, h.kind, h.link, h.ref, h.device);
}

export function readHits(since: number): Hit[] {
  return open().prepare("SELECT ts, kind, link, ref, device FROM hits WHERE ts >= ?").all(since) as Hit[];
}
