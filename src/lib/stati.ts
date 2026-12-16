import type { RuoloUtente, StatoSegnalazione } from "@/db/schema";

export const ETICHETTE_STATO: Record<StatoSegnalazione, string> = {
  nuova: "Nuova",
  in_attesa: "In attesa di soluzione",
  risolta: "Risolta",
  respinta: "Respinta",
  duplicata: "Duplicata",
};

export const STATI_APERTI: StatoSegnalazione[] = ["nuova", "in_attesa"];
export const STATI_CHIUSI: StatoSegnalazione[] = [
  "risolta",
  "respinta",
  "duplicata",
];

/** Stati che ciascun ruolo può impostare. */
export const STATI_CONSENTITI: Record<RuoloUtente, StatoSegnalazione[]> = {
  amministratore: ["nuova", "in_attesa", "risolta", "respinta", "duplicata"],
  tecnico: ["in_attesa", "risolta"],
};

export const ETICHETTE_RUOLO: Record<RuoloUtente, string> = {
  amministratore: "Amministratore",
  tecnico: "Tecnico comunale",
};

export function isChiuso(stato: StatoSegnalazione) {
  return STATI_CHIUSI.includes(stato);
}
