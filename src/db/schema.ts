import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  date,
  geometry,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() {
    return "bytea";
  },
});

const creatoIl = () =>
  timestamp("creato_il", { withTimezone: true }).notNull().defaultNow();

/** Stati di una segnalazione. */
export const statoSegnalazione = pgEnum("stato_segnalazione", [
  "nuova",
  "in_attesa",
  "risolta",
  "respinta",
  "duplicata",
]);

export const ruoloUtente = pgEnum("ruolo_utente", ["amministratore", "tecnico"]);

export const statoSessione = pgEnum("stato_sessione", [
  "in_attesa_2fa",
  "attiva",
]);

/** Tipologie selezionabili dal cittadino, con gli indirizzi a cui va il report. */
export const tipologie = pgTable("tipologie", {
  id: serial("id").primaryKey(),
  nome: text("nome").notNull().unique(),
  descrizione: text("descrizione"),
  emailDestinatari: text("email_destinatari")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  attiva: boolean("attiva").notNull().default(true),
  ordine: integer("ordine").notNull().default(0),
  creatoIl: creatoIl(),
});

export const segnalazioni = pgTable(
  "segnalazioni",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Numero progressivo, mostrato al cittadino come codice (es. CS-2026-00042). */
    numero: serial("numero").notNull().unique(),
    tipologiaId: integer("tipologia_id")
      .notNull()
      .references(() => tipologie.id, { onDelete: "restrict" }),
    indirizzo: text("indirizzo").notNull(),
    descrizione: text("descrizione"),
    /** Facoltativa; cancellata automaticamente quando la segnalazione si chiude. */
    emailContatto: text("email_contatto"),
    /** Predisposta per la geolocalizzazione del dispositivo (fase successiva). */
    posizione: geometry("posizione", { type: "point", mode: "xy", srid: 4326 }),
    stato: statoSegnalazione("stato").notNull().default("nuova"),
    creatoIl: creatoIl(),
    aggiornatoIl: timestamp("aggiornato_il", { withTimezone: true })
      .notNull()
      .defaultNow(),
    chiusoIl: timestamp("chiuso_il", { withTimezone: true }),
  },
  (t) => [
    index("segnalazioni_creato_il_idx").on(t.creatoIl),
    index("segnalazioni_tipologia_stato_idx").on(t.tipologiaId, t.stato),
    index("segnalazioni_posizione_idx").using("gist", t.posizione),
  ],
);

/** Foto già ridotte e ripulite dai metadati (EXIF, GPS). */
export const foto = pgTable("foto", {
  id: uuid("id").primaryKey().defaultRandom(),
  segnalazioneId: uuid("segnalazione_id")
    .notNull()
    .references(() => segnalazioni.id, { onDelete: "cascade" }),
  tipoMime: text("tipo_mime").notNull(),
  dati: bytea("dati").notNull(),
  larghezza: integer("larghezza").notNull(),
  altezza: integer("altezza").notNull(),
  creatoIl: creatoIl(),
});

export const utenti = pgTable("utenti", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  nome: text("nome").notNull(),
  passwordHash: text("password_hash").notNull(),
  ruolo: ruoloUtente("ruolo").notNull(),
  attivo: boolean("attivo").notNull().default(true),
  /** Per Google Authenticator nella versione definitiva. */
  totpSegreto: text("totp_segreto"),
  ultimoAccesso: timestamp("ultimo_accesso", { withTimezone: true }),
  creatoIl: creatoIl(),
});

/** Tipologie di competenza di ciascun tecnico. */
export const utentiTipologie = pgTable(
  "utenti_tipologie",
  {
    utenteId: uuid("utente_id")
      .notNull()
      .references(() => utenti.id, { onDelete: "cascade" }),
    tipologiaId: integer("tipologia_id")
      .notNull()
      .references(() => tipologie.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.utenteId, t.tipologiaId] })],
);

export const sessioni = pgTable("sessioni", {
  /** Impronta SHA-256 del token nel cookie: il token in chiaro non è salvato. */
  id: text("id").primaryKey(),
  utenteId: uuid("utente_id")
    .notNull()
    .references(() => utenti.id, { onDelete: "cascade" }),
  stato: statoSessione("stato").notNull(),
  codiceHash: text("codice_hash"),
  /** Solo in modalità "simulato": il codice da mostrare a video. */
  codiceSimulato: text("codice_simulato"),
  codiceScadenza: timestamp("codice_scadenza", { withTimezone: true }),
  tentativi: integer("tentativi").notNull().default(0),
  scadenza: timestamp("scadenza", { withTimezone: true }).notNull(),
  creatoIl: creatoIl(),
});

export const note = pgTable("note", {
  id: serial("id").primaryKey(),
  segnalazioneId: uuid("segnalazione_id")
    .notNull()
    .references(() => segnalazioni.id, { onDelete: "cascade" }),
  autoreId: uuid("autore_id").references(() => utenti.id, {
    onDelete: "set null",
  }),
  testo: text("testo").notNull(),
  creatoIl: creatoIl(),
});

/** Registro delle operazioni dell'area riservata (utile anche per NIS2). */
export const registroAttivita = pgTable(
  "registro_attivita",
  {
    id: serial("id").primaryKey(),
    utenteId: uuid("utente_id").references(() => utenti.id, {
      onDelete: "set null",
    }),
    azione: text("azione").notNull(),
    dettagli: jsonb("dettagli").$type<Record<string, unknown>>(),
    creatoIl: creatoIl(),
  },
  (t) => [index("registro_creato_il_idx").on(t.creatoIl)],
);

/** Variabili modificabili dagli amministratori. */
export const impostazioni = pgTable("impostazioni", {
  chiave: text("chiave").primaryKey(),
  valore: text("valore").notNull(),
});

/** Contatori anonimi per il limite di invii (nessun IP in chiaro). */
export const limitiInvio = pgTable(
  "limiti_invio",
  {
    chiave: text("chiave").notNull(),
    finestra: timestamp("finestra", { withTimezone: true }).notNull(),
    conteggio: integer("conteggio").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.chiave, t.finestra] })],
);

/** Report giornalieri già inviati, per non spedirli due volte. */
export const reportInviati = pgTable(
  "report_inviati",
  {
    giorno: date("giorno").notNull(),
    tipologiaId: integer("tipologia_id")
      .notNull()
      .references(() => tipologie.id, { onDelete: "cascade" }),
    numeroSegnalazioni: integer("numero_segnalazioni").notNull(),
    inviatoIl: timestamp("inviato_il", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.giorno, t.tipologiaId] })],
);

/**
 * Email non spedite davvero (modalità di prova): restano consultabili
 * dagli amministratori e vengono cancellate dopo 30 giorni.
 */
export const emailSimulate = pgTable(
  "email_simulate",
  {
    id: serial("id").primaryKey(),
    destinatari: text("destinatari").array().notNull(),
    oggetto: text("oggetto").notNull(),
    testo: text("testo").notNull(),
    allegatoNome: text("allegato_nome"),
    allegatoTipo: text("allegato_tipo"),
    allegatoDati: bytea("allegato_dati"),
    creatoIl: creatoIl(),
  },
  (t) => [index("email_simulate_creato_il_idx").on(t.creatoIl)],
);

export type Tipologia = typeof tipologie.$inferSelect;
export type Segnalazione = typeof segnalazioni.$inferSelect;
export type Utente = typeof utenti.$inferSelect;
export type StatoSegnalazione = (typeof statoSegnalazione.enumValues)[number];
export type RuoloUtente = (typeof ruoloUtente.enumValues)[number];
