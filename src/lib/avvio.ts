import "server-only";
import { db } from "@/db";
import { assicuraAmministratore, assicuraTipologie } from "./dati-iniziali";

let fatto: Promise<void> | null = null;
/** Ultimo errore dell'avvio, in forma breve (codice Postgres e messaggio), per la diagnosi. */
export let ultimoErroreAvvio: string | null = null;

/**
 * Rete di sicurezza: se il seed del deploy non è partito (ad esempio per un
 * comando di build personalizzato su Vercel), il sito crea da solo tipologie
 * di esempio e primo amministratore. Eseguito una volta per istanza.
 */
export function assicuraDatiIniziali(): Promise<void> {
  fatto ??= (async () => {
    try {
      const create = await assicuraTipologie(db);
      if (create) console.info(`[avvio] create ${create} tipologie di esempio`);
      const admin = await assicuraAmministratore(db);
      if (admin === "creato") console.info("[avvio] creato il primo amministratore");
      ultimoErroreAvvio = null;
    } catch (e) {
      const err = e as { code?: string; message?: string; cause?: { code?: string; message?: string } };
      const base = err.cause ?? err;
      ultimoErroreAvvio = `${base.code ?? "?"} ${(base.message ?? String(e)).slice(0, 160)}`;
      fatto = null;
      console.error("[avvio] dati iniziali non creati", e);
    }
  })();
  return fatto;
}
