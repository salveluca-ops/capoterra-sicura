import { describe, expect, it } from "vitest";
import { creaPdfReport, testoSicuro } from "@/lib/pdf";

describe("report PDF", () => {
  it("sostituisce i caratteri che i font standard non hanno", () => {
    expect(testoSicuro("Buca enorme 🚧 già segnalata – “via” Mà")).toBe("Buca enorme ? già segnalata – “via” Mà");
  });

  it("crea un PDF valido anche con testi lunghi", async () => {
    const pdf = await creaPdfReport({
      nomeSito: "Capoterra SiCura",
      titolo: "Segnalazioni del 15/12/2026",
      sottotitolo: "Tipologia: Buca sulla strada",
      voci: Array.from({ length: 30 }, (_, i) => ({
        codice: `CS-2026-${String(i).padStart(5, "0")}`,
        ora: "10:00",
        stato: "Nuova",
        indirizzo: "Via Cagliari, angolo via Roma",
        descrizione: "Descrizione molto lunga ".repeat(20) + "parolaLunghissimaSenzaSpazi".repeat(5),
        foto: [],
      })),
    });
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  });
});
