"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { hashPassword, verificaPassword } from "@/lib/auth/password";
import {
  avviaSessioneInAttesa,
  chiudiSessione,
  generaNuovoCodice,
  sessioneInAttesa,
  verificaCodice,
} from "@/lib/auth/sessione";
import { assicuraDatiIniziali } from "@/lib/avvio";
import { consentiInvio } from "@/lib/limite-invii";
import { registra } from "@/lib/registro";
import type { StatoModulo } from "@/lib/validazione";

// Hash fittizio per rendere simili i tempi di risposta quando l'utente non esiste.
let hashFittizio: Promise<string> | null = null;

export async function accedi(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const email = String(dati.get("email") ?? "").trim().toLowerCase();
  const password = String(dati.get("password") ?? "");
  if (!email || !password) return { messaggio: "Inserisci email e password." };

  if (!(await consentiInvio(10, "accesso"))) {
    return { messaggio: "Troppi tentativi di accesso. Riprova tra un'ora." };
  }

  await assicuraDatiIniziali();
  const [utente] = await db.select().from(schema.utenti).where(eq(schema.utenti.email, email));
  hashFittizio ??= hashPassword("password-fittizia-per-tempi-costanti");
  const ok = await verificaPassword(utente?.passwordHash ?? (await hashFittizio), password);
  if (!utente || !ok || !utente.attivo) {
    await registra(utente?.id ?? null, "accesso_fallito", { email });
    return { messaggio: "Email o password non corretti." };
  }

  await avviaSessioneInAttesa(utente.id);
  redirect("/accesso/verifica");
}

export async function verifica(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const codice = String(dati.get("codice") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(codice)) return { messaggio: "Il codice è formato da 6 cifre." };
  const s = await sessioneInAttesa();
  const esito = await verificaCodice(codice);
  if (esito === "ok") {
    await registra(s?.utenteId ?? null, "accesso");
    redirect("/area-riservata");
  }
  const messaggi = {
    errato: "Codice non corretto. Riprova.",
    scaduto: "Il codice è scaduto: generane uno nuovo.",
    bloccato: "Troppi tentativi errati. Torna alla pagina di accesso e ripeti il login.",
  } as const;
  return { messaggio: messaggi[esito] };
}

export async function nuovoCodice(): Promise<void> {
  await generaNuovoCodice();
  redirect("/accesso/verifica");
}

export async function esci(): Promise<void> {
  await chiudiSessione();
  redirect("/accesso");
}
