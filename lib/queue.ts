import type { DatabaseSync } from "node:sqlite";
import { transaction } from "./db";
import { assignRequests } from "./assign";
import type { Agent, Request } from "./types";
import type { NewRequest } from "./validate";

export function getAgents(db: DatabaseSync): Agent[] {
  const rows = db.prepare("SELECT * FROM agents ORDER BY id").all() as any[];
  return rows.map((row) => ({ ...row, skills: JSON.parse(row.skills) }));
}

export function getRequests(db: DatabaseSync): Request[] {
  const rows = db.prepare("SELECT * FROM requests ORDER BY createdAt, id").all() as any[];
  return rows.map((row) => ({ ...row }));
}

export function createRequest(db: DatabaseSync, data: NewRequest): Request {
  return transaction(db, () => {
    // ids look like R101, so take the biggest number and add 1
    const row = db
      .prepare("SELECT MAX(CAST(SUBSTR(id, 2) AS INTEGER)) AS max FROM requests")
      .get() as { max: number | null };

    const request: Request = {
      id: "R" + ((row.max ?? 100) + 1),
      ...data,
      createdAt: new Date().toISOString(),
      agentId: null,
      reason: null,
    };

    db.prepare(
      `INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      request.id,
      request.title,
      request.priority,
      request.createdAt,
      request.skill,
      request.effortPoints
    );

    return request;
  });
}

export function runAssignment(db: DatabaseSync) {
  // one transaction, so two clicks cannot use the same capacity twice
  return transaction(db, () => {
    const results = assignRequests(getAgents(db), getRequests(db));
    const update = db.prepare("UPDATE requests SET agentId = ?, reason = ? WHERE id = ?");

    for (const r of results) {
      update.run(r.agentId, r.reason, r.id);
    }

    return {
      assignedCount: results.filter((r) => r.agentId).length,
      unassigned: results
        .filter((r) => !r.agentId)
        .map((r) => ({ id: r.id, reason: r.reason })),
    };
  });
}
