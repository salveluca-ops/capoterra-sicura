import type { Metadata } from "next";
import { and, asc, count, desc, eq, gte, lt } from "drizzle-orm";
import { db, schema } from "@/db";
import { richiediAmministratore } from "@/lib/auth/dal";
import { formattaDataOra, formattaGiorno, giornoPrecedente, intervalloGiorno } from "@/lib/date";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { classiBottoneSecondario, classiCampo, classiScheda } from "@/components/ui";
import { inviaReportOra } from "../azioni";

export const metadata: Metadata = { title: "Report", robots: { index: false } };

export default async function PaginaReport({ searchParams }: PageProps<"/area-riservata/report">) {
  await richiediAmministratore();
  const sp = await searchParams;
  const giorno = typeof sp.giorno === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.giorno) ? sp.giorno : giornoPrecedente();
  const { inizio, fine } = intervalloGiorno(giorno);

  const [tipologie, conteggi, inviati] = await Promise.all([
    db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome)),
    db
      .select({ tipologiaId: schema.segnalazioni.tipologiaId, n: count() })
      .from(schema.segnalazioni)
      .where(and(gte(schema.segnalazioni.creatoIl, inizio), lt(schema.segnalazioni.creatoIl, fine)))
      .groupBy(schema.segnalazioni.tipologiaId),
    db
      .select()
      .from(schema.reportInviati)
      .where(eq(schema.reportInviati.giorno, giorno))
      .orderBy(desc(schema.reportInviati.inviatoIl)),
  ]);
  const nPer = new Map(conteggi.map((c) => [c.tipologiaId, c.n]));
  const inviatoPer = new Map(inviati.map((r) => [r.tipologiaId, r.inviatoIl]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Report di mezzanotte</h1>
        <p className="text-slate-600">
          Ogni notte, per ciascuna tipologia con almeno una segnalazione nella giornata, viene inviato un PDF agli
          indirizzi collegati. Qui puoi controllare un giorno, scaricare i PDF o rispedirli.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          Giorno
          <input type="date" name="giorno" defaultValue={giorno} className={`${classiCampo} mt-1 py-2`} />
        </label>
        <button type="submit" className={classiBottoneSecondario}>Mostra</button>
      </form>

      <section className={classiScheda}>
        <h2 className="text-lg font-semibold">Segnalazioni del {formattaGiorno(giorno)}</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-sm text-slate-600">
              <tr>
                <th className="py-2 pr-4">Tipologia</th>
                <th className="py-2 pr-4">Segnalazioni</th>
                <th className="py-2 pr-4">Report inviato</th>
                <th className="py-2">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tipologie.map((t) => {
                const n = nPer.get(t.id) ?? 0;
                const inviato = inviatoPer.get(t.id);
                return (
                  <tr key={t.id}>
                    <td className="py-2 pr-4">{t.nome}</td>
                    <td className="py-2 pr-4">{n}</td>
                    <td className="py-2 pr-4 text-sm">
                      {inviato ? formattaDataOra(inviato) : n === 0 ? "non necessario" : t.emailDestinatari.length ? "non ancora" : "⚠ nessun destinatario"}
                    </td>
                    <td className="py-2">
                      {n > 0 && (
                        <a href={`/api/report/pdf?giorno=${giorno}&tipologia=${t.id}`} className="font-medium text-mare-700 underline">
                          Scarica
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <ModuloAzione azione={inviaReportOra} className="mt-5">
          <input type="hidden" name="giorno" value={giorno} />
          <PulsanteInvio className={classiBottoneSecondario} testoInCorso="Invio in corso…">
            Invia ora i report di questo giorno
          </PulsanteInvio>
        </ModuloAzione>
      </section>
    </div>
  );
}
