"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { RuoloUtente, StatoSegnalazione } from "@/db/schema";
import {
  puoVedereTipologia,
  richiediAmministratore,
  richiediUtente,
  type UtenteCorrente,
} from "@/lib/auth/dal";
import { generaPasswordProvvisoria, hashPassword, verificaPassword } from "@/lib/auth/password";
import { chiudiSessioniUtente } from "@/lib/auth/sessione";
import { codiceSegnalazione } from "@/lib/codice";
import { giornoPrecedente } from "@/lib/date";
import { sfocaRiquadri } from "@/lib/foto";
import { DEFINIZIONI_IMPOSTAZIONI, leggiImpostazioni, type ChiaveImpostazione } from "@/lib/impostazioni";
import { emailCambioStato } from "@/lib/notifiche";
import { registra } from "@/lib/registro";
import { inviaReportGiornaliero } from "@/lib/report";
import { STATI_CONSENTITI, isChiuso } from "@/lib/stati";
import {
  analizzaEmails,
  erroriDaZod,
  schemaPassword,
  type StatoModulo,
} from "@/lib/validazione";

const aggiorna = () => revalidatePath("/area-riservata", "layout");

async function segnalazioneAccessibile(u: UtenteCorrente, id: string) {
  const [s] = await db.select().from(schema.segnalazioni).where(eq(schema.segnalazioni.id, id));
  if (!s || !puoVedereTipologia(u, s.tipologiaId)) return null;
  return s;
}

/** Avvisa il cittadino (se ha lasciato l'email) dopo la risposta. */
function notificaCittadino(s: typeof schema.segnalazioni.$inferSelect, stato: StatoSegnalazione) {
  if (!s.emailContatto || stato === "nuova") return;
  const email = s.emailContatto;
  after(async () => {
    try {
      const [t] = await db.select().from(schema.tipologie).where(eq(schema.tipologie.id, s.tipologiaId));
      const imp = await leggiImpostazioni();
      await emailCambioStato({
        a: email,
        codice: codiceSegnalazione(s.numero, s.creatoIl),
        tipologia: t?.nome ?? "",
        indirizzo: s.indirizzo,
        stato,
        nomeSito: imp.nome_sito,
      });
    } catch (e) {
      console.error("Invio email di aggiornamento non riuscito", e);
    }
  });
}

// ---------------------------------------------------------------- segnalazioni

export async function cambiaStato(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediUtente();
  const s = await segnalazioneAccessibile(u, id);
  if (!s) return { messaggio: "Segnalazione non trovata o non di tua competenza." };
  const stato = String(dati.get("stato") ?? "") as StatoSegnalazione;
  if (!STATI_CONSENTITI[u.ruolo].includes(stato)) return { messaggio: "Stato non consentito." };
  if (u.ruolo === "tecnico" && isChiuso(s.stato)) {
    return { messaggio: "La segnalazione è già chiusa." };
  }
  if (stato === s.stato) return { messaggio: "La segnalazione è già in questo stato." };

  const chiusa = isChiuso(stato);
  await db
    .update(schema.segnalazioni)
    .set({
      stato,
      aggiornatoIl: new Date(),
      chiusoIl: chiusa ? new Date() : null,
      // GDPR: l'email del cittadino serve solo finché la segnalazione è aperta.
      ...(chiusa ? { emailContatto: null } : {}),
    })
    .where(eq(schema.segnalazioni.id, id));
  await registra(u.id, "cambio_stato", { segnalazione: id, da: s.stato, a: stato });
  notificaCittadino(s, stato);
  aggiorna();
  return { ok: true, messaggio: "Stato aggiornato." };
}

export async function aggiungiNota(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediUtente();
  const s = await segnalazioneAccessibile(u, id);
  if (!s) return { messaggio: "Segnalazione non trovata o non di tua competenza." };
  const testo = String(dati.get("testo") ?? "").trim();
  if (!testo) return { messaggio: "Scrivi il testo della nota." };
  if (testo.length > 2000) return { messaggio: "La nota può avere al massimo 2000 caratteri." };
  await db.insert(schema.note).values({ segnalazioneId: id, autoreId: u.id, testo });
  await registra(u.id, "nota_aggiunta", { segnalazione: id });
  aggiorna();
  return { ok: true, messaggio: "Nota aggiunta." };
}

const schemaModificaSegnalazione = z.object({
  tipologiaId: z.coerce.number().int().positive("Scegli una tipologia"),
  indirizzo: z.string().trim().min(3, "Indirizzo troppo corto").max(200),
  descrizione: z.string().trim().max(2000),
  emailContatto: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => v === "" || z.email().safeParse(v).success, "Email non valida"),
  stato: z.enum(["nuova", "in_attesa", "risolta", "respinta", "duplicata"]),
});

export async function modificaSegnalazione(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const [s] = await db.select().from(schema.segnalazioni).where(eq(schema.segnalazioni.id, id));
  if (!s) return { messaggio: "Segnalazione non trovata." };
  const esito = schemaModificaSegnalazione.safeParse(Object.fromEntries(dati));
  if (!esito.success) return { errori: erroriDaZod(esito.error) };
  const v = esito.data;
  const chiusa = isChiuso(v.stato);
  const cambioStato = v.stato !== s.stato;
  await db
    .update(schema.segnalazioni)
    .set({
      tipologiaId: v.tipologiaId,
      indirizzo: v.indirizzo,
      descrizione: v.descrizione || null,
      emailContatto: chiusa && cambioStato ? null : v.emailContatto || null,
      stato: v.stato,
      aggiornatoIl: new Date(),
      chiusoIl: chiusa ? (s.chiusoIl ?? new Date()) : null,
    })
    .where(eq(schema.segnalazioni.id, id));
  // L'email del cittadino non finisce nel registro, così la cancellazione è effettiva.
  const { emailContatto: _e1, ...campi } = v;
  await registra(u.id, "segnalazione_modificata", {
    segnalazione: id,
    campi,
    precedente: { tipologiaId: s.tipologiaId, indirizzo: s.indirizzo, descrizione: s.descrizione, stato: s.stato },
  });
  if (cambioStato) notificaCittadino({ ...s, emailContatto: v.emailContatto || null }, v.stato);
  aggiorna();
  return { ok: true, messaggio: "Modifiche salvate." };
}

export async function eliminaSegnalazione(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  if (dati.get("conferma") !== "on") {
    return { messaggio: "Spunta la casella di conferma per eliminare la segnalazione." };
  }
  const [s] = await db
    .delete(schema.segnalazioni)
    .where(eq(schema.segnalazioni.id, id))
    .returning({ numero: schema.segnalazioni.numero, creatoIl: schema.segnalazioni.creatoIl });
  if (s) await registra(u.id, "segnalazione_eliminata", { segnalazione: id, codice: codiceSegnalazione(s.numero, s.creatoIl) });
  aggiorna();
  redirect("/area-riservata");
}

export async function eliminaFoto(fotoId: string): Promise<void> {
  const u = await richiediAmministratore();
  const [f] = await db.delete(schema.foto).where(eq(schema.foto.id, fotoId)).returning({ s: schema.foto.segnalazioneId });
  if (f) await registra(u.id, "foto_eliminata", { segnalazione: f.s, foto: fotoId });
  aggiorna();
}

const schemaRiquadri = z
  .array(
    z.object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      l: z.number().min(0.005).max(1),
      a: z.number().min(0.005).max(1),
    }),
  )
  .min(1, "Disegna almeno un riquadro sulla foto.")
  .max(30, "Massimo 30 riquadri per volta.");

/** Sfoca le zone indicate e sostituisce la foto: l'originale non resta da nessuna parte. */
export async function sfocaFoto(fotoId: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  let grezzi: unknown;
  try {
    grezzi = JSON.parse(String(dati.get("riquadri") ?? "[]"));
  } catch {
    return { messaggio: "Riquadri non validi." };
  }
  const esito = schemaRiquadri.safeParse(grezzi);
  if (!esito.success) return { messaggio: esito.error.issues[0]?.message ?? "Riquadri non validi." };
  const [f] = await db.select().from(schema.foto).where(eq(schema.foto.id, fotoId));
  if (!f) return { messaggio: "Foto non trovata." };
  const nuova = await sfocaRiquadri(f.dati, esito.data);
  await db
    .update(schema.foto)
    .set({ dati: nuova.dati, larghezza: nuova.larghezza, altezza: nuova.altezza, tipoMime: "image/jpeg" })
    .where(eq(schema.foto.id, fotoId));
  await registra(u.id, "foto_sfocata", { segnalazione: f.segnalazioneId, foto: fotoId, riquadri: esito.data.length });
  aggiorna();
  return { ok: true, messaggio: "Foto sfocata." };
}

// ------------------------------------------------------------------ tipologie

const schemaTipologia = z.object({
  nome: z.string().trim().min(2, "Nome troppo corto").max(80),
  descrizione: z.string().trim().max(300),
  ordine: z.coerce.number().int().min(0).max(999).default(0),
});

function leggiTipologia(dati: FormData) {
  const esito = schemaTipologia.safeParse({
    nome: dati.get("nome"),
    descrizione: dati.get("descrizione") ?? "",
    ordine: dati.get("ordine") || 0,
  });
  const emails = analizzaEmails(String(dati.get("emailDestinatari") ?? ""));
  return { esito, emails, attiva: dati.get("attiva") === "on" };
}

export async function creaTipologia(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const { esito, emails, attiva } = leggiTipologia(dati);
  if (!esito.success) return { errori: erroriDaZod(esito.error) };
  if (emails.errate.length) return { messaggio: `Email non valide: ${emails.errate.join(", ")}` };
  try {
    await db.insert(schema.tipologie).values({
      nome: esito.data.nome,
      descrizione: esito.data.descrizione || null,
      ordine: esito.data.ordine,
      emailDestinatari: emails.valide,
      attiva,
    });
  } catch {
    return { messaggio: "Esiste già una tipologia con questo nome." };
  }
  await registra(u.id, "tipologia_creata", { nome: esito.data.nome });
  aggiorna();
  return { ok: true, messaggio: `Tipologia "${esito.data.nome}" aggiunta.` };
}

export async function modificaTipologia(id: number, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const { esito, emails, attiva } = leggiTipologia(dati);
  if (!esito.success) return { errori: erroriDaZod(esito.error) };
  if (emails.errate.length) return { messaggio: `Email non valide: ${emails.errate.join(", ")}` };
  try {
    await db
      .update(schema.tipologie)
      .set({
        nome: esito.data.nome,
        descrizione: esito.data.descrizione || null,
        ordine: esito.data.ordine,
        emailDestinatari: emails.valide,
        attiva,
      })
      .where(eq(schema.tipologie.id, id));
  } catch {
    return { messaggio: "Esiste già una tipologia con questo nome." };
  }
  await registra(u.id, "tipologia_modificata", { id, ...esito.data, emailDestinatari: emails.valide, attiva });
  aggiorna();
  return { ok: true, messaggio: "Tipologia salvata." };
}

export async function eliminaTipologia(id: number, _prec: StatoModulo): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.segnalazioni)
    .where(eq(schema.segnalazioni.tipologiaId, id));
  if (n > 0) {
    return {
      messaggio: `Ci sono ${n} segnalazioni con questa tipologia: non si può eliminare. Puoi disattivarla togliendo la spunta "Attiva".`,
    };
  }
  await db.delete(schema.tipologie).where(eq(schema.tipologie.id, id));
  await registra(u.id, "tipologia_eliminata", { id });
  aggiorna();
  return { ok: true, messaggio: "Tipologia eliminata." };
}

// --------------------------------------------------------------------- utenti

const schemaUtente = z.object({
  nome: z.string().trim().min(2, "Nome troppo corto").max(100),
  email: z.email("Email non valida").trim().toLowerCase(),
  ruolo: z.enum(["amministratore", "tecnico"]),
});

function tipologieDaForm(dati: FormData) {
  return dati
    .getAll("tipologie")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);
}

async function salvaTipologieUtente(utenteId: string, ruolo: RuoloUtente, ids: number[]) {
  await db.delete(schema.utentiTipologie).where(eq(schema.utentiTipologie.utenteId, utenteId));
  if (ruolo === "tecnico" && ids.length) {
    await db.insert(schema.utentiTipologie).values(ids.map((tipologiaId) => ({ utenteId, tipologiaId })));
  }
}

export async function creaUtente(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const esito = schemaUtente.safeParse({
    nome: dati.get("nome"),
    email: String(dati.get("email") ?? "").trim(),
    ruolo: dati.get("ruolo"),
  });
  if (!esito.success) return { errori: erroriDaZod(esito.error) };
  const password = generaPasswordProvvisoria();
  let nuovoId: string;
  try {
    const [nuovo] = await db
      .insert(schema.utenti)
      .values({ ...esito.data, passwordHash: await hashPassword(password) })
      .returning({ id: schema.utenti.id });
    nuovoId = nuovo.id;
  } catch {
    return { messaggio: "Esiste già un utente con questa email." };
  }
  await salvaTipologieUtente(nuovoId, esito.data.ruolo, tipologieDaForm(dati));
  await registra(u.id, "utente_creato", { utente: nuovoId, email: esito.data.email, ruolo: esito.data.ruolo });
  aggiorna();
  return {
    ok: true,
    messaggio: `Utente creato. Password provvisoria (comunicala in modo riservato, non verrà più mostrata):\n${password}`,
  };
}

export async function modificaUtente(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const esito = schemaUtente.safeParse({
    nome: dati.get("nome"),
    email: String(dati.get("email") ?? "").trim(),
    ruolo: dati.get("ruolo"),
  });
  if (!esito.success) return { errori: erroriDaZod(esito.error) };
  const attivo = dati.get("attivo") === "on";
  if (id === u.id && (!attivo || esito.data.ruolo !== "amministratore")) {
    return { messaggio: "Non puoi disattivare il tuo account né togliere a te stesso il ruolo di amministratore." };
  }
  try {
    await db.update(schema.utenti).set({ ...esito.data, attivo }).where(eq(schema.utenti.id, id));
  } catch {
    return { messaggio: "Esiste già un utente con questa email." };
  }
  await salvaTipologieUtente(id, esito.data.ruolo, tipologieDaForm(dati));
  if (!attivo) await chiudiSessioniUtente(id);
  await registra(u.id, "utente_modificato", { utente: id, ...esito.data, attivo });
  aggiorna();
  return { ok: true, messaggio: "Utente salvato." };
}

export async function reimpostaPassword(id: string, _prec: StatoModulo): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const password = generaPasswordProvvisoria();
  await db
    .update(schema.utenti)
    .set({ passwordHash: await hashPassword(password) })
    .where(eq(schema.utenti.id, id));
  await chiudiSessioniUtente(id);
  await registra(u.id, "password_reimpostata", { utente: id });
  return { ok: true, messaggio: `Nuova password provvisoria:\n${password}` };
}

export async function eliminaUtente(id: string, _prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  if (id === u.id) return { messaggio: "Non puoi eliminare il tuo account." };
  if (dati.get("conferma") !== "on") return { messaggio: "Spunta la casella di conferma." };
  await db.delete(schema.utenti).where(and(eq(schema.utenti.id, id), ne(schema.utenti.id, u.id)));
  await registra(u.id, "utente_eliminato", { utente: id });
  aggiorna();
  return { ok: true, messaggio: "Utente eliminato." };
}

// --------------------------------------------------------------- impostazioni

export async function salvaImpostazioni(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const valori: { chiave: string; valore: string }[] = [];
  for (const [chiave, def] of Object.entries(DEFINIZIONI_IMPOSTAZIONI)) {
    const grezzo = dati.get(chiave);
    if (grezzo === null && def.tipo !== "booleano") continue;
    let valore = String(grezzo ?? "").trim();
    if (def.tipo === "booleano") valore = grezzo === "on" ? "si" : "no";
    if (def.tipo === "numero" && !/^\d+$/.test(valore)) {
      return { messaggio: `"${def.etichetta}" deve essere un numero intero.` };
    }
    if (valore.length > 2000) return { messaggio: `"${def.etichetta}" è troppo lungo.` };
    valori.push({ chiave: chiave as ChiaveImpostazione, valore });
  }
  await db.transaction(async (tx) => {
    for (const v of valori) {
      await tx
        .insert(schema.impostazioni)
        .values(v)
        .onConflictDoUpdate({ target: schema.impostazioni.chiave, set: { valore: v.valore } });
    }
  });
  await registra(u.id, "impostazioni_modificate", Object.fromEntries(valori.map((v) => [v.chiave, v.valore])));
  revalidatePath("/", "layout");
  return { ok: true, messaggio: "Impostazioni salvate." };
}

// --------------------------------------------------------------------- report

export async function inviaReportOra(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediAmministratore();
  const giorno = String(dati.get("giorno") ?? "") || giornoPrecedente();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(giorno)) return { messaggio: "Data non valida." };
  const esito = await inviaReportGiornaliero(giorno, { forza: true });
  await registra(u.id, "report_inviato_manualmente", esito);
  aggiorna();
  const righe = [
    ...esito.inviati.map((i) => `✓ ${i.tipologia}: ${i.segnalazioni} segnalazioni a ${i.destinatari} indirizzi`),
    ...esito.saltati.map((s) => `– ${s.tipologia}: ${s.motivo}`),
  ];
  return { ok: true, messaggio: `Report del ${giorno}:\n${righe.join("\n")}` };
}

// -------------------------------------------------------------------- profilo

export async function cambiaPassword(_prec: StatoModulo, dati: FormData): Promise<StatoModulo> {
  const u = await richiediUtente();
  const attuale = String(dati.get("attuale") ?? "");
  const nuova = String(dati.get("nuova") ?? "");
  const conferma = String(dati.get("conferma") ?? "");
  const esito = schemaPassword.safeParse(nuova);
  if (!esito.success) return { messaggio: esito.error.issues[0].message };
  if (nuova !== conferma) return { messaggio: "Le due password nuove non coincidono." };
  const [riga] = await db.select().from(schema.utenti).where(eq(schema.utenti.id, u.id));
  if (!riga || !(await verificaPassword(riga.passwordHash, attuale))) {
    return { messaggio: "La password attuale non è corretta." };
  }
  await db.update(schema.utenti).set({ passwordHash: await hashPassword(nuova) }).where(eq(schema.utenti.id, u.id));
  await registra(u.id, "password_cambiata");
  return { ok: true, messaggio: "Password aggiornata." };
}
