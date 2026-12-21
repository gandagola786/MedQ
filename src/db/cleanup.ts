import { sql } from "drizzle-orm";
import { isMy, repo } from "@/db";
export async function cleanup(tx: any) {
  const now = Date.now(),
    { del, put } = repo(tx);
  let changed = 0;
  for (const prefix of ["c:", "last:", "limit:", "v:", "s:", "u:"]) {
    const rows = await tx.execute(
      sql`select id,payload from mediq_records where id like ${prefix + "%"} for update`,
    );
    for (const r of isMy ? rows[0] : rows.rows) {
      const x = JSON.parse(r.payload);
      if (prefix === "u:") {
        let dirty = false;
        if (x.otp?.time < now - 86400000) {
          delete x.otp;
          dirty = true;
        }
        if (x.current?.started < now - 30 * 86400000) {
          delete x.current;
          dirty = true;
        }
        if (dirty) {
          await put(r.id, x);
          changed++;
        }
      } else if (
        (x.until ?? x.expires ?? x.time + 7 * 86400000) < now &&
        !x.used
      ) {
        await del(r.id);
        changed++;
      }
    }
  }
  return changed;
}
