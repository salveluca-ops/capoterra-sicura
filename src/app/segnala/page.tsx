import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { assicuraDatiIniziali, ultimoErroreAvvio } from "@/lib/avvio";
import { comeNumero, leggiImpostazioni } from "@/lib/impostazioni";
import { Avviso, Caricamento } from "@/components/ui";
import { ModuloSegnalazione } from "./modulo";

export const metadata: Metadata = { title: "Segnala un problema" };

async function CaricaModulo() {
  await connection();
  await assicuraDatiIniziali();
  const [tipologie, imp] = await Promise.all([
    db
      .select({ id: schema.tipologie.id, nome: schema.tipologie.nome, descrizione: schema.tipologie.descrizione })
      .from(schema.tipologie)
      .where(eq(schema.tipologie.attiva, true))
      .orderBy(asc(schema.tipologie.ordine), asc(schema.tipologie.nome)),
    leggiImpostazioni(),
  ]);
  if (tipologie.length === 0) {
    return (
      <Avviso tipo="attenzione">
        Il modulo non è ancora disponibile: non è attiva nessuna tipologia di segnalazione. Riprova più tardi.
        {ultimoErroreAvvio && (
          <span className="mt-2 block font-mono text-xs" data-testid="errore-avvio">
            Dettaglio tecnico: {ultimoErroreAvvio}
          </span>
        )}
      </Avviso>
    );
  }
  return (
    <ModuloSegnalazione
      tipologie={tipologie}
      maxFoto={comeNumero(imp.max_foto, 0, 10)}
      chiaveTurnstile={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null}
    />
  );
}

export default function PaginaSegnala() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold">Segnala un problema</h1>
      <p className="mt-2 text-slate-600">
        La segnalazione è anonima. I campi con l&apos;asterisco (*) sono obbligatori.
      </p>
      <div className="mt-6">
        <Suspense fallback={<Caricamento testo="Preparo il modulo…" />}>
          <CaricaModulo />
        </Suspense>
      </div>
    </div>
  );
}
