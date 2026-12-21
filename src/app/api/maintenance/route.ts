import { db, store } from "@/db";
import { cleanup } from "@/db/cleanup";
export async function POST(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`
  )
    return new Response(null, { status: 403 });
  await store();
  return Response.json({ ok: true, changed: await db.transaction(cleanup) });
}
