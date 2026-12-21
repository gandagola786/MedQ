import { pgTable, varchar, text } from "drizzle-orm/pg-core";
export const records = pgTable("mediq_records", {
  id: varchar("id", { length: 190 }).primaryKey(),
  payload: text("payload").notNull(),
});
