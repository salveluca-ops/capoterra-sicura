"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { verificaAntibot } from "@/lib/antibot";
import { codiceSegnalazione } from "@/lib/codice";
import { DIMENSIONE_MASSIMA_FOTO, TIPI_FOTO_ACCETTATI, elaboraFoto } from "@/lib/foto";
import { comeNumero, leggiImpostazioni } from "@/lib/impostazioni";
import { consentiInvio } from "@/lib/limite-invii";
import { emailConfermaRicezione } from "@/lib/notifiche";
import { erroriDaZod, schemaSegnalazione, type StatoModulo } from "@/lib/validazione";

export type StatoInvio = StatoModulo & {
  valori?: Record<string, string>;
};

export async function inviaSegnalazione(
  _prec: StatoInvio,
  dati: FormData,
): Promise<StatoInvio> {
  const valori = {
    tipologiaId: String(dati.get("tipologiaId") ?? ""),
    indirizzo: String(dati.get("indirizzo") ?? ""),
    descrizione: String(dati.get("descrizione") ?? ""),
    email: String(dati.get("email") ?? ""),
  };

  // Campo trappola: invisibile alle persone, spesso compilato dai bot.
  if (String(dati.get("sito_web") ?? "") !== "") {
    redirect("/segnala/inviata");
  }

  if (!(await verificaAntibot(dati.get("cf-turnstile-response") as string | null))) {
    return { valori, messaggio: "Verifica anti-bot non superata. Riprova." };
  }

  const esito = schemaSegnalazione.safeParse({
    tipologiaId: dati.get("tipologiaId"),
    indirizzo: dati.get("indirizzo"),
    descrizione: dati.get("descrizione"),
    email: dati.get("email"),
    privacy: dati.get("privacy"),
  });
  if (!esito.success) {
    return { valori, errori: erroriDaZod(esito.error), messaggio: "Controlla i campi evidenziati." };
  }
  const s = esito.data;

  // Si contano solo gli invii validi, così un errore di compilazione non pesa sul limite.
  const imp = await leggiImpostazioni();
  if (!(await consentiInvio(comeNumero(imp.limite_invii_ora, 1, 100)))) {
    return {
      valori,
      messaggio: "Hai inviato troppe segnalazioni in poco tempo. Riprova tra un'ora.",
    };
  }

  const [tipologia] = await db
    .select()
    .from(schema.tipologie)
    .where(and(eq(schema.tipologie.id, s.tipologiaId), eq(schema.tipologie.attiva, true)));
  if (!tipologia) {
    return { valori, errori: { tipologiaId: ["Scegli una tipologia dall'elenco"] } };
  }

  const maxFoto = comeNumero(imp.max_foto, 0, 10);
  const files = dati
    .getAll("foto")
    .filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > maxFoto) {
    return { valori, errori: { foto: [`Puoi allegare al massimo ${maxFoto} foto`] } };
  }
  const fotoElaborate: Awaited<ReturnType<typeof elaboraFoto>>[] = [];
  for (const f of files) {
    if (!TIPI_FOTO_ACCETTATI.includes(f.type) || f.size > DIMENSIONE_MASSIMA_FOTO) {
      return { valori, errori: { foto: [`Il file "${f.name}" non è una foto valida`] } };
    }
    try {
      fotoElaborate.push(await elaboraFoto(f));
    } catch {
      return { valori, errori: { foto: [`Non riesco a leggere la foto "${f.name}"`] } };
    }
  }

  const nuova = await db.transaction(async (tx) => {
    const [riga] = await tx
      .insert(schema.segnalazioni)
      .values({
        tipologiaId: tipologia.id,
        indirizzo: s.indirizzo,
        descrizione: s.descrizione,
        emailContatto: s.email,
      })
      .returning();
    if (fotoElaborate.length) {
      await tx
        .insert(schema.foto)
        .values(fotoElaborate.map((f) => ({ ...f, segnalazioneId: riga.id })));
    }
    return riga;
  });

  const codice = codiceSegnalazione(nuova.numero, nuova.creatoIl);
  if (s.email) {
    const email = s.email;
    after(async () => {
      try {
        await emailConfermaRicezione({
          a: email,
          codice,
          tipologia: tipologia.nome,
          indirizzo: nuova.indirizzo,
          nomeSito: imp.nome_sito,
        });
      } catch (e) {
        console.error("Invio email di conferma non riuscito", e);
      }
    });
  }

  redirect(`/segnala/inviata?codice=${encodeURIComponent(codice)}`);
}
