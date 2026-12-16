# Capoterra SiCura

Sito con cui i cittadini di Capoterra segnalano problemi sul territorio (perdite idriche, buche, marciapiedi rotti…).
Le segnalazioni non sono pubbliche: ogni notte, per ciascuna tipologia, gli indirizzi email collegati ricevono un
report PDF con le segnalazioni della giornata. Amministratori e tecnici comunali lavorano in un'area riservata.

## Funzioni

**Cittadino** (`/segnala`), senza registrazione:
- tipologia da elenco a discesa, indirizzo o località, descrizione facoltativa;
- fino a 3 foto (numero modificabile), ridotte nel browser e ripulite dai metadati (EXIF, GPS) sul server;
- email facoltativa per ricevere la conferma e gli aggiornamenti di stato;
- protezione anti-spam: campo trappola, limite di invii per dispositivo, Cloudflare Turnstile se configurato.

**Area riservata** (`/accesso`), con accesso in due passaggi (password + codice a 6 cifre):
- **Amministratori**: vedono e modificano tutto (segnalazioni, foto, stati, tipologie con i relativi indirizzi email,
  utenti, impostazioni del sito), eliminano segnalazioni, scaricano e rispediscono i report, consultano il registro attività.
- **Tecnici comunali**: vedono solo le segnalazioni **aperte** delle tipologie di loro competenza, le segnano
  “In attesa di soluzione” o “Risolta” e aggiungono note interne.

Stati: Nuova, In attesa di soluzione, Risolta, Respinta, Duplicata.

**Report di mezzanotte**: un cron di Vercel (23:15 UTC, cioè 00:15 in inverno e 01:15 in estate) invia per ogni
tipologia con segnalazioni nella giornata appena conclusa un'email con PDF allegato a tutti gli indirizzi collegati.
Nessuna email se la giornata è vuota; un report già inviato non viene rispedito.

### Privacy (GDPR) e sicurezza (NIS2)
- nessun dato anagrafico; l'email del cittadino è facoltativa e viene **cancellata alla chiusura** della segnalazione;
- nessun indirizzo IP salvato: il limite di invii usa un'impronta HMAC che cambia ogni giorno e si cancella dopo 48 ore;
- foto servite solo agli utenti autorizzati, mai pubbliche;
- password con Argon2id, sessioni salvate solo come impronta SHA-256, cookie `HttpOnly`;
- registro delle operazioni dell'area riservata;
- informativa privacy in bozza su `/privacy` (da far verificare a un consulente).

### Secondo fattore: modalità di prova
Con `DUE_FATTORI_MODALITA=simulato` il codice a 6 cifre viene **mostrato a video** nella pagina di verifica.
Nella versione definitiva sarà generato da Google Authenticator (TOTP); lo schema dati ha già il campo `totp_segreto`.

## Tecnologie
- [Next.js 16](https://nextjs.org) (App Router, Cache Components, Server Actions) con React 19 e TypeScript
- Tailwind CSS 4
- PostgreSQL con estensione **PostGIS** (colonna `posizione` già pronta per la geolocalizzazione del dispositivo)
- Drizzle ORM e drizzle-kit per le migrazioni
- sharp (foto), pdf-lib (report), Nodemailer (email), Zod (validazione)

## Avvio in locale
Requisiti: Node.js 22 o superiore e Docker (oppure un PostgreSQL con PostGIS).

```bash
cp .env.example .env.local   # compila i valori; per gli script serve anche .env (stesso contenuto)
cp .env.local .env
docker compose up -d         # database PostgreSQL + PostGIS
npm install
npm run db:migrate           # crea le tabelle
npm run db:seed              # tipologie di esempio + primo amministratore (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev                  # http://localhost:3000
```

In modalità simulata le email non partono: si leggono nell'area riservata, pagina Email.
Per provare il report notturno:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/giornaliero?giorno=2026-12-16"
```

Altri comandi: `npm test` (test unitari), `npm run lint`, `npm run typecheck`, `npm run db:generate` (nuova migrazione dopo
una modifica a `src/db/schema.ts`), `npm run db:studio`.

## Pubblicazione su Vercel
1. Su Vercel: **Add New → Project**, scegli il repository `capoterra-sicura` e premi **Deploy**
   (il primo deploy fallisce perché manca il database: è normale).
2. Nel progetto: **Storage → Create Database → Neon** (regione Europa), collegalo al progetto.
   Vercel aggiunge da solo `DATABASE_URL`.
3. In **Settings → Environment Variables** aggiungi:
   `ADMIN_EMAIL`, `ADMIN_PASSWORD` (almeno 12 caratteri), `SEGRETO_APP` e `CRON_SECRET`
   (due frasi lunghe e casuali, diverse tra loro).
4. **Deployments → ⋯ → Redeploy**. A ogni deploy `vercel-build` crea o aggiorna le tabelle, inserisce
   le tipologie di esempio (solo se non ce ne sono) e il primo amministratore (solo se non esiste), poi compila il sito.
5. Accedi da `/accesso` e cambia subito la password dal Profilo.

Le email sono **simulate** (`EMAIL_MODALITA=simulato`, predefinito): non partono e si leggono in
Area riservata → Email, PDF compresi. Per l'invio reale imposta `EMAIL_MODALITA=smtp`, `SMTP_URL` ed `EMAIL_MITTENTE`.

Il cron notturno è definito in `vercel.json`. Sul piano Hobby Vercel lo esegue una volta al giorno entro l'ora indicata.

## Struttura
```
src/app/            pagine (cittadino, accesso, area-riservata) e API (foto, report PDF, cron)
src/db/             schema del database (Drizzle)
src/lib/            logica: sessioni e 2FA, report, PDF, email, limiti, date nel fuso di Roma
drizzle/            migrazioni SQL
scripts/seed.ts     dati iniziali
tests/              test unitari (Vitest)
```

## Prossimi passi
- geolocalizzazione facoltativa del dispositivo (la colonna PostGIS è già presente);
- Google Authenticator al posto del codice simulato;
- conservazione automatica: cancellazione delle segnalazioni chiuse dopo il periodo stabilito nell'informativa;
- eventuale agente AI per proporre la tipologia corretta e segnalare i duplicati.
