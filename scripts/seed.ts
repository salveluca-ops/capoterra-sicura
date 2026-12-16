/**
 * Dati iniziali: tipologie di esempio (solo se non ce n'è nessuna) e primo
 * amministratore (solo se l'email non esiste già). Si può rieseguire senza danni:
 * su Vercel parte a ogni deploy.
 * Uso: npm run db:seed  (legge DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD)
 */
import "dotenv/config";
import { hash } from "@node-rs/argon2";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

const TIPOLOGIE = [
  { nome: "Perdita idrica", descrizione: "Acqua che fuoriesce da tubature, tombini o dalla strada." },
  { nome: "Perdita fognaria", descrizione: "Fuoriuscite o cattivi odori da fogne e pozzetti." },
  { nome: "Buca sulla strada", descrizione: "Buche o avvallamenti pericolosi sulla carreggiata." },
  { nome: "Marciapiede rotto", descrizione: "Mattonelle sollevate, cordoli rotti, barriere per disabili." },
  { nome: "Illuminazione pubblica guasta", descrizione: "Lampioni spenti, intermittenti o danneggiati." },
  { nome: "Rifiuti abbandonati", descrizione: "Discariche abusive o rifiuti lasciati fuori dai cassonetti." },
  { nome: "Segnaletica danneggiata", descrizione: "Cartelli caduti, semafori guasti, strisce cancellate." },
  { nome: "Verde pubblico", descrizione: "Alberi pericolanti, rami caduti, erba alta, aiuole incolte." },
  { nome: "Altro", descrizione: "Qualsiasi altro problema sul territorio." },
];

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL non impostata");
  const sql = postgres(url, { max: 1 });
  const db = drizzle(sql, { schema });

  const esistenti = await db.select({ id: schema.tipologie.id }).from(schema.tipologie).limit(1);
  if (esistenti.length === 0) {
    await db.insert(schema.tipologie).values(TIPOLOGIE.map((t, i) => ({ ...t, ordine: (i + 1) * 10 })));
    console.log(`Create ${TIPOLOGIE.length} tipologie di esempio`);
  } else {
    console.log("Tipologie già presenti: nessuna modifica");
  }

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    if (password.length < 12) throw new Error("ADMIN_PASSWORD deve avere almeno 12 caratteri");
    const righe = await db
      .insert(schema.utenti)
      .values({
        email,
        nome: "Amministratore",
        ruolo: "amministratore",
        passwordHash: await hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 }),
      })
      .onConflictDoNothing({ target: schema.utenti.email })
      .returning({ id: schema.utenti.id });
    console.log(righe.length ? `Amministratore creato: ${email}` : `Amministratore già presente: ${email}`);
  } else {
    console.log("ADMIN_EMAIL/ADMIN_PASSWORD non impostati: nessun amministratore creato.");
  }
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
