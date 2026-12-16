import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { classiBottoneSecondario } from "@/components/ui";

export const metadata: Metadata = { title: "Segnalazione inviata", robots: { index: false } };

async function Codice({ searchParams }: { searchParams: PageProps<"/segnala/inviata">["searchParams"] }) {
  const { codice } = await searchParams;
  const valore = typeof codice === "string" && /^CS-\d{4}-\d{5,}$/.test(codice) ? codice : null;
  if (!valore) return null;
  return (
    <p className="mt-4 text-lg">
      Codice della segnalazione:{" "}
      <strong className="rounded bg-white px-2 py-1 font-mono text-xl tracking-wide">{valore}</strong>
      <span className="mt-2 block text-base text-emerald-800">Annotalo se vuoi chiedere informazioni.</span>
    </p>
  );
}

export default function PaginaInviata(props: PageProps<"/segnala/inviata">) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-300 bg-emerald-50 p-7 text-emerald-950">
      <h1 className="text-3xl font-bold">Grazie, segnalazione inviata!</h1>
      <Suspense>
        <Codice searchParams={props.searchParams} />
      </Suspense>
      <p className="mt-4">
        Gli uffici competenti la riceveranno nel riepilogo di stanotte. Se hai lasciato la tua
        email, riceverai una conferma e gli aggiornamenti sullo stato.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/segnala" className={`${classiBottoneSecondario} no-underline`}>
          Invia un&apos;altra segnalazione
        </Link>
        <Link href="/" className={`${classiBottoneSecondario} no-underline`}>
          Torna alla home
        </Link>
      </div>
    </div>
  );
}
