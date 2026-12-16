/** Codice leggibile mostrato al cittadino, es. CS-2026-00042. */
export function codiceSegnalazione(numero: number, creatoIl: Date): string {
  const anno = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Rome",
    year: "numeric",
  }).format(creatoIl);
  return `CS-${anno}-${String(numero).padStart(5, "0")}`;
}
