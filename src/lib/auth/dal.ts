import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { RuoloUtente } from "@/db/schema";
import { utenteDaSessione } from "./sessione";

export type UtenteCorrente = {
  id: string;
  nome: string;
  email: string;
  ruolo: RuoloUtente;
  /** Tipologie di competenza (solo per i tecnici). */
  tipologieIds: number[];
};

/** Utente collegato, letto una sola volta per richiesta. */
export const utenteCorrente = cache(async (): Promise<UtenteCorrente | null> => {
  const u = await utenteDaSessione();
  if (!u) return null;
  const tipologie =
    u.ruolo === "tecnico"
      ? await db
          .select({ id: schema.utentiTipologie.tipologiaId })
          .from(schema.utentiTipologie)
          .where(eq(schema.utentiTipologie.utenteId, u.id))
      : [];
  return {
    id: u.id,
    nome: u.nome,
    email: u.email,
    ruolo: u.ruolo,
    tipologieIds: tipologie.map((t) => t.id),
  };
});

export async function richiediUtente(): Promise<UtenteCorrente> {
  const u = await utenteCorrente();
  if (!u) redirect("/accesso");
  return u;
}

export async function richiediAmministratore(): Promise<UtenteCorrente> {
  const u = await richiediUtente();
  if (u.ruolo !== "amministratore") redirect("/area-riservata");
  return u;
}

/** Un tecnico può operare solo sulle tipologie di sua competenza. */
export function puoVedereTipologia(u: UtenteCorrente, tipologiaId: number) {
  return u.ruolo === "amministratore" || u.tipologieIds.includes(tipologiaId);
}
