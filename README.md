# FM Coach 🏋️

Web app **mobile-first (PWA)** per gestire e tracciare piani di allenamento — running, Hyrox, fitness funzionale, palestra, tennis — con ruoli **Atleta** e **Coach** e sincronizzazione su **Google Drive**. Nessun backend per i dati: tutto gira nel browser e i dati stanno nel tuo Drive. Un **Worker Cloudflare facoltativo** aggiunge l'accesso persistente e le notifiche push (vedi sotto).

Stile grafico e architettura: temi grigio chiaro e grigio antracite + automatico, Liquid Glass solo su navigazione/fogli/avvisi, sfondo vivo, logo con icona manubrio in testata.

**Stack:** React 18 · Vite · TypeScript strict · Tailwind CSS 3.4 · Framer Motion · lucide-react · vite-plugin-pwa.

## Funzioni

- **Oggi** – l'allenamento del giorno a blocchi (riscaldamento / blocco centrale / defaticamento), note del coach, "Completa & inserisci feedback".
- **Timer e superset** – dal tasto «Timer» (Oggi) o «Avvia timer» (dettaglio sessione) parte un timer guidato: serie, recuperi, esercizi a tempo (campo *Durata*) o da spuntare con «Fatto», +15 s di recupero, pausa/salta/indietro, suoni e vibrazione, schermo sempre acceso (Wake Lock); a fine allenamento il tempo precompila il feedback. «Timer rapido» in Oggi: lavoro/recupero/giri liberi. Nell'editor «Aggiungi superset» o «Unisci al precedente in superset»: gli esercizi si alternano (A1, B1, recupero, A2, B2…). Nel JSON basta lo stesso `supersetId` su blocchi consecutivi. Limite iPhone: a schermo bloccato il web non può suonare.
- **Importa da un file con la tua AI** – in Importa, «Copia il prompt per l'AI»: lo incolli in ChatGPT, Claude o simili insieme al file (PDF, Excel, foto…) e ricopi qui il JSON che risponde, che compare per il controllo prima dell'import. L'app non invia file a nessun servizio AI.
- **Assistente IA (solo coach)** – tasto ✨ in alto: una chat che risponde solo a domande su come si usa l'app; non riceve file, non vede i piani e non modifica nulla. Usa Workers AI di Cloudflare (gratis, vedi [`worker/README.md`](worker/README.md)). Ciò che sa viene dal tour guidato e da questo README: dopo averli cambiati, `node scripts/gen-knowledge.mjs` (lo controlla un test) e redeploy del Worker.
- **Modifica delle schede con l'IA (solo coach)** – Schede → matita su una scheda (modello, copia di un atleta o scheda nuova) → «Modifica con l'IA»: si scrive cosa cambiare, oppure si tocca il microfono e si detta un messaggio vocale (massimo un minuto), che diventa testo da controllare e poi inviare. L'app mostra il prima e dopo: «Applica» porta le modifiche nella scheda aperta, «Scarta» le butta; si salva con il segno di spunta in alto. Ogni nuova richiesta parte dalla proposta precedente. Le note non vengono lette dall'IA e c'è un limite giornaliero condiviso con l'assistente ✨. Per ora funziona solo con le schede di forza, non con il piano degli allenamenti.
- **Temi colore** – Profilo → Aspetto → Colori: 7 palette (Notte viola, Caffè bordeaux, Foresta, Rubino e blu, Oceano, Pesca e rosa, Junior Tennis Perugia con il suo logo al posto di quello dell'app) oltre al Classico, ognuna con variante chiara e scura. Si rigenerano con `node scripts/gen-palettes.mjs` (modifica i colori lì, non in `src/palettes.css`).
- **FM Coach, mascotte e icona** – nome «FM Coach»; tre mascotte (coach, «Ragazzo» e «Ragazza» per gli atleti, in `public/brand/mascot-*.webp`, intere e a mezzobusto; il coach sceglie quella di ogni atleta o gruppo dall'icona delle impostazioni sulla scheda → Mascotte) compaiono in accesso, intestazione (nel logo; a destra l'ingranaggio delle impostazioni), stati vuoti, timer, tutorial e impostazioni. L'icona è il mezzobusto del coach con il cappellino su grigio antracite, con la scritta «FM Coach» (nelle favicon solo il mezzobusto): si rigenera con `python3 scripts/gen-icons.py` (serve Pillow; la scritta è già disegnata in `scripts/icon-wordmark.png`).
- **Modalità Nostalgia** (solo coach, Impostazioni → Aspetto) – tema sempre scuro, mascotte e logo «LUCE» in oro al posto di «FM». Per dispositivo; vale solo mentre il ruolo è Coach.
- **Delega del coach** – Impostazioni → Delega (coach): si scrive l'email Google di un account delegato (max 5). Nelle impostazioni del delegato compare «Impersona Coach»: da lì l'app usa l'accesso del coach (stessi atleti, registro e schede; le notifiche push e gli inviti sono disattivati) con un avviso in alto e il tasto «Esci». Funziona col Worker (ponte + accesso persistente del coach, `COACH_EMAILS` se impostato): il Worker concede al delegato un token d'accesso del coach solo se la sua email è tra i delegati, il token di rinnovo non esce dal Worker e togliere il delegato chiude l'accesso (il token già emesso scade entro un'ora). Endpoint `/delegate/*` in `worker/src/delegate.ts`; richiede il redeploy del Worker.
- **Info sull'app** (Impostazioni): versione, «Novità» e i riferimenti dell'autore con i pulsanti per LinkedIn e Instagram (gli indirizzi sono in `src/lib/about.ts`; un pulsante compare solo se il suo indirizzo è impostato).
- **Piano** – vista settimanale e mensile, aggiunta/modifica/duplica/elimina sessioni, copia della settimana precedente, **import/export JSON** (con modello di esempio), **PDF del piano completo da stampare** (Importa / Esporta → «Tutto il piano in PDF»: A4, una settimana per pagina in tabella, con mascotte e nome del coach e numeri di pagina; con il tema Junior Tennis Perugia attivo anche i colori e il logo del club; la libreria jsPDF si carica solo all'uso).
- **Atleti / Progressi** – *Coach*: elenco atleti, completamento settimanale, feedback recenti, inviti. *Atleta*: sessioni, ore, km, RPE medio, grafici e storico.
- **Profilo** – ruolo (Atleta/Coach, cambiabile in ogni momento), tema e lingua (italiano/inglese), Client ID, stato di sincronizzazione, collegamento a un coach, backup.
- **Tour guidato** (è la guida iniziale): parte da solo alla prima apertura, con un benvenuto e poi evidenzia i pulsanti reali dell'app, cambiando scheda da solo, con passi diversi per coach e atleta; spiega anche come aggiungere l'app alla schermata Home (iPhone/iPad e Android). Si rivede da Impostazioni → «Tour guidato». La descrizione del sito e della PWA è «L'app ufficiale del Coach Francesco Marziali» (`index.html` e manifest in `vite.config.ts`). La **prima schermata in assoluto**, prima dell'accesso, è la scelta della lingua (italiano o inglese): compare una volta sola e si cambia da Impostazioni → Aspetto.
- **Modalità demo**: senza login l'app funziona subito con dati di esempio (Profilo → Backup e dati per nasconderli).
- **Offline-first**: copia locale in IndexedDB; sincronizzazione ogni 2 minuti, dopo ogni modifica (debounce 2 s), alla riconnessione e col pulsante "Sincronizza ora".

## Come funzionano i file su Drive

L'app chiede **solo** lo scope `https://www.googleapis.com/auth/drive.file`: vede esclusivamente i file che crea o che l'utente apre con il Google Picker. Ogni atleta = **un file JSON** (`training-plan-….json`), con struttura `schemaVersion · meta · athlete · sessions · deleted`.

### Modalità A — Solo Atleta (autonomo)

1. Apri l'app, **Profilo → Collega Google**.
2. L'app crea `training-plan-personal.json` sul **tuo Drive personale** (appena il piano contiene qualcosa) e lo tiene sincronizzato.
3. Nessun coach, nessuna condivisione: i dati sono solo tuoi.

### Modalità B — Coach → Invito Atleta

1. Il coach passa a **Ruolo: Coach** e collega Google.
2. **Atleti → + Nuovo atleta**: l'app crea un file JSON **dedicato a quell'atleta sul Drive del coach** (dati e privacy di ogni atleta restano isolati) e aggiorna il *registro* `training-plan-registry.json` (l'elenco dei suoi atleti, ritrovato da qualsiasi dispositivo).
3. Dal foglio **Gestisci atleta** (o **Gestisci gruppo**) il coach scrive l'**email Google** dell'atleta (per i gruppi, di ogni componente) e tocca *Invia*: l'app condivide il file con quell'indirizzo (ruolo *writer*, con email di Drive) e lo registra sul Worker. **Non ci sono codici né link d'invito.** Con «Annulla condivisione» l'accesso si chiude subito.
4. L'**atleta** accede con Google usando quell'account e **trova da solo il piano**: l'app lo cerca tra gli inviti del Worker e lo collega (un solo piano, quello del coach). Se il Worker non c'è, l'atleta riceve comunque il file su Drive e, in ultima risorsa, lo apre con il Picker (serve una chiave API valida; su iPhone spesso non funziona).

   Il **ponte del Worker** (`worker/src/bridge.ts`) evita il Picker: il coach, aprendo l'app con l'accesso persistente, *registra* il file di ogni atleta; da quel momento chi è tra le condivisioni del file su Drive lo legge e lo scrive passando dal Worker, senza Picker e senza chiave API. Senza Worker resta solo il Picker.
5. Da quel momento l'atleta vede il piano del coach, spunta gli allenamenti e scrive feedback **sullo stesso file**. Per impostazione predefinita non può creare/modificare allenamenti: il coach lo abilita da *Gestisci atleta → "L'atleta può modificare gli allenamenti"*.
6. Un atleta può avere **sia** un piano personale **sia** uno o più piani collegati a coach (selettore rapido in cima a Oggi/Piano/Progressi). Un coach può allenare anche sé stesso scegliendo "Il mio piano".

**Conflitti:** a ogni sincronizzazione si legge prima Drive (versione del file) e si **unisce per record** (ultimo che scrive vince, cancellazioni con "lapidi"); la parte *piano* (coach) e la parte *log* (atleta) di una sessione hanno marche temporali separate, quindi se coach e atleta lavorano insieme sulla stessa sessione non si perdono a vicenda. Una copia locale non riconciliata non sovrascrive mai Drive.

## Configurare Google Cloud (passo per passo)

1. Vai su <https://console.cloud.google.com/> e crea un **progetto** (es. "FM Coach").
2. **API e servizi → Libreria** → abilita **Google Drive API** e **Google Picker API**.
3. **API e servizi → Schermata consenso OAuth** (Google Auth Platform): tipo *Esterno*; nome app, email di supporto; in *Accesso ai dati* aggiungi lo scope `.../auth/drive.file` (non sensibile: non richiede verifica). Aggiungi come **utenti di prova** i tuoi account (e quelli di coach/atleti) finché l'app è in modalità *Testing*. **Attenzione:** in modalità *Testing* Google fa scadere il token di rinnovo dopo **7 giorni**, quindi l'accesso persistente del Worker non dura. Per la persistenza vera passa l'app in **Produzione** (*Pubblico → Pubblica app*): con il solo scope `drive.file` non serve nessuna verifica. *Non caricare un logo*: obbligherebbe alla verifica dell'app.
4. **Credenziali → Crea credenziali → ID client OAuth** → tipo **Applicazione web**. In **Origini JavaScript autorizzate** aggiungi:
   - `https://francescomarziali-coach.it` (o `https://<tuo-utente>.github.io`): solo schema + dominio, **senza** percorso
   - `http://localhost:5173` per lo sviluppo.
   Copia il **Client ID** (è pubblico).
5. **Credenziali → Crea credenziali → Chiave API**: copiala e **limitala** (restrizione per sito web: `https://francescomarziali-coach.it/*` e `http://localhost:5173/*`; restrizione API: *Google Picker API*).
6. Il **numero del progetto** (Console → Impostazioni progetto) è l'`APP_ID` del Picker.

> Il Picker (API key + App ID) serve **solo** se non usi il ponte del Worker. Senza, la modalità Solo Atleta e il coach funzionano comunque.

### Se il Picker dice «API key invalid»
L'errore viene da Google, non dall'app: la chiave API della build non è accettata per il Picker. Controlla, nell'ordine:
1. **Variabile giusta**: `VITE_GOOGLE_API_KEY` in GitHub → Settings → Secrets and variables → Actions → **Variables** (non Secrets), senza spazi o a capo, e il deploy rifatto dopo averla salvata. Deve essere la *chiave API* (inizia per `AIza…`), non il Client ID.
2. **Stesso progetto**: la chiave API, il Client ID e l'App ID (numero del progetto) devono essere dello **stesso** progetto Google Cloud.
3. **API abilitata**: nel progetto devono essere abilitate **Google Picker API** e **Google Drive API** (API e servizi → Libreria).
4. **Restrizioni della chiave**: *Restrizioni applicazione* → *Siti web* con `https://francescomarziali-coach.it/*` (con `/*` finale); *Restrizioni API* → *Google Picker API* (provando, anche senza restrizioni per escludere questa causa). Dopo la modifica Google impiega qualche minuto.
5. **Cache dell'app**: dopo un nuovo deploy chiudi e riapri l'app (o aggiorna la pagina) per scaricare la versione nuova.
Con il ponte del Worker attivo non serve nulla di tutto questo.

## Worker (facoltativo): accesso persistente e notifiche

Senza Worker l'app funziona: il token Google dura 1 ora (rinnovo silenzioso o popup) e non ci sono push. Con il Worker (`worker/`, guida in [`worker/README.md`](worker/README.md)) resti collegato per mesi e ricevi le notifiche: l'**atleta** avvisa il **coach** quando completa un allenamento, il coach avvisa l'atleta quando cambia il piano. Gli avvisi partono **dopo** che i dati sono arrivati su Drive (anche se la modifica era stata fatta offline). Il Worker non vede né conserva i piani; la funzione si attiva solo se `/health` la dichiara. Il deploy del Worker è manuale (`npx wrangler deploy`).

## Variabili di configurazione

Nessun segreto nel repository: sono variabili **pubbliche** della build (hanno la precedenza su quelle inserite nel dispositivo, utili solo in sviluppo).

| Variabile | Uso |
|---|---|
| `VITE_GOOGLE_CLIENT_ID` | Client ID OAuth (tipo Web) |
| `VITE_GOOGLE_API_KEY` | Chiave API ristretta al Picker |
| `VITE_GOOGLE_APP_ID` | Numero del progetto Google Cloud |
| `VITE_COACH_EMAILS` | *(facoltativa)* email degli account Google che possono entrare come Coach, separate da virgola. Nell'app finiscono solo gli hash SHA-256, non gli indirizzi. Gli altri account restano atleti (la scelta Coach sparisce dalle impostazioni; sparisce anche a chi non ha fatto l'accesso con Google, e «Prova senza account» vale solo come atleta). Con la variabile impostata l'app è privata: l'atleta entra solo su invito del coach (nessuna demo, niente piano personale), vede solo il piano del coach e nome e disciplina li decide il coach; il coach sceglie se può modificarlo (`athleteCanEdit`). Senza variabile nessuna restrizione. Imposta lo stesso indirizzo in `COACH_EMAILS` sul Worker, così solo il coach può collegare piani al ponte |
| `VITE_PUSH_URL` | *(Worker)* indirizzo del Worker, senza `/` finale |
| `VITE_VAPID_PUBLIC_KEY` | *(Worker)* chiave pubblica VAPID per le push |

In GitHub: **Settings → Secrets and variables → Actions → Variables → New repository variable**. In locale copia `.env.example` in `.env.local`.

## Sviluppo

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: merge, import/export, inviti, date, traduzioni, Worker
npm run build      # tsc + build di produzione (con service worker)
```

I flussi coach → invito → atleta → feedback → offline (`e2e/drive-flow.cjs`) e accesso persistente + notifiche in coda (`e2e/worker-flow.cjs`) si provano con Google/Drive/Worker simulati: `npx vite preview --port 4173 &` poi `node e2e/<file>.cjs` (serve `playwright`).

## Pubblicare su GitHub Pages

1. Su GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Imposta le tre variabili (sopra).
3. Fai push su `main`: `.github/workflows/deploy.yml` esegue test e build (con `BASE_PATH=/`, letto da `vite.config.ts`) e pubblica. L'indirizzo è il dominio personalizzato **`https://francescomarziali-coach.it/`** (vedi sotto); senza dominio personalizzato sarebbe `https://<utente>.github.io/<nome-repo>/` e `BASE_PATH` andrebbe impostato a `/<nome-repo>/` nel workflow.
4. Su iPhone: Safari → Condividi → **Aggiungi alla schermata Home**.

### Dominio personalizzato (francescomarziali-coach.it, registrato su Register.it, DNS su Cloudflare)
1. **DNS su Cloudflare** (record «Solo DNS», nuvola grigia): quattro record `A` su `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`; quattro `AAAA` su `@` → `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`; un `CNAME` `www` → `<utente>.github.io`. Elimina record `A`/`AAAA` preesistenti e reindirizzamenti web di Register.it.
2. **GitHub → Settings → Pages → Custom domain**: `francescomarziali-coach.it`, poi **Enforce HTTPS** quando il certificato è pronto. Con il deploy da GitHub Actions non serve il file `CNAME`.
3. **Google Cloud**: aggiungi `https://francescomarziali-coach.it` alle *Origini JavaScript autorizzate* del client OAuth (e alle restrizioni della chiave API, se la usi). Con il Worker: `ALLOWED_ORIGINS` deve includere `https://francescomarziali-coach.it` (poi `npx wrangler deploy`).
4. Chi aveva aggiunto l'app alla schermata Home dal vecchio indirizzo deve rimuoverla e riaggiungerla.

### Vecchio dominio (fm-coach.it)
Il QR del libretto stampato punta a `https://fm-coach.it/?regalo`: il dominio va **tenuto registrato**. Il Worker `fm-coach-redirect` (`worker/src/redirect.ts`, da `worker/`: `npx wrangler deploy -c wrangler.redirect.toml`) manda ogni pagina allo stesso percorso su `francescomarziali-coach.it` e sostituisce il vecchio service worker, che altrimenti continuerebbe a mostrare la copia salvata. Finché ci sono dispositivi sul vecchio indirizzo, `ALLOWED_ORIGINS` contiene entrambe le origini e il Worker principale risponde anche da `api.fm-coach.it`.

Cambiando dominio il browser riparte da zero: accesso, aspetto, lingua, notifiche e icona sulla Home vanno rifatti. Atleti, gruppi, schede e piani (compreso quello personale) si ritrovano da Drive con lo stesso account Google.

## Import / export del piano

**Piano → icona ⇅**: esporta la settimana, tutto il piano (con o senza feedback) o scarica il **modello** (`public/esempio-piano.json`). Nel file ogni sessione ha `date` (`AAAA-MM-GG`) **oppure** `day` (1 = lunedì … 7 = domenica, con `week` facoltativo): all'importazione scegli il lunedì di partenza e le sessioni vengono **aggiunte** al piano. Discipline: `run_quality`, `run_long`, `hyrox`, `strength`, `ergo`, `other`, `recovery`; fasi: `warmup`, `main`, `cooldown`.

```json
{ "day": 1, "title": "Ripetute 6×800 m", "discipline": "run_quality",
  "blocks": [ { "phase": "main", "title": "Ripetute", "sets": "6", "distance": "800 m", "pace": "4:05 /km", "rest": "90'' trotando" } ] }
```

## Versioni e novità

La versione è `1.2.N` (dalla 1.2.0: N sale di uno a ogni PR; prima era `1.1.<numero della PR>` e ancora prima `1.0.<numero della PR>`) (fonte: `package.json`, mostrata in Impostazioni). A ogni aggiornamento l'app mostra una volta lo sheet **Novità** con le modifiche (voci in `src/lib/changelog.ts`); si riapre da Impostazioni → Novità. Una verifica automatica sulle PR controlla che versione (in `package.json` e `package-lock.json`) e voce di changelog in `src/lib/changelog.ts` siano aggiornate: a ogni PR si porta la versione al successivo `1.2.N` e si aggiunge la voce in cima.

### Release e aggiornamenti automatici
- **CI** (`.github/workflows/ci.yml`): su ogni PR esegue tipi, test, build, un audit delle dipendenze (solo avviso) e gli e2e nel browser.
- **Release** (`.github/workflows/release.yml`): a ogni merge su `main`, se la versione è nuova crea il tag `v<versione>` e la GitHub Release con le note del changelog (`scripts/release-notes.mjs`); se esiste già non fa nulla.
- **Dependabot** (`.github/dependabot.yml`): ogni lunedì apre una PR con gli aggiornamenti minori e patch delle dipendenze (e ogni mese quelli delle GitHub Actions); gli aggiornamenti maggiori arrivano a parte. Le sue PR non seguono la regola della versione `1.2.N`.

## Privacy

Nessun server proprio, nessun analytics. I dati vivono nel Drive dell'utente (o del coach, condiviso con l'atleta) e nel browser. Dettagli in [`public/privacy.html`](public/privacy.html). I backup/export JSON contengono dati personali: non metterli in un repository pubblico.

## Struttura

```
src/
  services/googleDriveService.ts   GIS + Drive v3 (crea, leggi, aggiorna, condividi) + Picker
  services/workerService.ts        sessione persistente col Worker (/auth/*, /health)
  services/pushService.ts          iscrizione push, prova, avvisi
worker/                            Worker Cloudflare (OAuth broker + Web Push) — vedi worker/README.md
public/push-sw.js                  gestione push nel service worker (mostra sempre la notifica)
  state/engine.ts                  piani, registro coach, sincronizzazione (pull→merge→push), inviti
  lib/db.ts                        schema, parseDb, merge per record, mutazioni, statistiche
  lib/planIO.ts                    import/export JSON e modello
  lib/planPdf.ts                   PDF del piano (jsPDF, caricata a richiesta)
  pages/                           Oggi · Piano · Atleti/Progressi · Profilo
  styles/tokens.css                Liquid Glass: colori, materiali, ombre, raggi e movimento (i temi in palettes.css cambiano solo i colori)
  components/                      UI (vetro, fogli, accordion…), editor allenamento, feedback
  i18n/                            italiano (chiavi) + inglese, con test-guardia
```
