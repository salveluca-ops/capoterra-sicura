import "server-only";
import type { StatoSegnalazione } from "@/db/schema";
import { inviaEmail } from "./email";
import { ETICHETTE_STATO } from "./stati";

const firma = (nomeSito: string) =>
  `\n\n${nomeSito}\nQuesta è un'email automatica: non rispondere a questo indirizzo.\n` +
  `Hai ricevuto questo messaggio perché hai lasciato la tua email in una segnalazione. ` +
  `L'indirizzo viene cancellato automaticamente quando la segnalazione viene chiusa.`;

export async function emailConfermaRicezione(p: {
  a: string;
  codice: string;
  tipologia: string;
  indirizzo: string;
  nomeSito: string;
}) {
  await inviaEmail({
    a: p.a,
    oggetto: `Segnalazione ${p.codice} ricevuta`,
    testo:
      `Grazie per la tua segnalazione.\n\n` +
      `Codice: ${p.codice}\nTipologia: ${p.tipologia}\nLuogo: ${p.indirizzo}\n\n` +
      `La segnalazione sarà inoltrata agli uffici competenti. Ti scriveremo quando il suo stato cambierà.` +
      firma(p.nomeSito),
  });
}

export async function emailCambioStato(p: {
  a: string;
  codice: string;
  tipologia: string;
  indirizzo: string;
  stato: StatoSegnalazione;
  nomeSito: string;
}) {
  const spiegazioni: Partial<Record<StatoSegnalazione, string>> = {
    in_attesa: "Gli uffici hanno preso visione della segnalazione, che è in attesa di soluzione.",
    risolta: "Il problema segnalato risulta risolto. Grazie per il tuo contributo!",
    respinta: "La segnalazione non è stata accolta (ad esempio perché non di competenza o non verificabile).",
    duplicata: "Il problema era già stato segnalato: verrà gestito insieme alla segnalazione precedente.",
  };
  await inviaEmail({
    a: p.a,
    oggetto: `Segnalazione ${p.codice}: ${ETICHETTE_STATO[p.stato].toLowerCase()}`,
    testo:
      `Aggiornamento sulla tua segnalazione ${p.codice} (${p.tipologia}, ${p.indirizzo}).\n\n` +
      `Nuovo stato: ${ETICHETTE_STATO[p.stato]}\n${spiegazioni[p.stato] ?? ""}` +
      firma(p.nomeSito),
  });
}
