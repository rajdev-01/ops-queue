# Ops Queue

A small request queue with deterministic assignment. Next.js, TypeScript and SQLite.

## Run it

Needs Node.js 22.13 or newer. It uses the SQLite that is built into Node, so there is
nothing extra to compile. Node 22 prints an "experimental" warning for it, which is fine.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

For a production run: `npm run build` then `npm start`.

The database is created at `data/queue.db` and loaded from `seed.json` on first run.
To start over, stop the server and delete the `data` folder.

## API

| Method | Route | What it does | Status |
| --- | --- | --- | --- |
| GET | `/api/agents` | List agents | 200 |
| GET | `/api/requests` | List requests with `agentId` and `reason` | 200 |
| POST | `/api/requests` | Create a request | 201, or 400 with `errors` |
| POST | `/api/assign` | Run assignment | 200 |

Create body:

```json
{ "title": "Fix login", "priority": 1, "skill": "api", "effortPoints": 2 }
```

Assign response (`assignedCount` is for this run only):

```json
{ "assignedCount": 6, "unassigned": [{ "id": "R105", "reason": "no_matching_skill" }] }
```

## Design Notes

**Data model.** Two tables. `agents` has id, name, skills (stored as a JSON string) and
capacityPoints. `requests` has the request fields plus `agentId` and `reason`.
Remaining capacity is not stored. It is calculated from assigned requests, so it cannot
get out of sync.

**Algorithm.** Take unassigned requests and sort them by priority, createdAt and ID.
For each one, find agents with the skill, then those with enough capacity, and pick the
one with the most capacity left (lowest ID on a tie). This is the same as "most left
after assignment", because the effort is the same for every candidate. The whole run is
one database transaction.

**Assumptions.**
- A request that has not been through a run shows "Not run yet" and counts as unassigned in the filter.
- Unassigned requests are checked again on every run. Existing assignments never change.
- A smaller, lower priority request can be assigned after a bigger one did not fit.
- Titles are trimmed before the length check.
- Numbers must be sent as numbers, so `"1"` is rejected.
- Extra fields such as `id` or `createdAt` are ignored.
- New IDs continue from the seed (R110, R111, ...).
- Requests are not completed or deleted, so capacity is never freed.

**One improvement with more time.** Add a "done" status for requests so that finishing
work frees up the agent's capacity.
