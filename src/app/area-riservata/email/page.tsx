import type { Metadata } from "next";
import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { richiediAmministratore } from "@/lib/auth/dal";
import { formattaDataOra } from "@/lib/date";
import { modalitaEmail } from "@/lib/email";
import { Avviso, classiScheda } from "@/components/ui";

export const metadata: Metadata = { title: "Email", robots: { index: false } };

export default async function PaginaEmail() {
  await richiediAmministratore();
  const simulato = modalitaEmail() === "simulato";
  const righe = await db
    .select({
      id: schema.emailSimulate.id,
      destinatari: schema.emailSimulate.destinatari,
      oggetto: schema.emailSimulate.oggetto,
      testo: schema.emailSimulate.testo,
      allegatoNome: schema.emailSimulate.allegatoNome,
      dimensione: sql<number | null>`length(${schema.emailSimulate.allegatoDati})`,
      creatoIl: schema.emailSimulate.creatoIl,
    })
    .from(schema.emailSimulate)
    .orderBy(desc(schema.emailSimulate.creatoIl))
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Email</h1>
        <p className="text-slate-600">
          Le email che il sito avrebbe spedito: conferme ai cittadini, aggiornamenti di stato e report di mezzanotte.
        </p>
      </div>
      <Avviso tipo={simulato ? "attenzione" : "info"}>
        {simulato
          ? "Modalità di prova: le email non vengono spedite, restano qui per 30 giorni."
          : "Invio reale attivo: le nuove email partono via SMTP. Qui restano solo quelle simulate in precedenza."}
      </Avviso>
      {righe.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">
          Nessuna email.
        </p>
      ) : (
        <ul className="space-y-3">
          {righe.map((e) => (
            <li key={e.id} className={classiScheda}>
              <details>
                <summary className="cursor-pointer list-none">
                  <span className="block font-semibold">{e.oggetto}</span>
                  <span className="block text-sm text-slate-500">
                    {formattaDataOra(e.creatoIl)} · a {e.destinatari.join(", ")}
                    {e.allegatoNome ? " · 📎 allegato" : ""}
                  </span>
                </summary>
                <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 font-sans text-sm">{e.testo}</pre>
                {e.allegatoNome && e.dimensione && (
                  <a
                    href={`/api/email-simulate/${e.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-block font-medium text-mare-700 underline"
                  >
                    Apri l&apos;allegato {e.allegatoNome}
                  </a>
                )}
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
