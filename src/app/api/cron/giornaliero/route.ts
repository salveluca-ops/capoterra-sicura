import type { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { pulisciSessioniScadute } from "@/lib/auth/sessione";
import { giornoPrecedente } from "@/lib/date";
import { pulisciEmailSimulate } from "@/lib/email";
import { comeBooleano, leggiImpostazioni } from "@/lib/impostazioni";
import { pulisciLimitiVecchi } from "@/lib/limite-invii";
import { registra } from "@/lib/registro";
import { inviaReportGiornaliero } from "@/lib/report";

export const maxDuration = 60;

function autorizzato(req: NextRequest) {
  const segreto = process.env.CRON_SECRET;
  const ricevuto = req.headers.get("authorization") ?? "";
  if (!segreto) return false;
  const atteso = Buffer.from(`Bearer ${segreto}`);
  const dato = Buffer.from(ricevuto);
  return atteso.length === dato.length && timingSafeEqual(atteso, dato);
}

/**
 * Lavoro notturno, avviato dal cron di Vercel subito dopo la mezzanotte
 * (ora italiana): report del giorno appena concluso e pulizia dei dati temporanei.
 */
export async function GET(req: NextRequest) {
  if (!autorizzato(req)) return new Response("Non autorizzato", { status: 401 });
  const giornoParam = req.nextUrl.searchParams.get("giorno");
  const giorno = giornoParam && /^\d{4}-\d{2}-\d{2}$/.test(giornoParam) ? giornoParam : giornoPrecedente();

  const imp = await leggiImpostazioni();
  const esito = comeBooleano(imp.report_attivo)
    ? await inviaReportGiornaliero(giorno)
    : { giorno, inviati: [], saltati: [{ tipologia: "tutte", motivo: "report disattivato" }] };

  await Promise.all([pulisciLimitiVecchi(), pulisciSessioniScadute(), pulisciEmailSimulate()]);
  await registra(null, "report_notturno", esito);
  return Response.json(esito);
}
