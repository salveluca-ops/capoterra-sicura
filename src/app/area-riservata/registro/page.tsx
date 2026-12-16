import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { richiediAmministratore } from "@/lib/auth/dal";
import { formattaDataOra } from "@/lib/date";
import { classiScheda } from "@/components/ui";

export const metadata: Metadata = { title: "Registro attività", robots: { index: false } };

export default async function PaginaRegistro() {
  await richiediAmministratore();
  const righe = await db
    .select({
      id: schema.registroAttivita.id,
      azione: schema.registroAttivita.azione,
      dettagli: schema.registroAttivita.dettagli,
      creatoIl: schema.registroAttivita.creatoIl,
      utente: schema.utenti.nome,
    })
    .from(schema.registroAttivita)
    .leftJoin(schema.utenti, eq(schema.utenti.id, schema.registroAttivita.utenteId))
    .orderBy(desc(schema.registroAttivita.creatoIl))
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Registro attività</h1>
        <p className="text-slate-600">Ultime 200 operazioni nell&apos;area riservata (accessi, modifiche, eliminazioni).</p>
      </div>
      <section className={`${classiScheda} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="text-slate-600">
            <tr>
              <th className="py-2 pr-4">Quando</th>
              <th className="py-2 pr-4">Chi</th>
              <th className="py-2 pr-4">Azione</th>
              <th className="py-2">Dettagli</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top">
            {righe.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap py-2 pr-4">{formattaDataOra(r.creatoIl)}</td>
                <td className="py-2 pr-4">{r.utente ?? "—"}</td>
                <td className="py-2 pr-4 font-medium">{r.azione.replaceAll("_", " ")}</td>
                <td className="max-w-md break-all py-2 font-mono text-xs text-slate-600">
                  {r.dettagli ? JSON.stringify(r.dettagli) : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
