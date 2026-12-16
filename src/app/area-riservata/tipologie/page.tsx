import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Tipologia } from "@/db/schema";
import { richiediAmministratore } from "@/lib/auth/dal";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { classiBottone, classiBottoneSecondario, classiCampo, classiEtichetta, classiScheda } from "@/components/ui";
import { creaTipologia, eliminaTipologia, modificaTipologia } from "../azioni";

export const metadata: Metadata = { title: "Tipologie", robots: { index: false } };

function CampiTipologia({ t, prefisso }: { t?: Tipologia; prefisso: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${prefisso}-nome`} className={classiEtichetta}>Nome mostrato al cittadino</label>
        <input id={`${prefisso}-nome`} name="nome" defaultValue={t?.nome} required className={classiCampo} />
      </div>
      <div>
        <label htmlFor={`${prefisso}-ordine`} className={classiEtichetta}>Ordine nell&apos;elenco</label>
        <input id={`${prefisso}-ordine`} name="ordine" type="number" min={0} max={999} defaultValue={t?.ordine ?? 0} className={classiCampo} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${prefisso}-descr`} className={classiEtichetta}>Suggerimento per il cittadino (facoltativo)</label>
        <input id={`${prefisso}-descr`} name="descrizione" defaultValue={t?.descrizione ?? ""} className={classiCampo} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${prefisso}-email`} className={classiEtichetta}>Email che ricevono il report di mezzanotte</label>
        <textarea
          id={`${prefisso}-email`}
          name="emailDestinatari"
          rows={2}
          defaultValue={t?.emailDestinatari.join("\n")}
          placeholder="Un indirizzo per riga (o separati da virgola)"
          className={classiCampo}
        />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="attiva" defaultChecked={t?.attiva ?? true} className="h-5 w-5 accent-mare-700" />
        Attiva (visibile nel modulo dei cittadini)
      </label>
    </div>
  );
}

export default async function PaginaTipologie() {
  await richiediAmministratore();
  const tipologie = await db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Tipologie di segnalazione</h1>
        <p className="text-slate-600">
          Le voci dell&apos;elenco a discesa e gli indirizzi a cui arriva il report PDF di mezzanotte.
        </p>
      </div>

      <section className={classiScheda}>
        <h2 className="mb-4 text-lg font-semibold">Aggiungi una tipologia</h2>
        <ModuloAzione azione={creaTipologia} className="space-y-4" svuotaSeOk>
          <CampiTipologia prefisso="nuova" />
          <PulsanteInvio className={classiBottone}>Aggiungi</PulsanteInvio>
        </ModuloAzione>
      </section>

      <ul className="space-y-4">
        {tipologie.map((t) => (
          <li key={t.id} className={classiScheda}>
            <details>
              <summary className="cursor-pointer list-none">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-lg font-semibold">
                    {t.nome}
                    {!t.attiva && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-sm font-medium">disattivata</span>}
                  </span>
                  <span className="text-sm text-slate-500">
                    {t.emailDestinatari.length
                      ? `${t.emailDestinatari.length} destinatari report`
                      : "⚠ nessun destinatario per il report"}{" "}
                    · modifica ▾
                  </span>
                </span>
              </summary>
              <ModuloAzione azione={modificaTipologia.bind(null, t.id)} className="mt-4 space-y-4">
                <CampiTipologia t={t} prefisso={`t${t.id}`} />
                <PulsanteInvio className={classiBottone}>Salva</PulsanteInvio>
              </ModuloAzione>
              <ModuloAzione azione={eliminaTipologia.bind(null, t.id)} className="mt-3">
                <PulsanteInvio className={`${classiBottoneSecondario} text-red-700`}>Elimina tipologia</PulsanteInvio>
              </ModuloAzione>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
