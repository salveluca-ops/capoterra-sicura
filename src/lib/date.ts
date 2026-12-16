/** Date e orari sempre riferiti al fuso di Capoterra (Europe/Rome). */
export const FUSO = "Europe/Rome";

/** Data locale (YYYY-MM-DD) di un istante. */
export function giornoLocale(istante: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(istante);
}

/** Scostamento del fuso di Roma rispetto a UTC, in minuti, in un dato istante. */
function scostamentoMinuti(istante: Date): number {
  const parti = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO,
    timeZoneName: "longOffset",
  }).formatToParts(istante);
  const nome = parti.find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const m = nome.match(/GMT([+-])(\d{2}):(\d{2})/);
  if (!m) return 0;
  const segno = m[1] === "-" ? -1 : 1;
  return segno * (Number(m[2]) * 60 + Number(m[3]));
}

/** Istante UTC della mezzanotte locale di un giorno (YYYY-MM-DD). */
export function mezzanotteLocale(giorno: string): Date {
  const [a, m, g] = giorno.split("-").map(Number);
  const ipotesi = Date.UTC(a, m - 1, g, 0, 0, 0);
  // L'ora legale in Italia cambia alle 2/3 di notte: alla mezzanotte locale
  // vale lo stesso scostamento della mezzanotte UTC dello stesso giorno.
  const scost = scostamentoMinuti(new Date(ipotesi));
  return new Date(ipotesi - scost * 60 * 1000);
}

export function aggiungiGiorni(giorno: string, n: number): string {
  const [a, m, g] = giorno.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1, g + n));
  return d.toISOString().slice(0, 10);
}

/** Intervallo [inizio, fine) di un giorno locale, in istanti UTC. */
export function intervalloGiorno(giorno: string): { inizio: Date; fine: Date } {
  return {
    inizio: mezzanotteLocale(giorno),
    fine: mezzanotteLocale(aggiungiGiorni(giorno, 1)),
  };
}

/** Il giorno locale appena concluso, rispetto all'istante dato. */
export function giornoPrecedente(istante: Date = new Date()): string {
  return aggiungiGiorni(giornoLocale(istante), -1);
}

export function formattaDataOra(d: Date): string {
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: FUSO,
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);
}

export function formattaOra(d: Date): string {
  return new Intl.DateTimeFormat("it-IT", {
    timeZone: FUSO,
    timeStyle: "short",
  }).format(d);
}

export function formattaGiorno(giorno: string): string {
  const [a, m, g] = giorno.split("-");
  return `${g}/${m}/${a}`;
}
