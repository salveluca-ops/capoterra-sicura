import type { NextRequest } from "next/server";
import { utenteCorrente } from "@/lib/auth/dal";
import { pdfReportTipologia } from "@/lib/report";

export async function GET(req: NextRequest) {
  const u = await utenteCorrente();
  if (!u || u.ruolo !== "amministratore") return new Response("Accesso negato", { status: 403 });
  const giorno = req.nextUrl.searchParams.get("giorno") ?? "";
  const tipologia = Number(req.nextUrl.searchParams.get("tipologia"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(giorno) || !Number.isInteger(tipologia)) {
    return new Response("Parametri non validi", { status: 400 });
  }
  const dati = await pdfReportTipologia(giorno, tipologia);
  if (!dati) return new Response("Tipologia non trovata", { status: 404 });
  return new Response(new Uint8Array(dati.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="segnalazioni-${giorno}-${tipologia}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
