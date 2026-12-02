// E2E (demo, nessun account): Importa/Esporta → «Tutto il piano in PDF (da stampare)» scarica un PDF vero, su computer e su iPhone (secondo tocco).
// Serve poppler (pdftotext/pdfinfo) per leggere il PDF. Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/export-pdf.cjs
const { chromium, devices } = require('playwright')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const BASE = 'http://localhost:4173/'
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const inspect = (path) => ({
  head: fs.readFileSync(path).subarray(0, 5).toString('latin1'),
  pages: Number((execFileSync('pdfinfo', [path]).toString().match(/Pages:\s+(\d+)/) || [])[1]),
  text: execFileSync('pdftotext', ['-layout', path, '-']).toString(),
})
async function open(b, dev, label) {
  const ctx = await b.newContext({ ...dev, locale: 'it-IT', acceptDownloads: true })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(BASE); await p.waitForSelector('text=Oggi')
  await p.getByRole('button', { name: 'Gruppi' }).first().click(); await p.waitForSelector('[data-tour="team-card"]')
  await p.getByRole('button', { name: 'Importa / Esporta' }).click()
  const sheet = p.getByRole('dialog').last()
  return { ctx, p, sheet, errs, label }
}
;(async () => {
  const b = await chromium.launch()
  // computer: un tocco, il file si scarica
  let { ctx, p, sheet, errs } = await open(b, { viewport: { width: 1280, height: 900 } }, 'computer')
  const btn = sheet.getByRole('button', { name: 'Tutto il piano in PDF (da stampare)' })
  ok(await btn.isEnabled(), 'computer: il pulsante PDF c’è ed è attivo')
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), btn.click()])
  const path = await dl.path(); const r = inspect(path)
  ok(/-piano\.pdf$/.test(dl.suggestedFilename()), `computer: file «${dl.suggestedFilename()}»`)
  ok(r.head === '%PDF-', 'computer: è un PDF')
  ok(r.pages >= 2, `computer: ${r.pages} pagine`)
  ok(/Forza funzionale/.test(r.text) && /Pagina 1 di/.test(r.text) && /Settimana 1/.test(r.text), 'computer: contiene allenamenti, settimane e numeri di pagina')
  ok(/Agonistica U16/.test(r.text) && /fm-coach\.it/.test(r.text), 'computer: intestazione con il nome del piano e fm-coach.it')
  ok(errs.length === 0, 'computer: nessun errore in console ' + errs.join(' | ')); await ctx.close()

  // inglese: i testi del PDF seguono la lingua dell'app
  ;({ ctx, p, sheet, errs } = await open(b, { viewport: { width: 1280, height: 900 } }, 'en'))
  await p.evaluate(() => localStorage.setItem('trainer:lang', 'en')); await p.reload(); await p.waitForSelector('text=Today')
  await p.getByRole('button', { name: 'Groups' }).first().click(); await p.waitForSelector('[data-tour="team-card"]')
  await p.getByRole('button', { name: /Import/ }).first().click()
  const [dl2] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.getByRole('dialog').last().getByRole('button', { name: /PDF/ }).first().click()])
  const r2 = inspect(await dl2.path())
  ok(/Training plan/i.test(r2.text) && /Week 1/.test(r2.text) && /Page 1 of/.test(r2.text), 'inglese: il PDF è in inglese (Training plan, Week 1, Page 1 of …)')
  await ctx.close()

  // iPhone: prima si prepara, poi un secondo tocco salva/condivide
  ;({ ctx, p, sheet, errs } = await open(b, devices['iPhone 13'], 'iphone'))
  await sheet.getByRole('button', { name: 'Tutto il piano in PDF (da stampare)' }).click()
  const ready = sheet.getByRole('button', { name: /Il PDF è pronto/ })
  await ready.waitFor({ timeout: 20000 })
  ok(true, 'iPhone: dopo la preparazione compare «Il PDF è pronto · Salva o condividi il PDF»')
  const [dl3] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), ready.click()])
  ok(inspect(await dl3.path()).head === '%PDF-', 'iPhone: il secondo tocco consegna il PDF')
  ok(errs.length === 0, 'iPhone: nessun errore in console ' + errs.join(' | '))
  await ctx.close(); await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
