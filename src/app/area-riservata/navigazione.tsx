import Link from "next/link";
import { richiediUtente } from "@/lib/auth/dal";
import { ETICHETTE_RUOLO } from "@/lib/stati";
import { esci } from "../accesso/azioni";

export async function Navigazione() {
  const u = await richiediUtente();
  const voci = [
    { href: "/area-riservata", testo: "Segnalazioni" },
    ...(u.ruolo === "amministratore"
      ? [
          { href: "/area-riservata/tipologie", testo: "Tipologie" },
          { href: "/area-riservata/utenti", testo: "Utenti" },
          { href: "/area-riservata/report", testo: "Report" },
          { href: "/area-riservata/email", testo: "Email" },
          { href: "/area-riservata/impostazioni", testo: "Impostazioni" },
          { href: "/area-riservata/registro", testo: "Registro" },
        ]
      : []),
    { href: "/area-riservata/profilo", testo: "Profilo" },
  ];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2 shadow-sm">
      <nav aria-label="Area riservata" className="flex flex-wrap gap-1">
        {voci.map((v) => (
          <Link
            key={v.href}
            href={v.href}
            className="rounded-lg px-3 py-1.5 font-medium text-slate-700 no-underline hover:bg-mare-50 hover:text-mare-800"
          >
            {v.testo}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-600">
          {u.nome} · <span className="font-medium">{ETICHETTE_RUOLO[u.ruolo]}</span>
        </span>
        <form action={esci}>
          <button type="submit" className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50">
            Esci
          </button>
        </form>
      </div>
    </div>
  );
}
