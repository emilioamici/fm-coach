# Portare l'app in produzione su Google (checklist)

Con il solo scope **`drive.file`** (non sensibile) **non serve la verifica di Google**: basta pubblicare l'app. Pubblicare è necessario perché in modalità *Testing* il token di rinnovo scade dopo 7 giorni e l'accesso persistente non dura.

L'app è pubblicata sul dominio personalizzato **francescomarziali-coach.it** (GitHub Pages, vedi README → *Dominio personalizzato*).

## 0. Prima di tutto: pubblica il sito
Le pagine devono essere online all'indirizzo che darai a Google.
1. Fai il **merge della PR** su `main` e abilita **Settings → Pages → Source: GitHub Actions**.
2. Controlla che si aprano:
   - App: `https://francescomarziali-coach.it/`
   - Privacy policy: `https://francescomarziali-coach.it/privacy.html`

## 1. Schermata di consenso OAuth (Google Auth Platform)
**Branding**
| Campo | Valore |
|---|---|
| Nome app | `FM Coach` (deve coincidere con ciò che l'utente vede nell'app) |
| Email di assistenza | la tua email |
| Logo | **lascia vuoto** (caricarlo obbliga alla verifica) |
| Home page dell'app | `https://francescomarziali-coach.it/info.html` (la pagina iniziale è una schermata di accesso e Google la rifiuta) |
| Link informativa sulla privacy | `https://francescomarziali-coach.it/privacy.html` |
| Link condizioni di servizio | facoltativo, lascia vuoto |
| Domini autorizzati | `francescomarziali-coach.it` — **vedi nota sotto** |
| Email contatto sviluppatore | la tua email |

> **Nota dominio:** per usare `francescomarziali-coach.it` come dominio autorizzato Google può chiedere di **verificarne la proprietà** (Google Search Console → aggiungi proprietà «Dominio» → record `TXT` da inserire nella zona DNS su Register.it). Con solo scope non sensibili i campi di Branding (home page, privacy, domini) sono **facoltativi**: se la verifica non è pronta, lasciali vuoti e pubblica lo stesso.

**Accesso ai dati (Data Access)**
- Aggiungi **solo** `https://www.googleapis.com/auth/drive.file`.
- Non aggiungere scope `drive` o `drive.readonly` (sono sensibili/limitati e richiederebbero verifica).

**Pubblico (Audience)**
- Tipo di utente: **Esterno**.
- Stato di pubblicazione: **Pubblica app → In produzione**.
- Non devi inviare l'app a verifica: gli scope non sensibili non la richiedono.

## 2. Credenziali (ID client OAuth, tipo Applicazione web)
- **Origini JavaScript autorizzate**: `https://francescomarziali-coach.it` (senza percorso). Per lo sviluppo anche `http://localhost:5173`.
- **URI di reindirizzamento autorizzati** (solo con il Worker): `https://<tuo-worker>.workers.dev/auth/callback`.

## 3. API abilitate
Google Drive API e Google Picker API.

## 4. Chiave API del Picker (solo se non usi il ponte del Worker)
Limitala per **referrer HTTP** (`https://francescomarziali-coach.it/*`, `http://localhost:5173/*`) e per **API** (*Google Picker API*). Se il Picker risponde «API key invalid» vedi il README (sezione *Se il Picker dice «API key invalid»*). Con il ponte del Worker il Picker non serve.

## 5. Dopo la pubblicazione
1. In **Profilo → Scollega account** e poi **Collega Google**: serve un nuovo accesso, perché i token emessi in *Testing* scadono dopo 7 giorni.
2. Se hai attivato il Worker, controlla che `…/health` risponda `auth: true`, `push: true` (vedi `worker/README.md`).
3. Prova con un secondo account Google (non di prova): non deve comparire l'avviso "app non verificata" né il blocco "accesso bloccato".

## Cosa descrivere se Google chiede chiarimenti
- **Perché `drive.file`**: l'app salva i piani di allenamento in file JSON sul Drive dell'utente e li condivide con l'atleta invitato; vede solo i file creati dall'app o scelti con il Picker.
- **Uso dei dati**: solo per le funzioni dell'app; nessuna vendita, pubblicità o addestramento di modelli (vedi la sezione *Limited Use* della privacy policy).
- **Server**: facoltativo; conserva il token di rinnovo cifrato e le iscrizioni push, non i piani.

## 6. Nome «FM Coach» nella schermata di consenso (al posto di `….workers.dev`)
Se l'accesso passa dal Worker, la schermata di Google mostra il dominio dell'indirizzo di ritorno (`…workers.dev`) invece del nome dell'app, perché Google mostra il nome solo se il **branding è verificato**, e `workers.dev` non è un dominio verificabile da te. Serve portare il Worker su un indirizzo di `francescomarziali-coach.it`:
1. **Cloudflare**: aggiungi `francescomarziali-coach.it` come sito (piano gratuito) e sposta i nameserver da Register.it a quelli indicati (ricrea gli stessi record `A`/`AAAA`/`CNAME` del sito, **come «Solo DNS», nuvola grigia**). Poi nel Worker: *Settings → Domains & Routes → Add → Custom domain* → `api.francescomarziali-coach.it`.
2. **Google Cloud → Credenziali → ID client OAuth**: aggiungi l'URI di reindirizzamento `https://api.francescomarziali-coach.it/auth/callback` (tieni quello vecchio finché non hai finito).
3. **GitHub → Settings → Secrets and variables → Actions → Variables**: cambia `VITE_PUSH_URL` in `https://api.francescomarziali-coach.it` e rilancia il deploy.
4. **Google Auth Platform → Branding**: nome `FM Coach`, home page `https://francescomarziali-coach.it/info.html`, informativa `https://francescomarziali-coach.it/privacy.html`, condizioni `https://francescomarziali-coach.it/termini.html`, domini autorizzati `francescomarziali-coach.it` (la proprietà del dominio si verifica in Search Console con un record `TXT`). Poi **Verifica il branding**; in genere risponde in pochi giorni.
5. Quando la schermata mostra «FM Coach», togli l'URI di reindirizzamento vecchio e `ALLOWED_ORIGINS`/`wrangler.toml` non cambiano (restano com'erano).
Chi è già collegato non perde l'accesso: la sessione sta nel KV del Worker, che resta lo stesso.

## Google Calendar (1.2.4)

L'app chiede in più, **solo al coach e solo quando attiva «Google Calendar» nel Profilo**, lo scope `https://www.googleapis.com/auth/calendar.app.created` (crea un calendario «FM Coach» e vede solo quello).
- Va aggiunto in Console → Google Auth platform → Accesso ai dati (e abilitata la **Google Calendar API** nel progetto).
- Se la console lo segnala come **sensibile**, serve la verifica a parte (video dimostrativo, giustificazione dello scope) prima di aprire a tutti; finché non è verificato valgono la schermata «app non verificata» e il limite di 100 utenti.
- Il consenso è un popup separato (Google Identity Services): il login con Drive e il Worker non cambiano.
