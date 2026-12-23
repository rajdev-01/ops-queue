import { getDb } from "../../../lib/db";
import { getAgents } from "../../../lib/queue";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(getAgents(getDb()));
}
