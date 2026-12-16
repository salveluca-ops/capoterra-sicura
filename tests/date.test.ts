import { describe, expect, it } from "vitest";
import { aggiungiGiorni, giornoLocale, giornoPrecedente, intervalloGiorno } from "@/lib/date";

describe("giorni nel fuso di Capoterra", () => {
  it("calcola la mezzanotte in inverno (UTC+1)", () => {
    const { inizio, fine } = intervalloGiorno("2026-12-15");
    expect(inizio.toISOString()).toBe("2026-12-14T23:00:00.000Z");
    expect(fine.toISOString()).toBe("2026-12-15T23:00:00.000Z");
  });

  it("calcola la mezzanotte in estate (UTC+2)", () => {
    const { inizio } = intervalloGiorno("2026-07-10");
    expect(inizio.toISOString()).toBe("2026-07-09T22:00:00.000Z");
  });

  it("gestisce il giorno del passaggio all'ora legale (23 ore)", () => {
    const { inizio, fine } = intervalloGiorno("2026-03-29");
    expect((fine.getTime() - inizio.getTime()) / 3_600_000).toBe(23);
  });

  it("il cron delle 23:15 UTC riporta il giorno italiano appena concluso", () => {
    // 23:15 UTC del 15 dicembre = 00:15 del 16 dicembre in Italia
    expect(giornoPrecedente(new Date("2026-12-15T23:15:00Z"))).toBe("2026-12-15");
    // 23:15 UTC del 10 luglio = 01:15 dell'11 luglio in Italia
    expect(giornoPrecedente(new Date("2026-07-10T23:15:00Z"))).toBe("2026-07-10");
  });

  it("formatta e somma i giorni", () => {
    expect(giornoLocale(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
    expect(aggiungiGiorni("2026-12-31", 1)).toBe("2027-01-01");
    expect(aggiungiGiorni("2026-03-01", -1)).toBe("2026-02-28");
  });
});
