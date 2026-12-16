import type { Metadata } from "next";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { classiBottone, classiCampo, classiEtichetta, classiScheda } from "@/components/ui";
import { accedi } from "./azioni";

export const metadata: Metadata = { title: "Accesso area riservata", robots: { index: false } };

export default function PaginaAccesso() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Area riservata</h1>
      <p className="mt-2 text-slate-600">Accesso per amministratori e tecnici comunali.</p>
      <div className={`${classiScheda} mt-6`}>
        <ModuloAzione azione={accedi} className="space-y-5">
          <div>
            <label htmlFor="email" className={classiEtichetta}>
              Email
            </label>
            <input id="email" name="email" type="email" autoComplete="username" required className={classiCampo} />
          </div>
          <div>
            <label htmlFor="password" className={classiEtichetta}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={classiCampo}
            />
          </div>
          <PulsanteInvio className={`${classiBottone} w-full`} testoInCorso="Verifica…">
            Continua
          </PulsanteInvio>
        </ModuloAzione>
      </div>
      <p className="mt-4 text-sm text-slate-500">
        Dopo la password ti verrà chiesto un codice di verifica (accesso a due fattori).
      </p>
    </div>
  );
}
