// E2E: guida «salva l'app sulla Home» tra dedica e accesso (iPhone / Android rilevati, computer escluso, una volta sola).
// Uso: npm run build && npx vite preview --port 4173 & poi node e2e/install-guide.cjs [cartella-screenshot]
const { chromium, devices } = require('playwright')
const BASE = 'http://localhost:4173/'
const SHOTS = process.argv[2]
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const guide = (p) => p.getByRole('dialog', { name: 'Aggiungi alla schermata Home' })
const open = async (b, dev) => { const ctx = await b.newContext({ ...dev, locale: 'it-IT' }); await ctx.addInitScript(() => { localStorage.setItem('trainer:lang_chosen', '1') }); const p = await ctx.newPage(); await p.goto(BASE); return { ctx, p } }
;(async () => {
  const b = await chromium.launch()
  let { ctx, p } = await open(b, devices['iPhone 13']); await guide(p).waitFor({ timeout: 8000 })
  ok(await p.getByRole('tab', { name: 'iPhone e iPad', selected: true }).count() === 1, 'iPhone: preselezionato iPhone e iPad')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-0-ios.png' })
  await p.getByRole('button', { name: 'Mostrami come' }).click()
  ok(await guide(p).getByText('Apri in Safari').count() === 1, 'iPhone: primo passo Safari')
  await p.getByRole('button', { name: 'Avanti' }).click(); await p.getByRole('button', { name: 'Avanti' }).click()
  ok(await guide(p).getByText('Aggiungi alla schermata Home', { exact: false }).count() >= 1, 'iPhone: terzo passo')
  await p.getByRole('button', { name: 'Avanti' }).click()
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-4-ios.png' })
  await p.getByRole('button', { name: 'Fatto, continua' }).click()
  ok(await guide(p).count() === 0, 'dopo «Fatto» la guida si chiude')
  await p.reload(); await p.waitForTimeout(800)
  ok(await guide(p).count() === 0, 'una volta sola: dopo il ricarico non torna')
  await ctx.close()

  ;({ ctx, p } = await open(b, devices['Pixel 7'])); await guide(p).waitFor({ timeout: 8000 })
  ok(await p.getByRole('tab', { name: 'Android', selected: true }).count() === 1, 'Android: preselezionato Android')
  await p.getByRole('button', { name: 'Mostrami come' }).click()
  ok(await guide(p).getByText('Apri in Chrome').count() === 1, 'Android: primo passo Chrome')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-1-android.png' })
  await p.getByRole('button', { name: 'Salta, lo faccio dopo' }).click()
  ok(await guide(p).count() === 0, '«Salta» chiude la guida')
  await ctx.close()

  ;({ ctx, p } = await open(b, {})); await p.waitForTimeout(1200)
  ok(await guide(p).count() === 0, 'computer: nessuna guida')
  await b.close()
})()
