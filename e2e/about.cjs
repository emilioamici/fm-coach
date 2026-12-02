// E2E (demo): Impostazioni → «Info sull'app»: versione, Novità, autore e collegamenti (si aprono in una nuova scheda).
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/about.cjs [cartella-screenshot]
const { chromium } = require('playwright')
const fs = require('node:fs')
const BASE = 'http://localhost:4173/'
const SHOTS = process.argv[2]
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const version = JSON.parse(fs.readFileSync(__dirname + '/../package.json', 'utf8')).version
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(BASE); await p.waitForSelector('text=Oggi')
  await p.getByRole('button', { name: 'Impostazioni', exact: true }).first().click()
  const sheet = p.getByRole('dialog').last()
  const head = sheet.getByRole('button', { name: /Info sull’app/ })
  ok(await head.count() === 1, 'Impostazioni: c’è la sezione «Info sull’app»')
  ok((await head.innerText()).includes(`Versione ${version}`), `sezione chiusa: riepilogo «Versione ${version}»`)
  ok(await sheet.getByText(/FM Coach · versione/).count() === 0, 'la vecchia riga della versione in fondo non c’è più')
  await head.click()
  ok(await sheet.getByText(`Versione ${version}`).count() >= 1, 'aperta: mostra la versione dell’app (da package.json)')
  ok(await sheet.getByText('L’app ufficiale del Coach Francesco Marziali').count() === 1, 'aperta: la descrizione dell’app')
  ok(await sheet.getByText('Emilio Amici', { exact: true }).count() === 1, 'aperta: «Creata da Emilio Amici»')
  const gh = sheet.getByRole('link', { name: /GitHub/ })
  ok(await gh.getAttribute('href') === 'https://github.com/emilioamici/marziali-trainer', 'GitHub: punta alla repo del progetto')
  ok(await gh.getAttribute('target') === '_blank' && /noopener/.test(await gh.getAttribute('rel')), 'GitHub: si apre in una nuova scheda con noopener')
  for (const l of ['LinkedIn', 'Instagram']) {
    const a = sheet.getByRole('link', { name: new RegExp(l) })
    if (await a.count()) ok(/^https:\/\//.test(await a.getAttribute('href')) && await a.getAttribute('target') === '_blank', `${l}: https e nuova scheda`)
    else console.log('INFO', l, 'non ancora impostato: il pulsante non compare')
  }
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/about.png` })
  await sheet.getByRole('button', { name: /Novità/ }).click()
  await p.getByRole('dialog', { name: 'Novità' }).waitFor({ timeout: 5000 })
  ok(true, '«Novità» si apre da Info sull’app')
  ok(await p.getByRole('dialog', { name: 'Novità' }).getByText(`Versione ${version}`).count() >= 1, '«Novità» mostra la versione corrente in cima')
  ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | '))
  await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
