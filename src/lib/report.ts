import "server-only";
import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { codiceSegnalazione } from "./codice";
import { formattaGiorno, formattaOra, intervalloGiorno } from "./date";
import { inviaEmail, urlSito } from "./email";
import { leggiImpostazioni } from "./impostazioni";
import { creaPdfReport } from "./pdf";
import { ETICHETTE_STATO } from "./stati";

/** Segnalazioni arrivate in un giorno locale per una tipologia. */
async function segnalazioniDelGiorno(giorno: string, tipologiaId: number) {
  const { inizio, fine } = intervalloGiorno(giorno);
  const righe = await db
    .select()
    .from(schema.segnalazioni)
    .where(
      and(
        eq(schema.segnalazioni.tipologiaId, tipologiaId),
        gte(schema.segnalazioni.creatoIl, inizio),
        lt(schema.segnalazioni.creatoIl, fine),
      ),
    )
    .orderBy(asc(schema.segnalazioni.creatoIl));
  const ids = righe.map((r) => r.id);
  const fotoRighe = ids.length
    ? await db
        .select({ segnalazioneId: schema.foto.segnalazioneId, dati: schema.foto.dati })
        .from(schema.foto)
        .where(inArray(schema.foto.segnalazioneId, ids))
        .orderBy(asc(schema.foto.creatoIl))
    : [];
  return righe.map((r) => ({
    ...r,
    foto: fotoRighe.filter((f) => f.segnalazioneId === r.id).map((f) => f.dati),
  }));
}

export async function pdfReportTipologia(giorno: string, tipologiaId: number) {
  const [tipologia] = await db
    .select()
    .from(schema.tipologie)
    .where(eq(schema.tipologie.id, tipologiaId));
  if (!tipologia) return null;
  const imp = await leggiImpostazioni();
  const righe = await segnalazioniDelGiorno(giorno, tipologiaId);
  const pdf = await creaPdfReport({
    nomeSito: imp.nome_sito,
    titolo: `Segnalazioni del ${formattaGiorno(giorno)}`,
    sottotitolo: `Tipologia: ${tipologia.nome}  ·  ${righe.length} segnalazion${righe.length === 1 ? "e" : "i"}`,
    voci: righe.map((r) => ({
      codice: codiceSegnalazione(r.numero, r.creatoIl),
      ora: formattaOra(r.creatoIl),
      stato: ETICHETTE_STATO[r.stato],
      indirizzo: r.indirizzo,
      descrizione: r.descrizione,
      foto: r.foto,
    })),
  });
  return { tipologia, righe, pdf, nomeSito: imp.nome_sito };
}

export type EsitoReport = {
  giorno: string;
  inviati: { tipologia: string; segnalazioni: number; destinatari: number }[];
  saltati: { tipologia: string; motivo: string }[];
};

/**
 * Invia, per ogni tipologia, il report PDF delle segnalazioni del giorno a
 * tutti gli indirizzi collegati. Nessuna email se non ci sono segnalazioni.
 * Un report già inviato non viene rispedito, salvo `forza`.
 */
export async function inviaReportGiornaliero(
  giorno: string,
  opzioni: { forza?: boolean } = {},
): Promise<EsitoReport> {
  const esito: EsitoReport = { giorno, inviati: [], saltati: [] };
  const tipologie = await db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine));
  const giaInviati = await db
    .select({ tipologiaId: schema.reportInviati.tipologiaId })
    .from(schema.reportInviati)
    .where(eq(schema.reportInviati.giorno, giorno));
  const inviatiSet = new Set(giaInviati.map((r) => r.tipologiaId));

  for (const t of tipologie) {
    if (inviatiSet.has(t.id) && !opzioni.forza) {
      esito.saltati.push({ tipologia: t.nome, motivo: "già inviato" });
      continue;
    }
    const dati = await pdfReportTipologia(giorno, t.id);
    if (!dati || dati.righe.length === 0) {
      esito.saltati.push({ tipologia: t.nome, motivo: "nessuna segnalazione" });
      continue;
    }
    if (t.emailDestinatari.length === 0) {
      esito.saltati.push({ tipologia: t.nome, motivo: "nessun indirizzo email collegato" });
      continue;
    }
    const elenco = dati.righe
      .map((r) => `- ${codiceSegnalazione(r.numero, r.creatoIl)}, ore ${formattaOra(r.creatoIl)}: ${r.indirizzo}`)
      .join("\n");
    await inviaEmail({
      a: t.emailDestinatari,
      oggetto: `[${dati.nomeSito}] ${t.nome}: ${dati.righe.length} segnalazion${dati.righe.length === 1 ? "e" : "i"} del ${formattaGiorno(giorno)}`,
      testo:
        `Segnalazioni ricevute il ${formattaGiorno(giorno)} per la tipologia "${t.nome}".\n\n${elenco}\n\n` +
        `Il dettaglio con le foto è nel PDF allegato. Per aggiornare lo stato accedi all'area riservata:\n${urlSito("/area-riservata")}`,
      allegati: [
        {
          filename: `segnalazioni-${giorno}-${t.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
          content: dati.pdf,
          contentType: "application/pdf",
        },
      ],
    });
    await db
      .insert(schema.reportInviati)
      .values({ giorno, tipologiaId: t.id, numeroSegnalazioni: dati.righe.length })
      .onConflictDoUpdate({
        target: [schema.reportInviati.giorno, schema.reportInviati.tipologiaId],
        set: { numeroSegnalazioni: dati.righe.length, inviatoIl: new Date() },
      });
    esito.inviati.push({
      tipologia: t.nome,
      segnalazioni: dati.righe.length,
      destinatari: t.emailDestinatari.length,
    });
  }
  return esito;
}
