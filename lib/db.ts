import { DatabaseSync } from "node:sqlite";
import fs from "fs";
import path from "path";
import seed from "../seed.json";
// const folder = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data");
export function createDb(file: string) {
  const db = new DatabaseSync(file);

  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      skills TEXT NOT NULL,
      capacityPoints INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      skill TEXT NOT NULL,
      effortPoints INTEGER NOT NULL,
      agentId TEXT REFERENCES agents(id),
      reason TEXT
    );
  `);

  seedDb(db);
  return db;
}

// runs fn inside a transaction, so either everything is saved or nothing is
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

// only runs when the database is empty
function seedDb(db: DatabaseSync) {
  const insertAgent = db.prepare(
    "INSERT INTO agents (id, name, skills, capacityPoints) VALUES (?, ?, ?, ?)"
  );
  const insertRequest = db.prepare(
    "INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints) VALUES (?, ?, ?, ?, ?, ?)"
  );

  transaction(db, () => {
    const row = db.prepare("SELECT COUNT(*) AS count FROM agents").get() as { count: number };
    if (row.count > 0) return;

    for (const a of seed.agents) {
      insertAgent.run(a.id, a.name, JSON.stringify(a.skills), a.capacityPoints);
    }
    for (const r of seed.requests) {
      insertRequest.run(r.id, r.title, r.priority, r.createdAt, r.skill, r.effortPoints);
    }
  });
}

let db: DatabaseSync | null = null;

export function getDb() {
  if (!db) {
    const folder = process.env.VERCEL ? "/tmp" : path.join(process.cwd(), "data");
    fs.mkdirSync(folder, { recursive: true });
    db = createDb(path.join(folder, "queue.db"));
  }
  return db;
}
