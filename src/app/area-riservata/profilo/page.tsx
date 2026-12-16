import type { Metadata } from "next";
import { richiediUtente } from "@/lib/auth/dal";
import { ETICHETTE_RUOLO } from "@/lib/stati";
import { ModuloAzione, PulsanteInvio } from "@/components/modulo-azione";
import { classiCampo, classiEtichetta, classiScheda } from "@/components/ui";
import { cambiaPassword } from "../azioni";

export const metadata: Metadata = { title: "Profilo", robots: { index: false } };

export default async function PaginaProfilo() {
  const u = await richiediUtente();
  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Il tuo profilo</h1>
        <p className="text-slate-600">
          {u.nome} · {u.email} · {ETICHETTE_RUOLO[u.ruolo]}
        </p>
      </div>
      <section className={classiScheda}>
        <h2 className="mb-4 text-lg font-semibold">Cambia password</h2>
        <ModuloAzione azione={cambiaPassword} className="space-y-4" svuotaSeOk>
          <div>
            <label htmlFor="attuale" className={classiEtichetta}>Password attuale</label>
            <input id="attuale" name="attuale" type="password" autoComplete="current-password" required className={classiCampo} />
          </div>
          <div>
            <label htmlFor="nuova" className={classiEtichetta}>Nuova password (almeno 12 caratteri)</label>
            <input id="nuova" name="nuova" type="password" autoComplete="new-password" minLength={12} required className={classiCampo} />
          </div>
          <div>
            <label htmlFor="conferma" className={classiEtichetta}>Ripeti la nuova password</label>
            <input id="conferma" name="conferma" type="password" autoComplete="new-password" required className={classiCampo} />
          </div>
          <PulsanteInvio>Aggiorna password</PulsanteInvio>
        </ModuloAzione>
      </section>
    </div>
  );
}
