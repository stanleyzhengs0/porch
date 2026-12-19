import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import type { Hit } from "./stats";

// shortcut: a local SQLite file stands in for Neon; Vercel's disk doesn't keep it, so swap these two functions before deploying.
mkdirSync("data", { recursive: true });
const db = new DatabaseSync(process.env.PORCH_DB ?? "data/porch.db");
db.exec("CREATE TABLE IF NOT EXISTS hits (ts INTEGER NOT NULL, kind TEXT NOT NULL, link TEXT, ref TEXT, device TEXT NOT NULL)");

export function addHit(h: Hit) {
  db.prepare("INSERT INTO hits (ts, kind, link, ref, device) VALUES (?, ?, ?, ?, ?)").run(h.ts, h.kind, h.link, h.ref, h.device);
}

export function readHits(since: number): Hit[] {
  return db.prepare("SELECT ts, kind, link, ref, device FROM hits WHERE ts >= ?").all(since) as Hit[];
}
