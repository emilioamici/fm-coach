# FM Coach — regole del progetto

App React/Vite/TypeScript (PWA) con Worker Cloudflare facoltativo. Vedi `README.md` per funzioni e configurazione.

## Versioni e «Novità» (da seguire a OGNI pull request)
- La versione dell'app è `1.0.<numero della PR>` (PR n. 1 → `1.0.1`, PR n. 7 → `1.0.7`). Fonte unica: `package.json`.
- Ordine di lavoro: apri la PR, leggi il suo numero, poi in un commit sulla stessa PR:
  1. imposta `"version": "1.0.<n>"` in `package.json` **e** nei due punti in cima a `package-lock.json`;
  2. aggiungi in **cima** a `src/lib/changelog.ts` una voce con `version`, `date`, `title` e 2-4 `items`, tutti in italiano e inglese e scritti per l'utente finale (non tecnici);
  3. `npm test` e `npm run build` devono passare.
- La CI («Controllo versione») e `src/lib/version.test.ts` fanno fallire la PR se versione, lock e changelog non coincidono.
- Nell'app, quando la versione cambia, al primo avvio compare lo sheet «Novità» (`src/components/WhatsNew.tsx`); non compare alla primissima apertura. Si riapre da Impostazioni → Novità.

## Flusso delle PR
- Prima di iniziare un lavoro controlla lo stato delle PR (`gh api repos/emilioamici/marziali-trainer/pulls?state=all`). Se l'ultima PR è già stata fusa (merged), allinea il branch a `main` (`git fetch origin main` + merge) e apri una **nuova** PR: non aggiungere commit a una PR già fusa.
- Prima di aprire la PR bump la versione al **numero successivo** (le PR e le issue condividono la numerazione), poi verifica che coincida col numero reale assegnato e correggi se serve.

## Testi e traduzioni
- Ogni testo dell'interfaccia passa da `t('…italiano…')` e ha la voce inglese in `src/i18n/en.ts` (test `i18n.test.ts`: nessuna voce mancante né inutilizzata). Le voci del changelog invece sono bilingui in `changelog.ts`, senza `t()`.

## Comandi
`npm run dev` · `npm test` · `npm run build` (typecheck + build). Il deploy su GitHub Pages parte da `main`.
