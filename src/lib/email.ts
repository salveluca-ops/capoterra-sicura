import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

export type Allegato = { filename: string; content: Buffer; contentType: string };

export type MessaggioEmail = {
  a: string | string[];
  oggetto: string;
  testo: string;
  allegati?: Allegato[];
};

let trasporto: Transporter | null = null;

function ottieniTrasporto(): Transporter | null {
  const url = process.env.SMTP_URL;
  if (!url) return null;
  trasporto ??= nodemailer.createTransport(url);
  return trasporto;
}

/** Invia un'email; senza SMTP configurato la scrive solo nel log. */
export async function inviaEmail(msg: MessaggioEmail): Promise<void> {
  const t = ottieniTrasporto();
  const destinatari = Array.isArray(msg.a) ? msg.a : [msg.a];
  if (!t) {
    console.info(
      `[email non inviata: SMTP_URL assente] A: ${destinatari.join(", ")} | Oggetto: ${msg.oggetto}` +
        (msg.allegati?.length ? ` | Allegati: ${msg.allegati.map((a) => a.filename).join(", ")}` : "") +
        `\n${msg.testo}`,
    );
    return;
  }
  await t.sendMail({
    from: process.env.EMAIL_MITTENTE,
    to: destinatari,
    subject: msg.oggetto,
    text: msg.testo,
    attachments: msg.allegati,
  });
}

export function urlSito(percorso = "") {
  const base = (process.env.SITO_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${percorso}`;
}
