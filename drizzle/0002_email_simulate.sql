CREATE TABLE "email_simulate" (
	"id" serial PRIMARY KEY NOT NULL,
	"destinatari" text[] NOT NULL,
	"oggetto" text NOT NULL,
	"testo" text NOT NULL,
	"allegato_nome" text,
	"allegato_tipo" text,
	"allegato_dati" "bytea",
	"creato_il" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "email_simulate_creato_il_idx" ON "email_simulate" USING btree ("creato_il");