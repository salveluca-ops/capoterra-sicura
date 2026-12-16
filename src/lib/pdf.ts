import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type VoceReport = {
  codice: string;
  ora: string;
  stato: string;
  indirizzo: string;
  descrizione: string | null;
  foto: Buffer[];
};

const EXTRA_WINANSI = "‘’‚“”„†‡•…‰‹›€™–—˜šžŸŒœŠŽƒˆ";

/** I font standard dei PDF non hanno emoji e simboli rari: li sostituiamo. */
export function testoSicuro(t: string): string {
  return t
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, " ")
    .split("")
    .map((c) => {
      const code = c.charCodeAt(0);
      if (c === "\n") return c;
      if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) return c;
      if (EXTRA_WINANSI.includes(c)) return c;
      return "?";
    })
    .join("")
    .replace(/\?{2,}/g, "?");
}

function spezzaRighe(testo: string, font: PDFFont, dimensione: number, larghezza: number) {
  const righe: string[] = [];
  for (const paragrafo of testo.split("\n")) {
    let riga = "";
    for (const parola of paragrafo.split(/\s+/)) {
      const prova = riga ? `${riga} ${parola}` : parola;
      if (font.widthOfTextAtSize(prova, dimensione) <= larghezza) {
        riga = prova;
      } else {
        if (riga) righe.push(riga);
        // parola più lunga della riga: la tagliamo
        let resto = parola;
        while (font.widthOfTextAtSize(resto, dimensione) > larghezza) {
          let i = resto.length;
          while (i > 1 && font.widthOfTextAtSize(resto.slice(0, i), dimensione) > larghezza) i--;
          righe.push(resto.slice(0, i));
          resto = resto.slice(i);
        }
        riga = resto;
      }
    }
    righe.push(riga);
  }
  return righe;
}

export async function creaPdfReport(p: {
  titolo: string;
  sottotitolo: string;
  voci: VoceReport[];
  nomeSito: string;
}): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle(testoSicuro(p.titolo));
  doc.setProducer(testoSicuro(p.nomeSito));
  const normale = await doc.embedFont(StandardFonts.Helvetica);
  const grassetto = await doc.embedFont(StandardFonts.HelveticaBold);

  const L = 595.28;
  const H = 841.89;
  const M = 48;
  const largUtile = L - 2 * M;
  const grigio = rgb(0.35, 0.35, 0.35);
  const blu = rgb(0.05, 0.33, 0.55);

  let pagina: PDFPage = doc.addPage([L, H]);
  let y = H - M;

  const nuovaPagina = () => {
    pagina = doc.addPage([L, H]);
    y = H - M;
  };
  const spazio = (h: number) => {
    if (y - h < M + 20) nuovaPagina();
  };
  const scrivi = (t: string, font: PDFFont, dim: number, colore = rgb(0, 0, 0), rientro = 0) => {
    for (const riga of spezzaRighe(testoSicuro(t), font, dim, largUtile - rientro)) {
      spazio(dim + 4);
      pagina.drawText(riga, { x: M + rientro, y: y - dim, size: dim, font, color: colore });
      y -= dim + 4;
    }
  };

  scrivi(p.nomeSito, grassetto, 11, blu);
  y -= 4;
  scrivi(p.titolo, grassetto, 18);
  scrivi(p.sottotitolo, normale, 11, grigio);
  y -= 10;

  if (p.voci.length === 0) {
    scrivi("Nessuna segnalazione.", normale, 11);
  }

  for (const v of p.voci) {
    spazio(70);
    pagina.drawLine({
      start: { x: M, y },
      end: { x: L - M, y },
      thickness: 0.5,
      color: rgb(0.8, 0.8, 0.8),
    });
    y -= 10;
    scrivi(`${v.codice}  ·  ore ${v.ora}  ·  ${v.stato}`, grassetto, 11);
    scrivi(`Luogo: ${v.indirizzo}`, normale, 10.5);
    if (v.descrizione) scrivi(`Descrizione: ${v.descrizione}`, normale, 10.5, grigio);

    if (v.foto.length) {
      const altezzaFoto = 110;
      spazio(altezzaFoto + 8);
      let x = M;
      for (const dati of v.foto) {
        try {
          const img = await doc.embedJpg(dati);
          const scala = altezzaFoto / img.height;
          const w = img.width * scala;
          if (x + w > L - M) break;
          pagina.drawImage(img, { x, y: y - altezzaFoto, width: w, height: altezzaFoto });
          x += w + 8;
        } catch {
          // foto non leggibile: la saltiamo
        }
      }
      y -= altezzaFoto + 8;
    }
    y -= 6;
  }

  const pagine = doc.getPages();
  pagine.forEach((pg, i) => {
    const t = `Pagina ${i + 1} di ${pagine.length}`;
    pg.drawText(t, {
      x: L - M - normale.widthOfTextAtSize(t, 9),
      y: M - 20,
      size: 9,
      font: normale,
      color: grigio,
    });
  });

  return Buffer.from(await doc.save());
}
