"use client";

import Link from "next/link";
import Script from "next/script";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { Avviso, classiBottone, classiCampo, classiEtichetta } from "@/components/ui";
import { inviaSegnalazione, type StatoInvio } from "./azioni";

type Tipologia = { id: number; nome: string; descrizione: string | null };
type FotoScelta = { id: string; file: File; anteprima: string };

const LATO_MASSIMO = 1600;
const TOTALE_MASSIMO = 3.8 * 1024 * 1024;

/** Riduce la foto nel browser: invio più veloce e niente metadati (EXIF/GPS). */
async function riduciFoto(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scala = Math.min(1, LATO_MASSIMO / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scala);
    canvas.height = Math.round(bmp.height * scala);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob) return file;
    const nome = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], nome, { type: "image/jpeg" });
  } catch {
    // Formato non decodificabile dal browser (es. HEIC su alcuni dispositivi):
    // lo elabora il server.
    return file;
  }
}

function ErroreCampo({ id, errori }: { id: string; errori?: string[] }) {
  if (!errori?.length) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-red-700">
      {errori[0]}
    </p>
  );
}

export function ModuloSegnalazione({
  tipologie,
  maxFoto,
  chiaveTurnstile,
}: {
  tipologie: Tipologia[];
  maxFoto: number;
  chiaveTurnstile: string | null;
}) {
  const [stato, formAction, inCorso] = useActionState<StatoInvio, FormData>(inviaSegnalazione, {});
  const [foto, setFoto] = useState<FotoScelta[]>([]);
  const [erroreFoto, setErroreFoto] = useState<string | null>(null);
  const [preparazione, setPreparazione] = useState(false);
  const inputFoto = useRef<HTMLInputElement>(null);
  const [tipologiaScelta, setTipologiaScelta] = useState("");
  const e = stato.errori ?? {};
  const occupato = inCorso || preparazione;

  const fotoCorrenti = useRef(foto);
  useEffect(() => {
    fotoCorrenti.current = foto;
  }, [foto]);
  useEffect(() => () => fotoCorrenti.current.forEach((f) => URL.revokeObjectURL(f.anteprima)), []);

  function rimuoviFoto(id: string) {
    const scelta = foto.find((x) => x.id === id);
    if (scelta) URL.revokeObjectURL(scelta.anteprima);
    setFoto((p) => p.filter((x) => x.id !== id));
  }

  function aggiungiFoto(files: FileList | null) {
    setErroreFoto(null);
    if (!files) return;
    const nuove = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (nuove.length < files.length) setErroreFoto("Alcuni file non sono immagini e sono stati ignorati.");
    const disponibili = maxFoto - foto.length;
    if (nuove.length > disponibili) setErroreFoto(`Puoi allegare al massimo ${maxFoto} foto.`);
    setFoto((prec) => [
      ...prec,
      ...nuove.slice(0, Math.max(0, disponibili)).map((file) => ({
        id: crypto.randomUUID(),
        file,
        anteprima: URL.createObjectURL(file),
      })),
    ]);
    if (inputFoto.current) inputFoto.current.value = "";
  }

  async function invia(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const dati = new FormData(ev.currentTarget);
    setPreparazione(true);
    try {
      const ridotte = await Promise.all(foto.map((f) => riduciFoto(f.file)));
      const totale = ridotte.reduce((s, f) => s + f.size, 0);
      if (totale > TOTALE_MASSIMO) {
        setErroreFoto("Le foto sono troppo pesanti. Prova ad allegarne meno.");
        return;
      }
      ridotte.forEach((f) => dati.append("foto", f));
    } finally {
      setPreparazione(false);
    }
    startTransition(() => formAction(dati));
  }

  const descrizioneTipologia = tipologie.find((t) => String(t.id) === tipologiaScelta)?.descrizione;

  return (
    <form onSubmit={invia} noValidate className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      {chiaveTurnstile && (
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      )}

      {stato.messaggio && !inCorso && <Avviso tipo="errore">{stato.messaggio}</Avviso>}

      <div>
        <label htmlFor="tipologiaId" className={classiEtichetta}>
          Tipo di problema *
        </label>
        <select
          id="tipologiaId"
          name="tipologiaId"
          required
          value={tipologiaScelta}
          onChange={(ev) => setTipologiaScelta(ev.target.value)}
          aria-invalid={!!e.tipologiaId}
          aria-describedby={e.tipologiaId ? "err-tipologia" : undefined}
          className={classiCampo}
        >
          <option value="" disabled>
            Scegli dall&apos;elenco…
          </option>
          {tipologie.map((t) => (
            <option key={t.id} value={t.id}>
              {t.nome}
            </option>
          ))}
        </select>
        {descrizioneTipologia && <p className="mt-1.5 text-sm text-slate-600">{descrizioneTipologia}</p>}
        <ErroreCampo id="err-tipologia" errori={e.tipologiaId} />
      </div>

      <div>
        <label htmlFor="indirizzo" className={classiEtichetta}>
          Indirizzo o località *
        </label>
        <input
          id="indirizzo"
          name="indirizzo"
          required
          maxLength={200}
          autoComplete="off"
          placeholder="Es. Via Roma 25, oppure località Poggio dei Pini"
          aria-invalid={!!e.indirizzo}
          aria-describedby={e.indirizzo ? "err-indirizzo" : undefined}
          className={classiCampo}
        />
        <ErroreCampo id="err-indirizzo" errori={e.indirizzo} />
      </div>

      <div>
        <label htmlFor="descrizione" className={classiEtichetta}>
          Descrizione <span className="font-normal text-slate-500">(facoltativa)</span>
        </label>
        <textarea
          id="descrizione"
          name="descrizione"
          rows={4}
          maxLength={2000}
          placeholder="Descrivi il problema: dimensioni, da quanto tempo c'è, eventuali pericoli…"
          className={classiCampo}
        />
        <p className="mt-1.5 text-sm text-slate-500">
          Non inserire dati personali (nomi, targhe, numeri di telefono).
        </p>
        <ErroreCampo id="err-descrizione" errori={e.descrizione} />
      </div>

      {maxFoto > 0 && (
        <fieldset>
          <legend className={classiEtichetta}>
            Foto <span className="font-normal text-slate-500">(facoltative, massimo {maxFoto})</span>
          </legend>
          {foto.length > 0 && (
            <ul className="mb-3 grid grid-cols-3 gap-3">
              {foto.map((f) => (
                <li key={f.id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.anteprima} alt={`Anteprima di ${f.file.name}`} className="aspect-square w-full rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => rimuoviFoto(f.id)}
                    className="absolute right-1 top-1 rounded-full bg-black/70 px-2 py-0.5 text-sm font-semibold text-white hover:bg-black"
                    aria-label={`Rimuovi ${f.file.name}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          {foto.length < maxFoto && (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 px-4 py-6 text-center text-slate-600 hover:border-mare-500 hover:bg-mare-50 focus-within:border-mare-600">
              <span className="font-semibold text-mare-700">Scatta o scegli una foto</span>
              <span className="text-sm">Evita di inquadrare persone o targhe riconoscibili.</span>
              <input
                ref={inputFoto}
                type="file"
                accept="image/*"
                multiple
                onChange={(ev) => aggiungiFoto(ev.target.files)}
                className="sr-only"
              />
            </label>
          )}
          {(erroreFoto || e.foto) && (
            <p className="mt-1.5 text-sm font-medium text-red-700">{erroreFoto ?? e.foto?.[0]}</p>
          )}
        </fieldset>
      )}

      <div>
        <label htmlFor="email" className={classiEtichetta}>
          La tua email <span className="font-normal text-slate-500">(facoltativa)</span>
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nome@esempio.it"
          aria-invalid={!!e.email}
          aria-describedby="email-aiuto"
          className={classiCampo}
        />
        <p id="email-aiuto" className="mt-1.5 text-sm text-slate-500">
          Solo se vuoi ricevere la conferma e gli aggiornamenti. Verrà cancellata quando la
          segnalazione sarà chiusa.
        </p>
        <ErroreCampo id="err-email" errori={e.email} />
      </div>

      {/* Campo trappola per i bot: nascosto alle persone e ai lettori di schermo */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="sito_web">Non compilare questo campo</label>
        <input id="sito_web" name="sito_web" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="privacy"
            required
            className="mt-1 h-5 w-5 shrink-0 rounded border-slate-400 accent-mare-700"
            aria-invalid={!!e.privacy}
          />
          <span>
            Ho letto l&apos;
            <Link href="/privacy" target="_blank" className="font-semibold text-mare-700 underline">
              informativa privacy
            </Link>{" "}
            *
          </span>
        </label>
        <ErroreCampo id="err-privacy" errori={e.privacy} />
      </div>

      {chiaveTurnstile && <div className="cf-turnstile" data-sitekey={chiaveTurnstile} data-language="it" />}

      <button type="submit" className={`${classiBottone} w-full py-3 text-lg`} disabled={occupato}>
        {preparazione ? "Preparo le foto…" : inCorso ? "Invio in corso…" : "Invia la segnalazione"}
      </button>
    </form>
  );
}
