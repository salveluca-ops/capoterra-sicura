import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { StatoSegnalazione } from "@/db/schema";
import { richiediUtente } from "@/lib/auth/dal";
import { codiceSegnalazione } from "@/lib/codice";
import { formattaDataOra } from "@/lib/date";
import { elencoSegnalazioni, type FiltriElenco } from "@/lib/segnalazioni";
import { ETICHETTE_STATO } from "@/lib/stati";
import { Avviso, BadgeStato, classiBottoneSecondario, classiCampo } from "@/components/ui";

export const metadata: Metadata = { title: "Segnalazioni", robots: { index: false } };

const STATI = Object.keys(ETICHETTE_STATO) as StatoSegnalazione[];

export default async function PaginaElenco({ searchParams }: PageProps<"/area-riservata">) {
  const u = await richiediUtente();
  const sp = await searchParams;
  const valore = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const statoParam = valore("stato");
  const filtri: FiltriElenco = {
    stato: statoParam === "tutte" || STATI.includes(statoParam as StatoSegnalazione)
      ? (statoParam as FiltriElenco["stato"])
      : "aperte",
    tipologiaId: Number(valore("tipologia")) || undefined,
    testo: valore("q").trim().slice(0, 100) || undefined,
  };

  const [{ righe, troncato }, tipologie] = await Promise.all([
    elencoSegnalazioni(u, filtri),
    db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome)),
  ]);
  const tipologieVisibili =
    u.ruolo === "amministratore" ? tipologie : tipologie.filter((t) => u.tipologieIds.includes(t.id));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Segnalazioni</h1>
        <p className="text-slate-600">
          {u.ruolo === "tecnico"
            ? "Segnalazioni ancora aperte delle tipologie di tua competenza."
            : "Tutte le segnalazioni ricevute."}
        </p>
      </div>

      {u.ruolo === "tecnico" && u.tipologieIds.length === 0 && (
        <Avviso tipo="attenzione">
          Non ti è ancora stata assegnata nessuna tipologia. Chiedi a un amministratore di farlo.
        </Avviso>
      )}

      <form className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {u.ruolo === "amministratore" && (
          <label className="text-sm font-medium">
            Stato
            <select name="stato" defaultValue={filtri.stato} className={`${classiCampo} mt-1 py-2`}>
              <option value="aperte">Aperte (nuove e in attesa)</option>
              <option value="tutte">Tutte</option>
              {STATI.map((s) => (
                <option key={s} value={s}>
                  {ETICHETTE_STATO[s]}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-sm font-medium">
          Tipologia
          <select name="tipologia" defaultValue={filtri.tipologiaId ?? ""} className={`${classiCampo} mt-1 py-2`}>
            <option value="">Tutte</option>
            {tipologieVisibili.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1 text-sm font-medium">
          Cerca nel testo
          <input name="q" defaultValue={filtri.testo ?? ""} placeholder="Via, località, parola…" className={`${classiCampo} mt-1 py-2`} />
        </label>
        <button type="submit" className={classiBottoneSecondario}>
          Filtra
        </button>
      </form>

      {righe.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-slate-500">
          Nessuna segnalazione da mostrare.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <thead className="border-b border-slate-200 bg-slate-50 text-sm text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Codice</th>
                <th scope="col" className="px-4 py-3 font-semibold">Ricevuta</th>
                <th scope="col" className="px-4 py-3 font-semibold">Tipologia</th>
                <th scope="col" className="px-4 py-3 font-semibold">Luogo</th>
                <th scope="col" className="px-4 py-3 font-semibold">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {righe.map((r) => (
                <tr key={r.id} className="hover:bg-mare-50/50">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-sm">
                    <Link href={`/area-riservata/segnalazioni/${r.id}`} className="font-semibold text-mare-700 underline">
                      {codiceSegnalazione(r.numero, r.creatoIl)}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">{formattaDataOra(r.creatoIl)}</td>
                  <td className="px-4 py-3">{r.tipologia}</td>
                  <td className="px-4 py-3">
                    {r.indirizzo}
                    {r.numeroFoto > 0 && (
                      <span className="ml-2 text-sm text-slate-500">
                        · {r.numeroFoto} foto
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <BadgeStato stato={r.stato} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {troncato && <p className="text-sm text-slate-500">Sono mostrate solo le 300 più recenti: usa i filtri per restringere.</p>}
    </div>
  );
}
