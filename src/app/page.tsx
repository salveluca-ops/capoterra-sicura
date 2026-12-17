import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { leggiImpostazioni } from "@/lib/impostazioni";

async function TestoBenvenuto() {
  await connection();
  const imp = await leggiImpostazioni();
  return <p className="mt-3 text-lg text-slate-800">{imp.testo_home}</p>;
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
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-sabbia-200 via-sabbia-100 to-azzurro-200 px-4 py-10 shadow-sm sm:px-16 sm:py-14">
        <div aria-hidden className="trama-copertina absolute inset-y-0 left-3 hidden w-24 sm:block" />
        <div aria-hidden className="trama-copertina absolute inset-y-0 right-3 hidden w-24 sm:block" />
        <div className="relative mx-auto max-w-2xl text-center">
          <div className="inline-block">
            <p className="bg-mare-700 whitespace-nowrap px-4 py-2 text-2xl font-bold tracking-tight text-white sm:px-5 sm:text-5xl">
              CAPOTERRA SiCura
            </p>
            <p className="mt-1 bg-mare-700 px-4 py-1.5 text-base font-semibold text-white sm:text-2xl">
              Persone, territorio, futuro
            </p>
          </div>
          <h1 className="mt-8 text-2xl font-bold text-mare-800 sm:text-3xl">
            Hai visto un problema a Capoterra? Segnalalo.
          </h1>
          <Suspense
            fallback={<p className="mx-auto mt-4 h-14 max-w-xl animate-pulse rounded bg-white/40" />}
          >
            <TestoBenvenuto />
          </Suspense>
          <Link
            href="/segnala"
            className="mt-8 inline-flex items-center justify-center rounded-lg bg-mare-700 px-7 py-3 text-lg font-semibold text-white no-underline shadow-md transition hover:bg-mare-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-mare-700"
          >
            Segnala un problema
          </Link>
        </div>
      </section>

      <section aria-labelledby="come-funziona">
        <h2 id="come-funziona" className="text-2xl font-bold">
          Come funziona
        </h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {passi.map((p, i) => (
            <li key={p.titolo} className="rounded-2xl border-t-4 border-mare-700 bg-white p-5 shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sabbia-200 font-bold text-mare-800">
                {i + 1}
              </span>
              <h3 className="mt-3 text-lg font-semibold">{p.titolo}</h3>
              <p className="mt-1 text-slate-600">{p.testo}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-2xl border border-azzurro-200 bg-mare-50 p-5 text-mare-900">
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
