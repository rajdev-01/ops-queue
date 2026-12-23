import type { Agent, Request } from "./types";

// Returns only the requests that were unassigned, with agentId or reason filled in.
export function assignRequests(agents: Agent[], requests: Request[]) {
  // work out how much capacity each agent has left
  const remaining: Record<string, number> = {};
  for (const agent of agents) {
    remaining[agent.id] = agent.capacityPoints;
  }
  for (const request of requests) {
    if (request.agentId) {
      remaining[request.agentId] -= request.effortPoints;
    }
  }

  const waiting = requests.filter((r) => !r.agentId);

  waiting.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.id < b.id ? -1 : 1;
  });

  return waiting.map((request) => {
    const skilled = agents.filter((a) => a.skills.includes(request.skill));
    if (skilled.length === 0) {
      return { ...request, agentId: null, reason: "no_matching_skill" };
    }

    const eligible = skilled.filter((a) => remaining[a.id] >= request.effortPoints);
    if (eligible.length === 0) {
      return { ...request, agentId: null, reason: "no_capacity" };
    }

    // most capacity left first, then lowest id
    eligible.sort((a, b) => {
      if (remaining[a.id] !== remaining[b.id]) return remaining[b.id] - remaining[a.id];
      return a.id < b.id ? -1 : 1;
    });

    const chosen = eligible[0];
    remaining[chosen.id] -= request.effortPoints;
    return { ...request, agentId: chosen.id, reason: null };
  });
}
