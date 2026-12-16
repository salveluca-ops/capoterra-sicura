import type { Metadata } from "next";
import { richiediAmministratore } from "@/lib/auth/dal";
import { DEFINIZIONI_IMPOSTAZIONI, comeBooleano, leggiImpostazioni, type ChiaveImpostazione } from "@/lib/impostazioni";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { classiCampo, classiEtichetta, classiScheda } from "@/components/ui";
import { salvaImpostazioni } from "../azioni";

export const metadata: Metadata = { title: "Impostazioni", robots: { index: false } };

export default async function PaginaImpostazioni() {
  await richiediAmministratore();
  const valori = await leggiImpostazioni();
  const voci = Object.entries(DEFINIZIONI_IMPOSTAZIONI) as [
    ChiaveImpostazione,
    (typeof DEFINIZIONI_IMPOSTAZIONI)[ChiaveImpostazione],
  ][];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Impostazioni del sito</h1>
        <p className="text-slate-600">Variabili generali. Le tipologie e gli utenti si gestiscono nelle rispettive pagine.</p>
      </div>
      <section className={classiScheda}>
        <ModuloAzione azione={salvaImpostazioni} className="space-y-5">
          {voci.map(([chiave, def]) => (
            <div key={chiave}>
              {def.tipo === "booleano" ? (
                <label className="flex items-center gap-2 font-semibold">
                  <input type="checkbox" name={chiave} defaultChecked={comeBooleano(valori[chiave])} className="h-5 w-5 accent-mare-700" />
                  {def.etichetta.replace(" (sì/no)", "")}
                </label>
              ) : (
                <>
                  <label htmlFor={chiave} className={classiEtichetta}>{def.etichetta}</label>
                  {def.tipo === "testo_lungo" ? (
                    <textarea id={chiave} name={chiave} rows={3} defaultValue={valori[chiave]} className={classiCampo} />
                  ) : (
                    <input
                      id={chiave}
                      name={chiave}
                      type={def.tipo === "numero" ? "number" : "text"}
                      min={def.tipo === "numero" ? 0 : undefined}
                      defaultValue={valori[chiave]}
                      className={classiCampo}
                    />
                  )}
                </>
              )}
            </div>
          ))}
          <PulsanteInvio>Salva impostazioni</PulsanteInvio>
        </ModuloAzione>
      </section>
    </div>
  );
}
