import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Tipologia, Utente } from "@/db/schema";
import { richiediAmministratore } from "@/lib/auth/dal";
import { formattaDataOra } from "@/lib/date";
import { ETICHETTE_RUOLO } from "@/lib/stati";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import {
  classiBottone,
  classiBottonePericolo,
  classiBottoneSecondario,
  classiCampo,
  classiEtichetta,
  classiScheda,
} from "@/components/ui";
import { creaUtente, eliminaUtente, modificaUtente, reimpostaPassword } from "../azioni";

export const metadata: Metadata = { title: "Utenti", robots: { index: false } };

function CampiUtente({
  utente,
  tipologie,
  assegnate,
  prefisso,
}: {
  utente?: Utente;
  tipologie: Tipologia[];
  assegnate: number[];
  prefisso: string;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${prefisso}-nome`} className={classiEtichetta}>Nome e cognome</label>
        <input id={`${prefisso}-nome`} name="nome" defaultValue={utente?.nome} required className={classiCampo} />
      </div>
      <div>
        <label htmlFor={`${prefisso}-email`} className={classiEtichetta}>Email (per l&apos;accesso)</label>
        <input id={`${prefisso}-email`} name="email" type="email" defaultValue={utente?.email} required className={classiCampo} />
      </div>
      <div>
        <label htmlFor={`${prefisso}-ruolo`} className={classiEtichetta}>Ruolo</label>
        <select id={`${prefisso}-ruolo`} name="ruolo" defaultValue={utente?.ruolo ?? "tecnico"} className={classiCampo}>
          <option value="tecnico">{ETICHETTE_RUOLO.tecnico}</option>
          <option value="amministratore">{ETICHETTE_RUOLO.amministratore}</option>
        </select>
      </div>
      {utente && (
        <label className="flex items-center gap-2 self-end pb-2">
          <input type="checkbox" name="attivo" defaultChecked={utente.attivo} className="h-5 w-5 accent-mare-700" />
          Account attivo
        </label>
      )}
      <fieldset className="sm:col-span-2">
        <legend className={classiEtichetta}>Tipologie di competenza (solo per i tecnici)</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {tipologie.map((t) => (
            <label key={t.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="tipologie"
                value={t.id}
                defaultChecked={assegnate.includes(t.id)}
                className="h-4 w-4 accent-mare-700"
              />
              {t.nome}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export default async function PaginaUtenti() {
  const io = await richiediAmministratore();
  const [utenti, tipologie, assegnazioni] = await Promise.all([
    db.select().from(schema.utenti).orderBy(asc(schema.utenti.ruolo), asc(schema.utenti.nome)),
    db.select().from(schema.tipologie).orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome)),
    db.select().from(schema.utentiTipologie),
  ]);
  const tipologieDi = (id: string) => assegnazioni.filter((a) => a.utenteId === id).map((a) => a.tipologiaId);
  const nomeTipologia = new Map(tipologie.map((t) => [t.id, t.nome]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Utenti</h1>
        <p className="text-slate-600">Amministratori e tecnici comunali che accedono all&apos;area riservata.</p>
      </div>

      <section className={classiScheda}>
        <h2 className="mb-4 text-lg font-semibold">Nuovo utente</h2>
        <ModuloAzione azione={creaUtente} className="space-y-4">
          <CampiUtente tipologie={tipologie} assegnate={[]} prefisso="nuovo" />
          <PulsanteInvio className={classiBottone}>Crea utente</PulsanteInvio>
        </ModuloAzione>
      </section>

      <ul className="space-y-4">
        {utenti.map((utente) => {
          const assegnate = tipologieDi(utente.id);
          return (
            <li key={utente.id} className={classiScheda}>
              <details>
                <summary className="cursor-pointer list-none">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="text-lg font-semibold">{utente.nome}</span>{" "}
                      <span className="text-slate-500">{utente.email}</span>
                      {!utente.attivo && <span className="ml-2 rounded bg-slate-200 px-2 py-0.5 text-sm">disattivato</span>}
                    </span>
                    <span className="text-sm text-slate-500">
                      {ETICHETTE_RUOLO[utente.ruolo]}
                      {utente.ruolo === "tecnico" &&
                        ` · ${assegnate.map((id) => nomeTipologia.get(id)).join(", ") || "nessuna tipologia"}`}
                      {" · modifica ▾"}
                    </span>
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-500">
                  Ultimo accesso: {utente.ultimoAccesso ? formattaDataOra(utente.ultimoAccesso) : "mai"}
                </p>
                <ModuloAzione azione={modificaUtente.bind(null, utente.id)} className="mt-4 space-y-4">
                  <CampiUtente utente={utente} tipologie={tipologie} assegnate={assegnate} prefisso={`u-${utente.id}`} />
                  <PulsanteInvio className={classiBottone}>Salva</PulsanteInvio>
                </ModuloAzione>
                <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4">
                  <ModuloAzione azione={reimpostaPassword.bind(null, utente.id)}>
                    <PulsanteInvio className={classiBottoneSecondario}>Genera nuova password</PulsanteInvio>
                  </ModuloAzione>
                  {utente.id !== io.id && (
                    <ModuloAzione azione={eliminaUtente.bind(null, utente.id)} className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" name="conferma" className="h-4 w-4 accent-red-700" />
                        Confermo l&apos;eliminazione
                      </label>
                      <PulsanteInvio className={classiBottonePericolo}>Elimina utente</PulsanteInvio>
                    </ModuloAzione>
                  )}
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
