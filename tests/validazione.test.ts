import { describe, expect, it } from "vitest";
import { analizzaEmails, schemaSegnalazione } from "@/lib/validazione";
import { codiceSegnalazione } from "@/lib/codice";

const base = { tipologiaId: "3", indirizzo: "Via Roma 25", descrizione: "", email: "", privacy: "on" };

describe("modulo del cittadino", () => {
  it("accetta una segnalazione minima, anonima", () => {
    const r = schemaSegnalazione.parse(base);
    expect(r).toMatchObject({ tipologiaId: 3, indirizzo: "Via Roma 25", descrizione: null, email: null });
  });

  it("normalizza l'email facoltativa", () => {
    expect(schemaSegnalazione.parse({ ...base, email: "  Mario@Esempio.IT " }).email).toBe("mario@esempio.it");
  });

  it("rifiuta email non valide, indirizzo mancante e privacy non spuntata", () => {
    expect(schemaSegnalazione.safeParse({ ...base, email: "non-una-email" }).success).toBe(false);
    expect(schemaSegnalazione.safeParse({ ...base, indirizzo: " " }).success).toBe(false);
    expect(schemaSegnalazione.safeParse({ ...base, privacy: null }).success).toBe(false);
    expect(schemaSegnalazione.safeParse({ ...base, tipologiaId: "" }).success).toBe(false);
  });
});

describe("indirizzi delle tipologie", () => {
  it("separa valide ed errate, senza doppioni", () => {
    expect(analizzaEmails("a@b.it, A@b.it; c@d.it\nsbagliata")).toEqual({
      valide: ["a@b.it", "c@d.it"],
      errate: ["sbagliata"],
    });
  });
});

describe("codice segnalazione", () => {
  it("usa l'anno italiano e 5 cifre", () => {
    expect(codiceSegnalazione(42, new Date("2026-12-31T23:30:00Z"))).toBe("CS-2027-00042");
  });
});
