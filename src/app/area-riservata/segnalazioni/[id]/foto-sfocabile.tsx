"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type PointerEvent } from "react";
import type { StatoModulo } from "@/lib/validazione";
import { Avviso, classiBottone, classiBottoneSecondario } from "@/components/ui";

type Riquadro = { x: number; y: number; l: number; a: number };
type Azione = (stato: StatoModulo, dati: FormData) => Promise<StatoModulo>;

const limita = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Foto della segnalazione. Gli amministratori possono disegnare dei riquadri
 * sopra volti e targhe e sfocarli: la foto salvata viene sostituita.
 */
export function FotoSfocabile({
  fotoId,
  indice,
  larghezza,
  altezza,
  azione,
  modificabile,
  elimina,
}: {
  fotoId: string;
  indice: number;
  larghezza: number;
  altezza: number;
  azione: Azione;
  modificabile: boolean;
  elimina?: () => Promise<void>;
}) {
  const [versione, setVersione] = useState(0);
  const [aperto, setAperto] = useState(false);
  const [riquadri, setRiquadri] = useState<Riquadro[]>([]);
  const [inDisegno, setInDisegno] = useState<Riquadro | null>(null);
  const inizio = useRef<{ x: number; y: number } | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const [stato, formAction, inCorso] = useActionState(azione, {});

  useEffect(() => {
    if (!stato.ok) return;
    // La foto sul server è cambiata: si ricarica e si chiude l'editor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVersione((v) => v + 1);
    setRiquadri([]);
    setAperto(false);
  }, [stato]);

  const src = `/api/foto/${fotoId}${versione ? `?v=${versione}` : ""}`;
  const alt = `Foto ${indice + 1} della segnalazione`;

  function punto(e: PointerEvent<HTMLDivElement>) {
    const r = area.current!.getBoundingClientRect();
    return { x: limita((e.clientX - r.left) / r.width), y: limita((e.clientY - r.top) / r.height) };
  }
  function giu(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    inizio.current = punto(e);
    setInDisegno({ ...inizio.current, l: 0, a: 0 });
  }
  function muovi(e: PointerEvent<HTMLDivElement>) {
    if (!inizio.current) return;
    const p = punto(e);
    const s = inizio.current;
    setInDisegno({ x: Math.min(s.x, p.x), y: Math.min(s.y, p.y), l: Math.abs(p.x - s.x), a: Math.abs(p.y - s.y) });
  }
  function su() {
    if (inDisegno && inDisegno.l > 0.01 && inDisegno.a > 0.01) setRiquadri((r) => [...r, inDisegno]);
    inizio.current = null;
    setInDisegno(null);
  }
  function applica() {
    const dati = new FormData();
    dati.set("riquadri", JSON.stringify(riquadri));
    startTransition(() => formAction(dati));
  }

  if (!aperto) {
    return (
      <div>
        <a href={src} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} width={larghezza} height={altezza} className="h-56 w-full rounded-lg object-cover" />
        </a>
        <div className="mt-1 flex flex-wrap gap-4">
          {modificabile && (
            <button type="button" onClick={() => setAperto(true)} className="text-sm font-medium text-mare-700 underline">
              Sfoca volti o targhe
            </button>
          )}
          {elimina && (
            <form action={elimina}>
              <button type="submit" className="text-sm font-medium text-red-700 underline">
                Elimina questa foto
              </button>
            </form>
          )}
        </div>
        {stato.ok && <p className="mt-1 text-sm text-emerald-700">{stato.messaggio}</p>}
      </div>
    );
  }

  const tutti = inDisegno ? [...riquadri, inDisegno] : riquadri;
  return (
    <div className="editor-sfocatura space-y-3">
      <p className="text-sm text-slate-600">
        Trascina sulla foto per coprire ogni volto, targa o dettaglio personale, poi premi &quot;Applica&quot;. La foto
        originale viene sostituita e non si può recuperare.
      </p>
      <div
        ref={area}
        className="relative w-full touch-none select-none overflow-hidden rounded-lg"
        style={{ aspectRatio: `${larghezza} / ${altezza}`, cursor: "crosshair" }}
        onPointerDown={giu}
        onPointerMove={muovi}
        onPointerUp={su}
        onPointerCancel={su}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} draggable={false} className="absolute inset-0 h-full w-full" />
        {tutti.map((r, i) => (
          <div
            key={i}
            className="absolute border-2 border-red-600 bg-red-600/30"
            style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.l * 100}%`, height: `${r.a * 100}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={classiBottone} disabled={riquadri.length === 0 || inCorso} onClick={applica}>
          {inCorso ? "Attendere…" : `Applica (${riquadri.length})`}
        </button>
        <button
          type="button"
          className={classiBottoneSecondario}
          disabled={riquadri.length === 0 || inCorso}
          onClick={() => setRiquadri((r) => r.slice(0, -1))}
        >
          Annulla l&apos;ultimo
        </button>
        <button
          type="button"
          className={classiBottoneSecondario}
          disabled={inCorso}
          onClick={() => {
            setRiquadri([]);
            setAperto(false);
          }}
        >
          Chiudi
        </button>
      </div>
      {!inCorso && stato.messaggio && !stato.ok && <Avviso tipo="errore">{stato.messaggio}</Avviso>}
    </div>
  );
}
