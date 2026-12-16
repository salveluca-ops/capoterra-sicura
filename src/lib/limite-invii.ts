import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { and, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * Limite di invii per dispositivo senza salvare l'indirizzo IP:
 * si conserva solo un'impronta HMAC che cambia ogni giorno e
 * viene cancellata dopo 48 ore.
 */
async function chiaveAnonima(ambito: string): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "sconosciuto";
  const giorno = new Date().toISOString().slice(0, 10);
  const segreto = process.env.SEGRETO_APP;
  if (!segreto) throw new Error("SEGRETO_APP non impostato");
  return createHmac("sha256", segreto).update(`${ambito}|${giorno}|${ip}`).digest("base64url");
}

/** Registra un tentativo e dice se è entro il limite orario. */
export async function consentiInvio(
  limiteOrario: number,
  ambito: "segnalazione" | "accesso" = "segnalazione",
): Promise<boolean> {
  const chiave = await chiaveAnonima(ambito);
  const ora = new Date();
  ora.setUTCMinutes(0, 0, 0);
  const [riga] = await db
    .insert(schema.limitiInvio)
    .values({ chiave, finestra: ora, conteggio: 1 })
    .onConflictDoUpdate({
      target: [schema.limitiInvio.chiave, schema.limitiInvio.finestra],
      set: { conteggio: sql`${schema.limitiInvio.conteggio} + 1` },
    })
    .returning({ conteggio: schema.limitiInvio.conteggio });
  return riga.conteggio <= limiteOrario;
}

export async function pulisciLimitiVecchi() {
  const soglia = new Date(Date.now() - 48 * 60 * 60 * 1000);
  await db
    .delete(schema.limitiInvio)
    .where(and(lt(schema.limitiInvio.finestra, soglia)));
}
