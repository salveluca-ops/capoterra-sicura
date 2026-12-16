import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalPerDb = globalThis as unknown as { sql?: postgres.Sql };

function connetti() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL non impostata");
  // prepare: false permette l'uso dei pooler in modalità transazione (Neon, Supabase).
  return postgres(url, { max: 5, prepare: false });
}

const sql = globalPerDb.sql ?? connetti();
if (process.env.NODE_ENV !== "production") globalPerDb.sql = sql;

export const db = drizzle(sql, { schema, casing: undefined });
export { schema };
