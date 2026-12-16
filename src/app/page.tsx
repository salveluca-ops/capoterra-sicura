import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { leggiImpostazioni } from "@/lib/impostazioni";

async function TestoBenvenuto() {
  await connection();
  const imp = await leggiImpostazioni();
  return <p className="mt-4 max-w-2xl text-lg text-mare-50">{imp.testo_home}</p>;
}

const passi = [
  {
    titolo: "Scegli il problema",
    testo: "Dall'elenco: perdita idrica, buca sulla strada, marciapiede rotto e altro.",
  },
  {
    titolo: "Indica dove si trova",
    testo: "Scrivi l'indirizzo o la località e, se vuoi, aggiungi una descrizione e qualche foto.",
  },
  {
    titolo: "Invia",
    testo: "Ogni notte le segnalazioni del giorno arrivano agli uffici competenti.",
  },
];

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-mare-700 to-mare-900 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-14">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
          Hai visto un problema a Capoterra? Segnalalo.
        </h1>
        <Suspense
          fallback={<p className="mt-4 h-14 max-w-2xl animate-pulse rounded bg-white/10" />}
        >
          <TestoBenvenuto />
        </Suspense>
        <Link
          href="/segnala"
          className="mt-8 inline-flex items-center justify-center rounded-lg bg-sole-400 px-6 py-3 text-lg font-semibold text-slate-900 no-underline shadow-sm transition hover:brightness-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Segnala un problema
        </Link>
      </section>

      <section aria-labelledby="come-funziona">
        <h2 id="come-funziona" className="text-2xl font-bold">
          Come funziona
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {passi.map((p, i) => (
            <li key={p.titolo} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mare-100 font-bold text-mare-800">
                {i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{p.titolo}</h3>
              <p className="mt-1 text-slate-600">{p.testo}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-mare-200 bg-mare-50 p-5 text-mare-900">
        <h2 className="text-lg font-semibold">La tua privacy</h2>
        <p className="mt-1">
          Non serve registrarsi e non chiediamo il tuo nome. Puoi lasciare un&apos;email solo se
          vuoi ricevere aggiornamenti: viene cancellata quando la segnalazione è chiusa. Le
          segnalazioni non sono pubblicate sul sito.{" "}
          <Link href="/privacy" className="font-semibold underline">
            Leggi l&apos;informativa
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
