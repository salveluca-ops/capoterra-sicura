import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { giorniConservazioneFoto, mesiConservazioneSegnalazioni } from "@/lib/conservazione";
import { leggiImpostazioni } from "@/lib/impostazioni";
import { Avviso, Caricamento } from "@/components/ui";

export const metadata: Metadata = { title: "Informativa privacy" };

async function Testo() {
  await connection();
  const imp = await leggiImpostazioni();
  const titolare = imp.nome_associazione;
  const contatto = imp.email_associazione;
  return (
    <div className="prose-sm space-y-5 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">
      <p>
        Questa informativa descrive come vengono trattati i dati raccolti dal sito {imp.nome_sito}, ai sensi
        dell&apos;art. 13 del Regolamento (UE) 2016/679 (GDPR).
      </p>

      <h2>Titolare del trattamento</h2>
      <p>
        {titolare}, contattabile all&apos;indirizzo {contatto}.
      </p>
      <p>{imp.avviso_gestione}</p>

      <h2>Quali dati raccogliamo</h2>
      <ul>
        <li>Il contenuto della segnalazione: tipologia, indirizzo o località, descrizione ed eventuali foto.</li>
        <li>L&apos;indirizzo email, solo se scegli di lasciarlo per ricevere aggiornamenti.</li>
      </ul>
      <p>
        Non chiediamo nome, cognome o telefono. Non salviamo l&apos;indirizzo IP: per limitare gli invii
        automatici usiamo un&apos;impronta anonima che cambia ogni giorno e viene cancellata entro 48 ore. Dalle foto
        vengono rimossi i dati nascosti (come la posizione GPS dello scatto e il modello del telefono). Ti
        chiediamo di non inserire dati personali nella descrizione e di evitare foto in cui si riconoscano persone,
        targhe o l&apos;interno di abitazioni.
      </p>
      <p>
        Se una foto mostra comunque persone o targhe riconoscibili, gli amministratori la cancellano e non la
        inoltrano agli uffici.
      </p>

      <h2>Perché li trattiamo</h2>
      <ul>
        <li>
          Per inoltrare la segnalazione agli uffici comunali competenti e seguirne la soluzione (base giuridica:
          legittimo interesse dell&apos;associazione a collaborare alla cura del territorio, art. 6.1.f GDPR).
        </li>
        <li>
          Per inviarti la conferma di ricezione e gli aggiornamenti sullo stato, se hai lasciato l&apos;email
          (base giuridica: consenso, art. 6.1.a GDPR, che puoi revocare in qualsiasi momento).
        </li>
      </ul>

      <p>
        I dati non vengono usati per nessun altro scopo: in particolare non sono usati per finalità politiche,
        elettorali o di propaganda, non servono a contattarti per altri motivi e non sono ceduti a terzi.
      </p>

      <h2>Chi può vederli</h2>
      <p>
        Le segnalazioni non sono pubblicate sul sito. Le vedono gli amministratori dell&apos;associazione e i
        tecnici comunali competenti, che le ricevono anche via email in un riepilogo giornaliero. L&apos;email del
        cittadino non è inclusa nei riepiloghi. I dati sono ospitati da fornitori di servizi cloud che agiscono come
        responsabili del trattamento.
      </p>

      <h2>Per quanto tempo</h2>
      <ul>
        <li>L&apos;email viene cancellata automaticamente quando la segnalazione viene chiusa.</li>
        <li>Le foto vengono cancellate {giorniConservazioneFoto(imp)} giorni dopo la chiusura della segnalazione.</li>
        <li>
          Le segnalazioni vengono cancellate {mesiConservazioneSegnalazioni(imp)} mesi dopo la chiusura.
        </li>
      </ul>

      <h2>I tuoi diritti</h2>
      <p>
        Puoi chiedere l&apos;accesso, la rettifica o la cancellazione dei tuoi dati, la limitazione del trattamento
        o opporti, scrivendo a {contatto} e indicando il codice della segnalazione. Puoi inoltre proporre reclamo al
        Garante per la protezione dei dati personali (www.garanteprivacy.it).
      </p>

      <h2>Cookie</h2>
      <p>
        Il sito pubblico non usa cookie di profilazione né strumenti di statistica. L&apos;area riservata usa un
        solo cookie tecnico per mantenere l&apos;accesso degli operatori.
      </p>
    </div>
  );
}

export default function PaginaPrivacy() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold">Informativa privacy</h1>
      <Avviso tipo="attenzione">
        Bozza da far verificare da un consulente privacy prima della pubblicazione.
      </Avviso>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Suspense fallback={<Caricamento />}>
          <Testo />
        </Suspense>
      </div>
    </div>
  );
}
