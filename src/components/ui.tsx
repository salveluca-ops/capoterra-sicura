import type { StatoSegnalazione } from "@/db/schema";
import { ETICHETTE_STATO } from "@/lib/stati";

export const classiBottone =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-mare-700 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-mare-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-mare-500 disabled:cursor-not-allowed disabled:opacity-60";
export const classiBottoneSecondario =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-mare-500 disabled:opacity-60";
export const classiBottonePericolo =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-red-800 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:opacity-60";
export const classiCampo =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-mare-600 focus:outline-2 focus:outline-mare-600/30";
export const classiEtichetta = "mb-1.5 block font-semibold text-slate-800";
export const classiScheda = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";

const COLORI_STATO: Record<StatoSegnalazione, string> = {
  nuova: "bg-sky-100 text-sky-900 ring-sky-300",
  in_attesa: "bg-amber-100 text-amber-900 ring-amber-300",
  risolta: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  respinta: "bg-slate-200 text-slate-800 ring-slate-300",
  duplicata: "bg-violet-100 text-violet-900 ring-violet-300",
};

export function BadgeStato({ stato }: { stato: StatoSegnalazione }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-medium ring-1 ring-inset ${COLORI_STATO[stato]}`}
    >
      {ETICHETTE_STATO[stato]}
    </span>
  );
}

export function Caricamento({ testo = "Caricamento…" }: { testo?: string }) {
  return (
    <p className="animate-pulse py-8 text-center text-slate-500" role="status">
      {testo}
    </p>
  );
}

export function Avviso({
  tipo = "info",
  children,
}: {
  tipo?: "info" | "successo" | "errore" | "attenzione";
  children: React.ReactNode;
}) {
  const stili = {
    info: "border-sky-300 bg-sky-50 text-sky-900",
    successo: "border-emerald-300 bg-emerald-50 text-emerald-900",
    errore: "border-red-300 bg-red-50 text-red-900",
    attenzione: "border-amber-300 bg-amber-50 text-amber-900",
  }[tipo];
  return (
    <div
      className={`rounded-lg border px-4 py-3 ${stili}`}
      role={tipo === "errore" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
