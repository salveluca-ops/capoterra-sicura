import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { sfocaRiquadri } from "@/lib/foto";

/** Foto di prova 400x300 a scacchiera fitta: ogni dettaglio è ben visibile. */
async function scacchiera() {
  const l = 400;
  const a = 300;
  const px = Buffer.alloc(l * a * 3);
  for (let y = 0; y < a; y++)
    for (let x = 0; x < l; x++) px.fill(((x >> 2) + (y >> 2)) % 2 ? 255 : 0, (y * l + x) * 3, (y * l + x) * 3 + 3);
  return sharp(px, { raw: { width: l, height: a, channels: 3 } }).jpeg({ quality: 95 }).toBuffer();
}

async function contrasto(img: Buffer, left: number, top: number, width: number, height: number) {
  // stats() legge l'immagine di partenza: prima si ritaglia in un buffer a parte.
  const ritaglio = await sharp(img).extract({ left, top, width, height }).png().toBuffer();
  const { channels } = await sharp(ritaglio).stats();
  return channels[0].stdev;
}

describe("sfocaRiquadri", () => {
  it("cancella i dettagli dentro il riquadro e lascia intatto il resto", async () => {
    const prima = await scacchiera();
    const { dati, larghezza, altezza } = await sfocaRiquadri(prima, [{ x: 0.25, y: 0.25, l: 0.5, a: 0.5 }]);
    expect([larghezza, altezza]).toEqual([400, 300]);
    expect(await contrasto(prima, 120, 90, 160, 120)).toBeGreaterThan(100);
    expect(await contrasto(dati, 120, 90, 160, 120)).toBeLessThan(15);
    expect(await contrasto(dati, 0, 0, 80, 60)).toBeGreaterThan(100);
  });

  it("ignora i riquadri che escono dalla foto", async () => {
    const { larghezza } = await sfocaRiquadri(await scacchiera(), [{ x: 0.9, y: 0.9, l: 0.5, a: 0.5 }]);
    expect(larghezza).toBe(400);
  });
});
