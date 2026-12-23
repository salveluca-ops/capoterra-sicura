/**
 * Dati iniziali: tipologie di esempio (solo se non ce n'è nessuna) e primo
 * amministratore (solo se non esiste nessun amministratore). Si può rieseguire
 * senza danni: su Vercel parte a ogni deploy, e il sito stesso ripete il
 * controllo alla prima visita.
 * Uso: npm run db:seed  (legge DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD)
 */
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { assicuraAmministratore, assicuraTipologie } from "../src/lib/dati-iniziali";

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL non impostata");
  const sql = postgres(url, { max: 1 });
  const db = drizzle(sql, { schema });
  const create = await assicuraTipologie(db);
  console.log(create ? `Create ${create} tipologie di esempio` : "Tipologie già presenti: nessuna modifica");
  const admin = await assicuraAmministratore(db);
  console.log(
    {
      creato: "Primo amministratore creato",
      presente: "Amministratore già presente",
      non_configurato: "ADMIN_EMAIL/ADMIN_PASSWORD (almeno 12 caratteri) non impostati: nessun amministratore creato",
    }[admin],
  );
  await sql.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
