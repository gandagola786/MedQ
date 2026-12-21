import { drizzle } from "drizzle-orm/node-postgres";
import { drizzle as mysql } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import { Pool } from "pg";
import { sql } from "drizzle-orm";
export const isMy = !!process.env.MYSQL_URL;
export const db: ReturnType<typeof drizzle> = (
  isMy
    ? mysql(createPool({ uri: process.env.MYSQL_URL, connectionLimit: 5 }), {
        mode: "default",
      })
    : drizzle(new Pool({ connectionString: process.env.DATABASE_URL, max: 6 }))
) as ReturnType<typeof drizzle>;
let ready: Promise<any> | undefined;
export async function store() {
  ready ??= Promise.resolve(
    db.execute(
      sql.raw(
        `create table if not exists mediq_records(id varchar(190) primary key,payload ${isMy ? "longtext" : "text"} not null)`,
      ),
    ),
  ).catch((e) => {
    ready = undefined;
    throw e;
  });
  await ready;
}
export function repo(d: any = db) {
  async function query(q: any) {
    const r = await d.execute(q);
    return (isMy ? r[0] : r.rows).map((v: any) => JSON.parse(v.payload));
  }
  return {
    countStudents: async () => {
      const r = await d.execute(
        sql.raw(
          isMy
            ? `select count(*) as total from mediq_records where id like 'u:%' and JSON_UNQUOTE(JSON_EXTRACT(payload, '$.status'))='Active' and coalesce(JSON_UNQUOTE(JSON_EXTRACT(payload, '$.test')),'false')='false'`
            : `select count(*) as total from mediq_records where id like 'u:%' and payload::json->>'status'='Active' and coalesce(payload::json->>'test','false')='false'`,
        ),
      );
      return Number((isMy ? r[0] : r.rows)[0].total);
    },
    dump: async () => {
      const r = await d.execute(sql`select id,payload from mediq_records`);
      return (isMy ? r[0] : r.rows).map((v: any) => ({
        id: v.id,
        payload: JSON.parse(v.payload),
      }));
    },
    get: async (id: string, lock = false) =>
      (
        await query(
          sql`select payload from mediq_records where id=${id} ${sql.raw(lock ? "for update" : "")}`,
        )
      )[0],
    all: (prefix: string) =>
      query(
        sql`select payload from mediq_records where id like ${prefix + "%"} order by id`,
      ),
    add: (id: string, item: any) =>
      d.execute(
        sql`insert into mediq_records(id,payload) values(${id},${JSON.stringify(item)})`,
      ),
    put: (id: string, item: any) =>
      d.execute(
        sql`insert into mediq_records(id,payload) values(${id},${JSON.stringify(item)}) ${sql.raw(isMy ? "on duplicate key update payload=values(payload)" : "on conflict(id) do update set payload=excluded.payload")}`,
      ),
    del: (id: string) =>
      d.execute(sql`delete from mediq_records where id=${id}`),
  };
}
