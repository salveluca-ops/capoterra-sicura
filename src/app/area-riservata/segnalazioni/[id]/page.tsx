import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { puoVedereTipologia, richiediUtente } from "@/lib/auth/dal";
import { codiceSegnalazione } from "@/lib/codice";
import { formattaDataOra } from "@/lib/date";
import { dettaglioSegnalazione } from "@/lib/segnalazioni";
import { ETICHETTE_STATO, STATI_CONSENTITI, isChiuso } from "@/lib/stati";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import {
  BadgeStato,
  classiBottonePericolo,
  classiBottoneSecondario,
  classiCampo,
  classiEtichetta,
  classiScheda,
} from "@/components/ui";
import {
  aggiungiNota,
  cambiaStato,
  eliminaFoto,
  eliminaSegnalazione,
  modificaSegnalazione,
} from "../../azioni";

export const metadata: Metadata = { title: "Dettaglio segnalazione", robots: { index: false } };

export default async function PaginaDettaglio({ params }: PageProps<"/area-riservata/segnalazioni/[id]">) {
  const { id } = await params;
  const u = await richiediUtente();
  const d = await dettaglioSegnalazione(id);
  if (!d || !puoVedereTipologia(u, d.segnalazione.tipologiaId)) notFound();
  const s = d.segnalazione;
  const codice = codiceSegnalazione(s.numero, s.creatoIl);
  const admin = u.ruolo === "amministratore";
  const statiPossibili = STATI_CONSENTITI[u.ruolo].filter((x) => x !== s.stato);
  const tecnicoSuChiusa = !admin && isChiuso(s.stato);
  const tipologie = admin
    ? await db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome))
    : [];

  return (
    <div className="space-y-6">
      <Link href="/area-riservata" className="text-sm font-medium text-mare-700">
        ← Torna all&apos;elenco
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl font-bold">{codice}</h1>
        <BadgeStato stato={s.stato} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className={classiScheda}>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Tipologia</dt>
                <dd className="font-semibold">{d.tipologia.nome}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Ricevuta il</dt>
                <dd>{formattaDataOra(s.creatoIl)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm text-slate-500">Indirizzo o località</dt>
                <dd className="text-lg">{s.indirizzo}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-sm text-slate-500">Descrizione</dt>
                <dd className="whitespace-pre-line">{s.descrizione || <span className="text-slate-400">Nessuna descrizione</span>}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Aggiornamenti al cittadino</dt>
                <dd>{s.emailContatto ? "Sì, ha lasciato l'email" : "No"}</dd>
              </div>
              {s.chiusoIl && (
                <div>
                  <dt className="text-sm text-slate-500">Chiusa il</dt>
                  <dd>{formattaDataOra(s.chiusoIl)}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className={classiScheda}>
            <h2 className="text-lg font-semibold">Foto</h2>
            {d.foto.length === 0 ? (
              <p className="mt-2 text-slate-500">Nessuna foto allegata.</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {d.foto.map((f, i) => (
                  <li key={f.id}>
                    <a href={`/api/foto/${f.id}`} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/foto/${f.id}`}
                        alt={`Foto ${i + 1} della segnalazione`}
                        width={f.larghezza}
                        height={f.altezza}
                        className="h-56 w-full rounded-lg object-cover"
                      />
                    </a>
                    {admin && (
                      <form action={eliminaFoto.bind(null, f.id)} className="mt-1">
                        <button type="submit" className="text-sm font-medium text-red-700 underline">
                          Elimina questa foto
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={classiScheda}>
            <h2 className="text-lg font-semibold">Note interne</h2>
            {d.note.length === 0 ? (
              <p className="mt-2 text-slate-500">Nessuna nota.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {d.note.map((n) => (
                  <li key={n.id} className="rounded-lg bg-slate-50 px-4 py-3">
                    <p className="whitespace-pre-line">{n.testo}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {n.autore ?? "Utente eliminato"} · {formattaDataOra(n.creatoIl)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <ModuloAzione azione={aggiungiNota.bind(null, s.id)} className="mt-4 space-y-3" svuotaSeOk>
              <label htmlFor="testo" className={classiEtichetta}>
                Aggiungi una nota
              </label>
              <textarea id="testo" name="testo" rows={3} maxLength={2000} className={classiCampo} placeholder="Es. sopralluogo fissato per lunedì" />
              <PulsanteInvio className={classiBottoneSecondario}>Aggiungi nota</PulsanteInvio>
            </ModuloAzione>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={classiScheda}>
            <h2 className="text-lg font-semibold">Aggiorna lo stato</h2>
            {tecnicoSuChiusa ? (
              <p className="mt-2 text-slate-600">La segnalazione è chiusa.</p>
            ) : (
              <ModuloAzione azione={cambiaStato.bind(null, s.id)} className="mt-3 space-y-2">
                {statiPossibili.map((st) => (
                  <PulsanteInvio
                    key={st}
                    name="stato"
                    value={st}
                    className={`${classiBottoneSecondario} w-full justify-start`}
                  >
                    Segna come “{ETICHETTE_STATO[st]}”
                  </PulsanteInvio>
                ))}
                {s.emailContatto && (
                  <p className="pt-1 text-sm text-slate-500">Il cittadino riceverà un&apos;email con il nuovo stato.</p>
                )}
              </ModuloAzione>
            )}
          </section>

          {admin && (
            <section className={classiScheda}>
              <h2 className="text-lg font-semibold">Modifica (amministratore)</h2>
              <ModuloAzione azione={modificaSegnalazione.bind(null, s.id)} className="mt-3 space-y-4">
                <div>
                  <label htmlFor="m-tipologia" className={classiEtichetta}>Tipologia</label>
                  <select id="m-tipologia" name="tipologiaId" defaultValue={s.tipologiaId} className={classiCampo}>
                    {tipologie.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nome}
                        {!t.attiva ? " (disattivata)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="m-indirizzo" className={classiEtichetta}>Indirizzo o località</label>
                  <input id="m-indirizzo" name="indirizzo" defaultValue={s.indirizzo} className={classiCampo} />
                </div>
                <div>
                  <label htmlFor="m-descrizione" className={classiEtichetta}>Descrizione</label>
                  <textarea id="m-descrizione" name="descrizione" rows={4} defaultValue={s.descrizione ?? ""} className={classiCampo} />
                </div>
                <div>
                  <label htmlFor="m-email" className={classiEtichetta}>Email del cittadino</label>
                  <input id="m-email" name="emailContatto" type="email" defaultValue={s.emailContatto ?? ""} className={classiCampo} />
                </div>
                <div>
                  <label htmlFor="m-stato" className={classiEtichetta}>Stato</label>
                  <select id="m-stato" name="stato" defaultValue={s.stato} className={classiCampo}>
                    {STATI_CONSENTITI.amministratore.map((st) => (
                      <option key={st} value={st}>
                        {ETICHETTE_STATO[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <PulsanteInvio>Salva modifiche</PulsanteInvio>
              </ModuloAzione>
            </section>
          )}

          {admin && (
            <section className={`${classiScheda} border-red-200`}>
              <h2 className="text-lg font-semibold text-red-800">Elimina segnalazione</h2>
              <ModuloAzione azione={eliminaSegnalazione.bind(null, s.id)} className="mt-3 space-y-3">
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="conferma" className="mt-0.5 h-4 w-4 accent-red-700" />
                  Confermo di voler eliminare definitivamente la segnalazione, le foto e le note.
                </label>
                <PulsanteInvio className={classiBottonePericolo}>Elimina</PulsanteInvio>
              </ModuloAzione>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
