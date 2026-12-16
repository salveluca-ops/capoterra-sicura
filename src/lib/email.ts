import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { lt } from "drizzle-orm";
import { db, schema } from "@/db";

export type Allegato = { filename: string; content: Buffer; contentType: string };

export type MessaggioEmail = {
  a: string | string[];
  oggetto: string;
  testo: string;
  allegati?: Allegato[];
};

let trasporto: Transporter | null = null;

/**
 * "simulato" (predefinito): le email non partono, vengono salvate nel database
 * e si leggono nell'area riservata. "smtp": invio reale tramite SMTP_URL.
 */
export function modalitaEmail(): "simulato" | "smtp" {
  return process.env.EMAIL_MODALITA === "smtp" && process.env.SMTP_URL ? "smtp" : "simulato";
}

/** Invia un'email, oppure la salva come simulata. */
export async function inviaEmail(msg: MessaggioEmail): Promise<void> {
  const destinatari = Array.isArray(msg.a) ? msg.a : [msg.a];
  if (modalitaEmail() === "simulato") {
    const allegato = msg.allegati?.[0];
    await db.insert(schema.emailSimulate).values({
      destinatari,
      oggetto: msg.oggetto,
      testo: msg.testo,
      allegatoNome: allegato?.filename ?? null,
      allegatoTipo: allegato?.contentType ?? null,
      allegatoDati: allegato?.content ?? null,
    });
    console.info(`[email simulata] A: ${destinatari.join(", ")} | Oggetto: ${msg.oggetto}`);
    return;
  }
  trasporto ??= nodemailer.createTransport(process.env.SMTP_URL!);
  await trasporto.sendMail({
    from: process.env.EMAIL_MITTENTE,
    to: destinatari,
    subject: msg.oggetto,
    text: msg.testo,
    attachments: msg.allegati,
  });
}

export function urlSito(percorso = "") {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const base = (
    process.env.SITO_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")
  ).replace(/\/$/, "");
  return `${base}${percorso}`;
}

/** Le email simulate contengono anche indirizzi dei cittadini: si tengono 30 giorni. */
export async function pulisciEmailSimulate() {
  const soglia = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  await db.delete(schema.emailSimulate).where(lt(schema.emailSimulate.creatoIl, soglia));
}
