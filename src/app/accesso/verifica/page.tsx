import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { modalitaDueFattori, sessioneInAttesa } from "@/lib/auth/sessione";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { Avviso, Caricamento, classiBottone, classiBottoneSecondario, classiCampo, classiEtichetta, classiScheda } from "@/components/ui";
import { nuovoCodice, verifica } from "../azioni";

export const metadata: Metadata = { title: "Verifica in due passaggi", robots: { index: false } };

async function Contenuto() {
  const s = await sessioneInAttesa();
  if (!s) redirect("/accesso");
  const simulato = modalitaDueFattori() === "simulato";

  return (
    <>
      {simulato && s.codiceSimulato && (
        <Avviso tipo="attenzione">
          <p className="font-semibold">Modalità di prova</p>
          <p className="mt-1">
            Nella versione definitiva il codice sarà generato dall&apos;app Google Authenticator
            sul tuo telefono. Per ora eccolo qui:
          </p>
          <p className="mt-2 font-mono text-3xl font-bold tracking-[0.3em]" data-testid="codice-simulato">
            {s.codiceSimulato}
          </p>
        </Avviso>
      )}
      <div className={`${classiScheda} mt-4`}>
        <ModuloAzione azione={verifica} className="space-y-5">
          <div>
            <label htmlFor="codice" className={classiEtichetta}>
              Codice di verifica (6 cifre)
            </label>
            <input
              id="codice"
              name="codice"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              className={`${classiCampo} font-mono text-2xl tracking-[0.3em]`}
            />
          </div>
          <PulsanteInvio className={`${classiBottone} w-full`} testoInCorso="Verifica…">
            Accedi
          </PulsanteInvio>
        </ModuloAzione>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
          <form action={nuovoCodice}>
            <button type="submit" className={classiBottoneSecondario}>
              Genera un nuovo codice
            </button>
          </form>
          <Link href="/accesso">Annulla</Link>
        </div>
      </div>
    </>
  );
}

export default function PaginaVerifica() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Verifica in due passaggi</h1>
      <p className="mt-2 mb-6 text-slate-600">Inserisci il codice di verifica per completare l&apos;accesso.</p>
      <Suspense fallback={<Caricamento />}>
        <Contenuto />
      </Suspense>
    </div>
  );
}
