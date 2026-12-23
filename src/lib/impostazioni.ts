import "server-only";
import { db, schema } from "@/db";

/** Variabili del sito modificabili dagli amministratori, con i valori predefiniti. */
export const DEFINIZIONI_IMPOSTAZIONI = {
  nome_sito: {
    etichetta: "Nome del sito",
    tipo: "testo",
    predefinito: "Capoterra SiCura",
  },
  nome_associazione: {
    etichetta: "Nome dell'associazione (titolare del trattamento)",
    tipo: "testo",
    predefinito: "[Nome dell'associazione]",
  },
  email_associazione: {
    etichetta: "Email di contatto dell'associazione (privacy)",
    tipo: "testo",
    predefinito: "[email dell'associazione]",
  },
  testo_home: {
    etichetta: "Testo di benvenuto in home page",
    tipo: "testo_lungo",
    predefinito:
      "Hai notato una buca, una perdita d'acqua o un marciapiede rotto? Segnalalo in pochi secondi: la segnalazione arriva agli uffici competenti. Non serve registrarsi.",
  },
  max_foto: {
    etichetta: "Numero massimo di foto per segnalazione",
    tipo: "numero",
    predefinito: "3",
  },
  limite_invii_ora: {
    etichetta: "Segnalazioni massime per dispositivo ogni ora",
    tipo: "numero",
    predefinito: "5",
  },
  giorni_conservazione_foto: {
    etichetta: "Giorni dopo la chiusura in cui le foto vengono cancellate (da 7 a 365)",
    tipo: "numero",
    predefinito: "90",
  },
  mesi_conservazione_segnalazioni: {
    etichetta: "Mesi dopo la chiusura in cui le segnalazioni vengono cancellate (da 6 a 60)",
    tipo: "numero",
    predefinito: "24",
  },
  avviso_gestione: {
    etichetta: "Chi gestisce il servizio (mostrato nell'informativa privacy)",
    tipo: "testo_lungo",
    predefinito:
      "Il servizio è gestito dall'associazione indicata come titolare e non è un canale ufficiale del Comune: le segnalazioni vengono inoltrate agli uffici comunali competenti.",
  },
  report_attivo: {
    etichetta: "Invio del report di mezzanotte attivo (sì/no)",
    tipo: "booleano",
    predefinito: "si",
  },
} as const;

export type ChiaveImpostazione = keyof typeof DEFINIZIONI_IMPOSTAZIONI;
export type Impostazioni = Record<ChiaveImpostazione, string>;

export async function leggiImpostazioni(): Promise<Impostazioni> {
  const righe = await db.select().from(schema.impostazioni);
  const valori = Object.fromEntries(
    Object.entries(DEFINIZIONI_IMPOSTAZIONI).map(([k, d]) => [k, d.predefinito]),
  ) as Impostazioni;
  for (const r of righe) {
    if (r.chiave in valori) valori[r.chiave as ChiaveImpostazione] = r.valore;
  }
  return valori;
}

export function comeNumero(valore: string, minimo: number, massimo: number) {
  const n = Number.parseInt(valore, 10);
  if (Number.isNaN(n)) return minimo;
  return Math.min(Math.max(n, minimo), massimo);
}

export function comeBooleano(valore: string) {
  return ["si", "sì", "true", "1", "on"].includes(valore.trim().toLowerCase());
}
