"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Agent, Request } from "../lib/types";

const REASONS: Record<string, string> = {
  no_matching_skill: "No matching skill",
  no_capacity: "No capacity",
};

const PRIORITIES: Record<number, string> = {
  1: "P1 - High",
  2: "P2 - Medium",
  3: "P3 - Low",
};

const emptyForm = { title: "", priority: "2", skill: "api", effortPoints: "1" };

export default function Home() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  async function loadData() {
    try {
      const [agentRes, requestRes] = await Promise.all([
        fetch("/api/agents"),
        fetch("/api/requests"),
      ]);
      if (!agentRes.ok || !requestRes.ok) throw new Error();

      setAgents(await agentRes.json());
      setRequests(await requestRes.json());
    } catch {
      setError("Could not load the queue. Please refresh.");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");

    if (form.title.trim().length < 3) {
      setError("Title must be at least 3 characters");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title,
          priority: Number(form.priority),
          skill: form.skill,
          effortPoints: Number(form.effortPoints),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.errors.join(". "));
      } else {
        setMessage(`Request ${data.id} added`);
        setForm(emptyForm);
        await loadData();
      }
    } catch {
      setError("Could not add the request");
    }
    setBusy(false);
  }

  async function handleAssign() {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const res = await fetch("/api/assign", { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();

      const left = data.unassigned
        .map((u: { id: string; reason: string }) => `${u.id} (${REASONS[u.reason]})`)
        .join(", ");

      setMessage(
        `Assigned ${data.assignedCount} request(s).` + (left ? ` Still unassigned: ${left}` : "")
      );
      await loadData();
    } catch {
      setError("Assignment failed. Please try again.");
    }
    setBusy(false);
  }

  function agentName(id: string) {
    return agents.find((a) => a.id === id)?.name ?? id;
  }

  function usedPoints(agentId: string) {
    return requests
      .filter((r) => r.agentId === agentId)
      .reduce((total, r) => total + r.effortPoints, 0);
  }

  const visible = requests.filter((r) => {
    if (priorityFilter !== "all" && r.priority !== Number(priorityFilter)) return false;
    if (statusFilter === "assigned" && !r.agentId) return false;
    if (statusFilter === "unassigned" && r.agentId) return false;
    return true;
  });

  return (
    <main>
      <h1>Ops Queue</h1>

      <div className="agents">
        {agents.map((a) => (
          <div key={a.id} className="box">
            <strong>{a.name}</strong> ({a.id})
            <div>Skills: {a.skills.join(", ")}</div>
            <div>
              Used: {usedPoints(a.id)} / {a.capacityPoints} points
            </div>
          </div>
        ))}
      </div>

      <form className="box row" onSubmit={handleAdd}>
        <label className="title">
          Title
          <input
            value={form.title}
            maxLength={120}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>
        <label>
          Priority
          <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
            <option value="1">P1 - High</option>
            <option value="2">P2 - Medium</option>
            <option value="3">P3 - Low</option>
          </select>
        </label>
        <label>
          Skill
          <select value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })}>
            <option value="api">api</option>
            <option value="ui">ui</option>
            <option value="data">data</option>
            <option value="security">security</option>
          </select>
        </label>
        <label>
          Effort (1-5)
          <input
            type="number"
            min={1}
            max={5}
            required
            value={form.effortPoints}
            onChange={(e) => setForm({ ...form, effortPoints: e.target.value })}
          />
        </label>
        <button disabled={busy}>Add request</button>
      </form>

      <div className="row">
        <label>
          Filter by priority
          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="1">P1 - High</option>
            <option value="2">P2 - Medium</option>
            <option value="3">P3 - Low</option>
          </select>
        </label>
        <label>
          Filter by assignment
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </label>
        <button onClick={handleAssign} disabled={busy || loading}>
          {busy ? "Please wait..." : "Run assignment"}
        </button>
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}

      {loading ? (
        <p>Loading...</p>
      ) : visible.length === 0 ? (
        <p>No requests to show.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Request</th>
              <th>Priority</th>
              <th>Skill</th>
              <th>Effort</th>
              <th>Assignment</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id}>
                <td data-label="ID">{r.id}</td>
                <td data-label="Request">{r.title}</td>
                <td data-label="Priority">{PRIORITIES[r.priority]}</td>
                <td data-label="Skill">{r.skill}</td>
                <td data-label="Effort">{r.effortPoints}</td>
                <td data-label="Assignment">
                  {r.agentId ? (
                    <span className="success">Assigned to {agentName(r.agentId)}</span>
                  ) : r.reason ? (
                    <span className="error">Unassigned: {REASONS[r.reason]}</span>
                  ) : (
                    "Not run yet"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
