import "server-only";
import { and, inArray, isNotNull, lt, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { comeNumero, type Impostazioni } from "@/lib/impostazioni";

export const giorniConservazioneFoto = (imp: Impostazioni) => comeNumero(imp.giorni_conservazione_foto, 7, 365);
export const mesiConservazioneSegnalazioni = (imp: Impostazioni) =>
  comeNumero(imp.mesi_conservazione_segnalazioni, 6, 60);

/**
 * Cancella le foto delle segnalazioni chiuse da più di N giorni e le segnalazioni
 * chiuse da più di N mesi (con le loro foto e note), come promesso nell'informativa.
 */
export async function applicaConservazione(imp: Impostazioni) {
  const sogliaFoto = new Date(Date.now() - giorniConservazioneFoto(imp) * 24 * 60 * 60 * 1000);
  const chiuseDaTempo = db
    .select({ id: schema.segnalazioni.id })
    .from(schema.segnalazioni)
    .where(and(isNotNull(schema.segnalazioni.chiusoIl), lt(schema.segnalazioni.chiusoIl, sogliaFoto)));
  const fotoCancellate = await db
    .delete(schema.foto)
    .where(inArray(schema.foto.segnalazioneId, chiuseDaTempo))
    .returning({ id: schema.foto.id });

  const segnalazioniCancellate = await db
    .delete(schema.segnalazioni)
    .where(
      and(
        isNotNull(schema.segnalazioni.chiusoIl),
        lt(
          schema.segnalazioni.chiusoIl,
          sql`now() - make_interval(months => ${mesiConservazioneSegnalazioni(imp)})`,
        ),
      ),
    )
    .returning({ id: schema.segnalazioni.id });

  return { fotoCancellate: fotoCancellate.length, segnalazioniCancellate: segnalazioniCancellate.length };
}
