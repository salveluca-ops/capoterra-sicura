CREATE TYPE "public"."ruolo_utente" AS ENUM('amministratore', 'tecnico');--> statement-breakpoint
CREATE TYPE "public"."stato_segnalazione" AS ENUM('nuova', 'in_attesa', 'risolta', 'respinta', 'duplicata');--> statement-breakpoint
CREATE TYPE "public"."stato_sessione" AS ENUM('in_attesa_2fa', 'attiva');--> statement-breakpoint
CREATE TABLE "foto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"segnalazione_id" uuid NOT NULL,
	"tipo_mime" text NOT NULL,
	"dati" "bytea" NOT NULL,
	"larghezza" integer NOT NULL,
	"altezza" integer NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "impostazioni" (
	"chiave" text PRIMARY KEY NOT NULL,
	"valore" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limiti_invio" (
	"chiave" text NOT NULL,
	"finestra" timestamp with time zone NOT NULL,
	"conteggio" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "limiti_invio_chiave_finestra_pk" PRIMARY KEY("chiave","finestra")
);
--> statement-breakpoint
CREATE TABLE "note" (
	"id" serial PRIMARY KEY NOT NULL,
	"segnalazione_id" uuid NOT NULL,
	"autore_id" uuid,
	"testo" text NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registro_attivita" (
	"id" serial PRIMARY KEY NOT NULL,
	"utente_id" uuid,
	"azione" text NOT NULL,
	"dettagli" jsonb,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_inviati" (
	"giorno" date NOT NULL,
	"tipologia_id" integer NOT NULL,
	"numero_segnalazioni" integer NOT NULL,
	"inviato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_inviati_giorno_tipologia_id_pk" PRIMARY KEY("giorno","tipologia_id")
);
--> statement-breakpoint
CREATE TABLE "segnalazioni" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" serial NOT NULL,
	"tipologia_id" integer NOT NULL,
	"indirizzo" text NOT NULL,
	"descrizione" text,
	"email_contatto" text,
	"posizione" geometry(point, 4326),
	"stato" "stato_segnalazione" DEFAULT 'nuova' NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"aggiornato_il" timestamp with time zone DEFAULT now() NOT NULL,
	"chiuso_il" timestamp with time zone,
	CONSTRAINT "segnalazioni_numero_unique" UNIQUE("numero")
);
--> statement-breakpoint
CREATE TABLE "sessioni" (
	"id" text PRIMARY KEY NOT NULL,
	"utente_id" uuid NOT NULL,
	"stato" "stato_sessione" NOT NULL,
	"codice_hash" text,
	"codice_simulato" text,
	"codice_scadenza" timestamp with time zone,
	"tentativi" integer DEFAULT 0 NOT NULL,
	"scadenza" timestamp with time zone NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tipologie" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"descrizione" text,
	"email_destinatari" text[] DEFAULT '{}'::text[] NOT NULL,
	"attiva" boolean DEFAULT true NOT NULL,
	"ordine" integer DEFAULT 0 NOT NULL,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tipologie_nome_unique" UNIQUE("nome")
);
--> statement-breakpoint
CREATE TABLE "utenti" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"nome" text NOT NULL,
	"password_hash" text NOT NULL,
	"ruolo" "ruolo_utente" NOT NULL,
	"attivo" boolean DEFAULT true NOT NULL,
	"totp_segreto" text,
	"ultimo_accesso" timestamp with time zone,
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utenti_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "utenti_tipologie" (
	"utente_id" uuid NOT NULL,
	"tipologia_id" integer NOT NULL,
	CONSTRAINT "utenti_tipologie_utente_id_tipologia_id_pk" PRIMARY KEY("utente_id","tipologia_id")
);
--> statement-breakpoint
ALTER TABLE "foto" ADD CONSTRAINT "foto_segnalazione_id_segnalazioni_id_fk" FOREIGN KEY ("segnalazione_id") REFERENCES "public"."segnalazioni"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_segnalazione_id_segnalazioni_id_fk" FOREIGN KEY ("segnalazione_id") REFERENCES "public"."segnalazioni"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_autore_id_utenti_id_fk" FOREIGN KEY ("autore_id") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registro_attivita" ADD CONSTRAINT "registro_attivita_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_inviati" ADD CONSTRAINT "report_inviati_tipologia_id_tipologie_id_fk" FOREIGN KEY ("tipologia_id") REFERENCES "public"."tipologie"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "segnalazioni" ADD CONSTRAINT "segnalazioni_tipologia_id_tipologie_id_fk" FOREIGN KEY ("tipologia_id") REFERENCES "public"."tipologie"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessioni" ADD CONSTRAINT "sessioni_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utenti_tipologie" ADD CONSTRAINT "utenti_tipologie_utente_id_utenti_id_fk" FOREIGN KEY ("utente_id") REFERENCES "public"."utenti"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "utenti_tipologie" ADD CONSTRAINT "utenti_tipologie_tipologia_id_tipologie_id_fk" FOREIGN KEY ("tipologia_id") REFERENCES "public"."tipologie"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "registro_creato_il_idx" ON "registro_attivita" USING btree ("creato_il");--> statement-breakpoint
CREATE INDEX "segnalazioni_creato_il_idx" ON "segnalazioni" USING btree ("creato_il");--> statement-breakpoint
CREATE INDEX "segnalazioni_tipologia_stato_idx" ON "segnalazioni" USING btree ("tipologia_id","stato");--> statement-breakpoint
CREATE INDEX "segnalazioni_posizione_idx" ON "segnalazioni" USING gist ("posizione");