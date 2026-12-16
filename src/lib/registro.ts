import "server-only";
import { db, schema } from "@/db";

export async function registra(
  utenteId: string | null,
  azione: string,
  dettagli?: Record<string, unknown>,
) {
  await db.insert(schema.registroAttivita).values({ utenteId, azione, dettagli });
}
