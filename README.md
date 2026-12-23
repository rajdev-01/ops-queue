# Ops Queue

A simple request queue that assigns requests to agents.
Built with Next.js, TypeScript and SQLite.

## Run

Needs Node.js 22.13 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000

Run tests with `npm test`.

Data is saved in `data/queue.db`. Delete the `data` folder to start again.

## API

| Method | Route | Use |
| --- | --- | --- |
| GET | /api/agents | List agents |
| GET | /api/requests | List requests |
| POST | /api/requests | Add a request |
| POST | /api/assign | Run assignment |

Example body for adding a request:

```json
{ "title": "Fix login", "priority": 1, "skill": "api", "effortPoints": 2 }
```

Bad input returns status 400 with a list of errors.

## Design Notes

**Data model:** two tables, `agents` and `requests`. A request stores its agent
or the reason it is unassigned. Remaining capacity is calculated, not stored.

**Algorithm:** unassigned requests are sorted by priority, created time and ID.
Each one goes to the agent with the skill and the most capacity left
(lowest ID on a tie). The run happens in one transaction.

**Assumptions:**
- New requests show "Not run yet" until assignment is run.
- Unassigned requests are checked again on every run.
- A smaller request can be assigned after a bigger one did not fit.
- Numbers must be sent as numbers, not text.
- Capacity is not freed because requests cannot be completed.

**Improvement:** 
- add a "done" status so an agent gets capacity back.
- able to add new agents and manage agents data
- modify the status of the task and agents, making them flexible
