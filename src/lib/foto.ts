import "server-only";
import sharp from "sharp";

export const TIPI_FOTO_ACCETTATI = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
export const DIMENSIONE_MASSIMA_FOTO = 8 * 1024 * 1024;

/**
 * Riduce la foto e la converte in JPEG. sharp non copia i metadati
 * (EXIF, posizione GPS dello scatto, modello del telefono) se non richiesto.
 */
export async function elaboraFoto(file: File) {
  const input = Buffer.from(await file.arrayBuffer());
  const { data, info } = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  return {
    dati: data,
    larghezza: info.width,
    altezza: info.height,
    tipoMime: "image/jpeg",
  };
}

/** Zona da sfocare, in frazioni della foto (0 = bordo sinistro/alto, 1 = destro/basso). */
export type Riquadro = { x: number; y: number; l: number; a: number };

/**
 * Rende irriconoscibili le zone indicate (volti, targhe): ogni zona viene
 * ridotta a grossi quadretti e poi sfocata, così non si può ricostruire.
 * L'originale non viene conservato.
 */
export async function sfocaRiquadri(dati: Buffer, riquadri: Riquadro[]) {
  const base = sharp(dati);
  const { width, height } = await base.metadata();
  if (!width || !height) throw new Error("Foto non leggibile");

  const strati = [];
  for (const r of riquadri) {
    const left = Math.max(0, Math.floor(r.x * width));
    const top = Math.max(0, Math.floor(r.y * height));
    const l = Math.min(width - left, Math.ceil(r.l * width));
    const a = Math.min(height - top, Math.ceil(r.a * height));
    if (l < 2 || a < 2) continue;
    const quadretto = Math.max(8, Math.round(Math.min(l, a) / 6));
    const piccola = await sharp(dati)
      .extract({ left, top, width: l, height: a })
      .resize(Math.max(1, Math.round(l / quadretto)), Math.max(1, Math.round(a / quadretto)), { kernel: "cubic" })
      .toBuffer();
    const coperta = await sharp(piccola)
      .resize(l, a, { kernel: "nearest" })
      .blur(Math.max(2, quadretto / 3))
      .toBuffer();
    strati.push({ input: coperta, left, top });
  }
  const { data, info } = await sharp(dati)
    .composite(strati)
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  return { dati: data, larghezza: info.width, altezza: info.height };
}
