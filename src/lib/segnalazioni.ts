import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { StatoSegnalazione } from "@/db/schema";
import type { UtenteCorrente } from "./auth/dal";
import { STATI_APERTI } from "./stati";

export type FiltriElenco = {
  stato?: "aperte" | "tutte" | StatoSegnalazione;
  tipologiaId?: number;
  testo?: string;
};

const LIMITE_ELENCO = 300;

/**
 * Elenco per l'area riservata. I tecnici vedono solo le segnalazioni
 * ancora aperte delle tipologie di loro competenza.
 */
export async function elencoSegnalazioni(u: UtenteCorrente, filtri: FiltriElenco) {
  const condizioni: SQL[] = [];
  if (u.ruolo === "tecnico") {
    if (u.tipologieIds.length === 0) return { righe: [], troncato: false };
    condizioni.push(inArray(schema.segnalazioni.tipologiaId, u.tipologieIds));
    condizioni.push(inArray(schema.segnalazioni.stato, STATI_APERTI));
  } else {
    const stato = filtri.stato ?? "aperte";
    if (stato === "aperte") condizioni.push(inArray(schema.segnalazioni.stato, STATI_APERTI));
    else if (stato !== "tutte") condizioni.push(eq(schema.segnalazioni.stato, stato));
  }
  if (filtri.tipologiaId) condizioni.push(eq(schema.segnalazioni.tipologiaId, filtri.tipologiaId));
  if (filtri.testo) {
    const t = `%${filtri.testo.replace(/[%_\\]/g, "\\$&")}%`;
    condizioni.push(
      or(ilike(schema.segnalazioni.indirizzo, t), ilike(schema.segnalazioni.descrizione, t))!,
    );
  }

  const righe = await db
    .select({
      id: schema.segnalazioni.id,
      numero: schema.segnalazioni.numero,
      indirizzo: schema.segnalazioni.indirizzo,
      stato: schema.segnalazioni.stato,
      creatoIl: schema.segnalazioni.creatoIl,
      tipologia: schema.tipologie.nome,
      numeroFoto: sql<number>`(select count(*)::int from ${schema.foto} where ${schema.foto.segnalazioneId} = ${schema.segnalazioni.id})`,
    })
    .from(schema.segnalazioni)
    .innerJoin(schema.tipologie, eq(schema.tipologie.id, schema.segnalazioni.tipologiaId))
    .where(condizioni.length ? and(...condizioni) : undefined)
    .orderBy(desc(schema.segnalazioni.creatoIl))
    .limit(LIMITE_ELENCO + 1);
  return { righe: righe.slice(0, LIMITE_ELENCO), troncato: righe.length > LIMITE_ELENCO };
}

export async function dettaglioSegnalazione(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [s] = await db
    .select({ segnalazione: schema.segnalazioni, tipologia: schema.tipologie })
    .from(schema.segnalazioni)
    .innerJoin(schema.tipologie, eq(schema.tipologie.id, schema.segnalazioni.tipologiaId))
    .where(eq(schema.segnalazioni.id, id));
  if (!s) return null;
  const [foto, note] = await Promise.all([
    db
      .select({ id: schema.foto.id, larghezza: schema.foto.larghezza, altezza: schema.foto.altezza })
      .from(schema.foto)
      .where(eq(schema.foto.segnalazioneId, id))
      .orderBy(asc(schema.foto.creatoIl)),
    db
      .select({
        id: schema.note.id,
        testo: schema.note.testo,
        creatoIl: schema.note.creatoIl,
        autore: schema.utenti.nome,
      })
      .from(schema.note)
      .leftJoin(schema.utenti, eq(schema.utenti.id, schema.note.autoreId))
      .where(eq(schema.note.segnalazioneId, id))
      .orderBy(asc(schema.note.creatoIl)),
  ]);
  return { ...s, foto, note };
}

export async function conteggiPerStato() {
  const righe = await db
    .select({ stato: schema.segnalazioni.stato, n: count() })
    .from(schema.segnalazioni)
    .groupBy(schema.segnalazioni.stato);
  return Object.fromEntries(righe.map((r) => [r.stato, r.n])) as Partial<Record<StatoSegnalazione, number>>;
}
