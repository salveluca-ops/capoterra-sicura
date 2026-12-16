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
