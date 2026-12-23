import { hash } from "@node-rs/argon2";
import { eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "../db/schema";

/**
 * Dati iniziali condivisi dallo script di seed e dal sito stesso.
 * Nessun "server-only" qui, perché lo usa anche scripts/seed.ts.
 */
export const TIPOLOGIE_PREDEFINITE = [
  { nome: "Perdita idrica", descrizione: "Acqua che fuoriesce da tubature, tombini o dalla strada." },
  { nome: "Perdita fognaria", descrizione: "Fuoriuscite o cattivi odori da fogne e pozzetti." },
  { nome: "Buca sulla strada", descrizione: "Buche o avvallamenti pericolosi sulla carreggiata." },
  { nome: "Marciapiede rotto", descrizione: "Mattonelle sollevate, cordoli rotti, barriere per disabili." },
  { nome: "Illuminazione pubblica guasta", descrizione: "Lampioni spenti, intermittenti o danneggiati." },
  { nome: "Rifiuti abbandonati", descrizione: "Discariche abusive o rifiuti lasciati fuori dai cassonetti." },
  { nome: "Segnaletica danneggiata", descrizione: "Cartelli caduti, semafori guasti, strisce cancellate." },
  { nome: "Verde pubblico", descrizione: "Alberi pericolanti, rami caduti, erba alta, aiuole incolte." },
  { nome: "Altro", descrizione: "Qualsiasi altro problema sul territorio." },
];

type Db = PostgresJsDatabase<typeof schema>;

/** Crea le tipologie di esempio solo se la tabella è vuota. Restituisce quante ne ha create. */
export async function assicuraTipologie(db: Db): Promise<number> {
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.tipologie);
  if (n > 0) return 0;
  const create = await db
    .insert(schema.tipologie)
    .values(TIPOLOGIE_PREDEFINITE.map((t, i) => ({ ...t, ordine: (i + 1) * 10 })))
    .onConflictDoNothing({ target: schema.tipologie.nome })
    .returning({ id: schema.tipologie.id });
  return create.length;
}

/**
 * Crea il primo amministratore da ADMIN_EMAIL/ADMIN_PASSWORD, solo se non
 * esiste ancora nessun amministratore. Restituisce l'esito.
 */
export async function assicuraAmministratore(db: Db): Promise<"creato" | "presente" | "non_configurato"> {
  const esistente = await db
    .select({ id: schema.utenti.id })
    .from(schema.utenti)
    .where(eq(schema.utenti.ruolo, "amministratore"))
    .limit(1);
  if (esistente.length) return "presente";
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) return "non_configurato";
  await db
    .insert(schema.utenti)
    .values({
      email,
      nome: "Amministratore",
      ruolo: "amministratore",
      passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }),
    })
    .onConflictDoNothing({ target: schema.utenti.email });
  return "creato";
}
