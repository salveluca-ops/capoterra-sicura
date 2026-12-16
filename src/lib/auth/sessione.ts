import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { and, eq, gt, lt } from "drizzle-orm";
import { db, schema } from "@/db";

export const COOKIE_SESSIONE = "cs_sessione";
const DURATA_ATTESA_2FA_MS = 10 * 60 * 1000;
const DURATA_CODICE_MS = 5 * 60 * 1000;
const DURATA_SESSIONE_MS = 8 * 60 * 60 * 1000;
export const TENTATIVI_MASSIMI = 5;

const impronta = (valore: string) => createHash("sha256").update(valore).digest("hex");

export function modalitaDueFattori(): "simulato" | "totp" {
  return process.env.DUE_FATTORI_MODALITA === "totp" ? "totp" : "simulato";
}

async function impostaCookie(token: string, scadenza: Date) {
  (await cookies()).set(COOKIE_SESSIONE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: scadenza,
  });
}

async function tokenDalCookie() {
  // La sessione dipende dall'ora corrente: va letta solo durante la richiesta,
  // mai in un prerender.
  await connection();
  return (await cookies()).get(COOKIE_SESSIONE)?.value ?? null;
}

/** Primo passo, dopo la password corretta: sessione in attesa del secondo fattore. */
export async function avviaSessioneInAttesa(utenteId: string) {
  const token = randomBytes(32).toString("base64url");
  const scadenza = new Date(Date.now() + DURATA_ATTESA_2FA_MS);
  await db.insert(schema.sessioni).values({
    id: impronta(token),
    utenteId,
    stato: "in_attesa_2fa",
    scadenza,
  });
  await impostaCookie(token, scadenza);
  await generaNuovoCodice(token);
}

/**
 * Genera il codice a 6 cifre. In modalità "simulato" il codice viene anche
 * salvato in chiaro per mostrarlo a video; con Google Authenticator (versione
 * definitiva) il codice lo calcolerà l'app sul telefono.
 */
export async function generaNuovoCodice(tokenNoto?: string) {
  const token = tokenNoto ?? (await tokenDalCookie());
  if (!token) return;
  const codice = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db
    .update(schema.sessioni)
    .set({
      codiceHash: impronta(`${token}:${codice}`),
      codiceSimulato: modalitaDueFattori() === "simulato" ? codice : null,
      codiceScadenza: new Date(Date.now() + DURATA_CODICE_MS),
      tentativi: 0,
    })
    .where(and(eq(schema.sessioni.id, impronta(token)), eq(schema.sessioni.stato, "in_attesa_2fa")));
}

export async function sessioneInAttesa() {
  const token = await tokenDalCookie();
  if (!token) return null;
  const [s] = await db
    .select()
    .from(schema.sessioni)
    .where(
      and(
        eq(schema.sessioni.id, impronta(token)),
        eq(schema.sessioni.stato, "in_attesa_2fa"),
        gt(schema.sessioni.scadenza, new Date()),
      ),
    );
  return s ?? null;
}

export type EsitoCodice = "ok" | "errato" | "scaduto" | "bloccato";

/** Secondo passo: verifica il codice e rende attiva la sessione. */
export async function verificaCodice(codice: string): Promise<EsitoCodice> {
  const token = await tokenDalCookie();
  const s = await sessioneInAttesa();
  if (!token || !s || !s.codiceHash || !s.codiceScadenza) return "scaduto";
  if (s.tentativi >= TENTATIVI_MASSIMI) return "bloccato";
  if (s.codiceScadenza < new Date()) return "scaduto";

  const atteso = Buffer.from(s.codiceHash);
  const ricevuto = Buffer.from(impronta(`${token}:${codice.trim()}`));
  const corretto = atteso.length === ricevuto.length && timingSafeEqual(atteso, ricevuto);
  if (!corretto) {
    await db
      .update(schema.sessioni)
      .set({ tentativi: s.tentativi + 1 })
      .where(eq(schema.sessioni.id, s.id));
    return s.tentativi + 1 >= TENTATIVI_MASSIMI ? "bloccato" : "errato";
  }

  // Nuovo token dopo il secondo fattore: evita il riuso della sessione parziale.
  const nuovoToken = randomBytes(32).toString("base64url");
  const scadenza = new Date(Date.now() + DURATA_SESSIONE_MS);
  await db.transaction(async (tx) => {
    await tx.delete(schema.sessioni).where(eq(schema.sessioni.id, s.id));
    await tx.insert(schema.sessioni).values({
      id: impronta(nuovoToken),
      utenteId: s.utenteId,
      stato: "attiva",
      scadenza,
    });
    await tx
      .update(schema.utenti)
      .set({ ultimoAccesso: new Date() })
      .where(eq(schema.utenti.id, s.utenteId));
  });
  await impostaCookie(nuovoToken, scadenza);
  return "ok";
}

/** Utente della sessione attiva, o null. */
export async function utenteDaSessione() {
  const token = await tokenDalCookie();
  if (!token) return null;
  const [riga] = await db
    .select({ utente: schema.utenti })
    .from(schema.sessioni)
    .innerJoin(schema.utenti, eq(schema.utenti.id, schema.sessioni.utenteId))
    .where(
      and(
        eq(schema.sessioni.id, impronta(token)),
        eq(schema.sessioni.stato, "attiva"),
        gt(schema.sessioni.scadenza, new Date()),
        eq(schema.utenti.attivo, true),
      ),
    );
  return riga?.utente ?? null;
}

export async function chiudiSessione() {
  const token = await tokenDalCookie();
  if (token) {
    await db.delete(schema.sessioni).where(eq(schema.sessioni.id, impronta(token)));
  }
  (await cookies()).delete(COOKIE_SESSIONE);
}

export async function chiudiSessioniUtente(utenteId: string) {
  await db.delete(schema.sessioni).where(eq(schema.sessioni.utenteId, utenteId));
}

export async function pulisciSessioniScadute() {
  await db.delete(schema.sessioni).where(lt(schema.sessioni.scadenza, new Date()));
}
