# FM Coach — istruzioni per l'agent

App web mobile-first (PWA) per piani di allenamento, ruoli Atleta/Coach, sync su Google Drive. Repo: `emilioamici/fm-coach`, dominio `fm-coach.it`. Documentazione completa: `README.md` (leggilo prima di toccare Drive, Worker, inviti o import).

## Stack
React 18 · Vite · TypeScript strict · Tailwind 3.4 · Framer Motion · lucide-react · vite-plugin-pwa · Vitest · Worker Cloudflare facoltativo in `worker/`. Nessun backend per i dati.

## Lingua
- Rispondi e scrivi commit, PR e testi dell'interfaccia in **italiano**, in modo conciso.
- Ogni testo visibile all'utente va in italiano (chiavi) **e** inglese (`src/i18n/en.ts`). Esiste un test-guardia: se manca una traduzione, `npm test` fallisce. Il changelog invece è bilingue inline (`{it, en}`), senza `t()`.

## Comandi
- `npm ci` · `npm run dev` (http://localhost:5173)
- `npm run typecheck` · `npm test` · `npm run build` — devono passare tutti prima di ogni PR.
- e2e (Playwright, simulano Google/Drive/Worker): `npm run build && npx vite preview --port 4173 &` poi `node e2e/<nome>.cjs`. Lancia quelli relativi all'area toccata; la CI li esegue tutti.

## Flusso di lavoro (regole del progetto)
1. **Una PR per ogni modifica.** Mai push diretto su `main`: lavora su un branch e apri una PR verso `main`.
2. **Il merge lo fa Emilio.** L'agent non fa merge, non approva, non forza.
3. **Versione e «Novità» a ogni PR:**
   - versione = `1.0.<numero della PR>` in `package.json` **e** `package-lock.json` (campo `version`, anche quello dentro `packages[""]`);
   - nuova voce in cima a `src/lib/changelog.ts` (`version`, `date`, `title`, `items` bilingui), la più nuova per prima;
   - il numero della PR va previsto prima di aprirla (ultimo numero di PR/issue + 1). Se nel frattempo ne viene unita una con numero più alto, la CI «Controllo versione» e il test sull'ordine del changelog falliscono: **chiudi e riapri la PR con il numero nuovo** (non barare con la versione).
   - Eccezione: le PR di Dependabot non seguono la regola.
4. **Segnala in chiaro le scelte fatte da solo** (nel corpo della PR, sezione «Scelte autonome»), così Emilio può cambiarle.
5. Descrizione PR: cosa cambia e perché, come l'hai verificato, scelte autonome.

## Cosa PUÒ fare l'agent
- Modificare codice, test, e2e, testi, stili e documentazione nel repo.
- Aggiungere/aggiornare test (Vitest in `src/**/*.test.ts`, e2e in `e2e/`; un nuovo e2e va aggiunto anche all'elenco in `.github/workflows/ci.yml`).
- Rigenerare file derivati con gli script del repo (`node scripts/gen-palettes.mjs`, `python3 scripts/gen-icons.py`, `node scripts/sync-i18n.mjs`).
- Correggere test o CI rossi sulla propria PR.
- Aggiornare dipendenze solo se richiesto, con motivo scritto nella PR.

## Cosa NON deve fare
- Fare merge, chiudere PR altrui, forzare push, riscrivere la storia di branch non suoi, toccare `main`.
- Saltare, disabilitare o commentare test per ottenere il verde; spingere commit vuoti per riavviare la CI.
- Inserire **segreti, token, chiavi, email personali** nel repo o nei log. Il repo non contiene segreti: Client ID, API key del Picker, App ID, VAPID pubblica sono variabili pubbliche della build (`VITE_*`, in GitHub → Settings → Variables). Chiavi private (`GEMINI_API_KEY`, secret OAuth, VAPID privata) esistono solo come secret del Worker.
- Fare deploy del Worker (`wrangler deploy` è manuale e lo fa Emilio) o cambiare DNS, Google Cloud, impostazioni di GitHub Pages/Actions, domini, `ALLOWED_ORIGINS`.
- Cambiare lo scope OAuth (resta solo `drive.file`), il formato dei file Drive (`schemaVersion`) senza migrazione e test, o la logica di merge per record con «lapidi» (`src/lib/db.ts`): un errore qui può far perdere dati degli atleti.
- Aggiungere cookie, analytics o tracker (l'app oggi non usa cookie, quindi nessun banner; privacy in `public/privacy.html`).
- Mettere dati reali di atleti (export/backup JSON) nel repo.
- Aggiungere dipendenze pesanti senza chiedere (jsPDF si carica già solo all'uso: tieni basso il bundle iniziale).

## Da chiedere prima (non decidere da solo)
Modifiche a: sync/Drive/inviti/ponte del Worker, regole di accesso Coach/Atleta (`VITE_COACH_EMAILS`), import con AI, privacy, nuove dipendenze, cambi di schema dati, refactor ampi.

## Convenzioni di codice
- TypeScript strict, niente `any` salvo necessità motivata. Segui lo stile dei file vicini.
- Mobile-first, tema chiaro/scuro; Liquid Glass solo su navigazione, fogli e avvisi.
- **Palette**: si modificano in `scripts/gen-palettes.mjs` e si rigenerano (non editare a mano `src/palettes.css`). Il tema Junior è la palette `jtp` (`src/lib/palettes.data.ts`, logo `public/brand/jtp-logo.png`).
- **Mascotte**: `public/brand/mascot-<chi>-<posa>.webp` (+ `-bust.webp`), componente `<Mascot pose=…>`, logica in `src/lib/mascots.ts`. Le immagini si generano con Gemini (prompt e riferimenti in `mascotte-gemini/`, sfondo bianco poi scontornato). Non modificarle con altri strumenti senza chiedere.
- App gemella `emilioamici/trainer-team`: stessa struttura; molte funzioni si portano quasi 1:1, ma una PR tocca un repo solo.
- Test dipendenti dal tempo: evita di dipendere dal millisecondo (`nowISO`/`updatedAt`): un test rosso su `main` blocca il deploy su GitHub Pages.

## Prima di aprire la PR (checklist)
- [ ] `npm run typecheck && npm test && npm run build` verdi
- [ ] e2e dell'area toccata verdi
- [ ] versione `1.0.<PR>` in `package.json` e `package-lock.json` + voce in `src/lib/changelog.ts`
- [ ] traduzioni IT/EN complete
- [ ] README aggiornato se cambia una funzione o una variabile
- [ ] «Scelte autonome» elencate nella PR
