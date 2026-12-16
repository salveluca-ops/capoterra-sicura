"use client";

import {
  createContext,
  startTransition,
  use,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import type { StatoModulo } from "@/lib/validazione";
import { Avviso, classiBottone } from "./ui";

type Azione = (stato: StatoModulo, dati: FormData) => Promise<StatoModulo>;

const InCorso = createContext(false);

/**
 * Modulo generico dell'area riservata: invia, mostra esito ed errori.
 * L'invio passa da onSubmit così, in caso di errore, i campi compilati
 * non vengono svuotati.
 */
export function ModuloAzione({
  azione,
  children,
  className,
  svuotaSeOk = false,
}: {
  azione: Azione;
  children: ReactNode;
  className?: string;
  svuotaSeOk?: boolean;
}) {
  const [stato, formAction, inCorso] = useActionState(azione, {});
  const errori = Object.values(stato.errori ?? {}).flat().filter(Boolean);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (svuotaSeOk && stato.ok) formRef.current?.reset();
  }, [stato, svuotaSeOk]);

  function invia(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const dati = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(dati));
  }

  return (
    <InCorso value={inCorso}>
      <form ref={formRef} onSubmit={invia} className={className}>
        {children}
        {!inCorso && (stato.messaggio || errori.length > 0) && (
          <div className="mt-3">
            <Avviso tipo={stato.ok ? "successo" : "errore"}>
              {stato.messaggio && <p className="whitespace-pre-line">{stato.messaggio}</p>}
              {errori.length > 0 && (
                <ul className="list-disc pl-5">
                  {errori.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              )}
            </Avviso>
          </div>
        )}
      </form>
    </InCorso>
  );
}

export function PulsanteInvio({
  children,
  className = classiBottone,
  testoInCorso = "Attendere…",
  name,
  value,
}: {
  children: ReactNode;
  className?: string;
  testoInCorso?: string;
  name?: string;
  value?: string;
}) {
  const inCorso = use(InCorso);
  return (
    <button type="submit" className={className} disabled={inCorso} name={name} value={value}>
      {inCorso ? testoInCorso : children}
    </button>
  );
}
