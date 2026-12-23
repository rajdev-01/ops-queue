import { getDb } from "../../../lib/db";
import { createRequest, getRequests } from "../../../lib/queue";
import { validateRequest } from "../../../lib/validate";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(getRequests(getDb()));
}

export async function POST(req: Request) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ errors: ["Body is not valid JSON"] }, { status: 400 });
  }

  const { errors, data } = validateRequest(body);
  if (!data) {
    return Response.json({ errors }, { status: 400 });
  }

  const created = createRequest(getDb(), data);
  return Response.json(created, { status: 201 });
}
