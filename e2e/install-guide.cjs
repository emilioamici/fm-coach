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
  ok(await guide(p).getByText('Apri il menu della pagina').count() === 1, 'iPhone (Safari): primo passo = menu della pagina, non «Condividi»')
  ok(await guide(p).getByRole('img', { name: /Safari: il menu è a sinistra/ }).count() === 1, 'iPhone (Safari): illustrazione con freccia sul menu')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-safari-ios.png' })
  await p.getByRole('button', { name: 'Avanti' }).click(); await p.getByRole('button', { name: 'Avanti' }).click()
  ok(await guide(p).getByText('Aggiungi alla schermata Home', { exact: false }).count() >= 1, 'iPhone: terzo passo')
  await p.getByRole('button', { name: 'Avanti' }).click(); await p.getByRole('button', { name: 'Avanti' }).click()
  ok(await guide(p).getByText('Chiudi questa guida e vai nella tua Schermata Home').count() === 1, 'ultimo passo: «Chiudi questa guida e vai nella tua Schermata Home»')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-4-ios.png' })
  await p.getByRole('button', { name: 'Chiudi la guida' }).click()
  ok(await guide(p).count() === 0, 'dopo «Fatto» la guida si chiude')
  await p.reload(); await p.waitForTimeout(800)
  ok(await guide(p).count() === 0, 'una volta sola: dopo il ricarico non torna')
  await ctx.close()

  ;({ ctx, p } = await open(b, devices['Pixel 7'])); await guide(p).waitFor({ timeout: 8000 })
  ok(await p.getByRole('tab', { name: 'Android', selected: true }).count() === 1, 'Android: preselezionato Android')
  await p.getByRole('button', { name: 'Mostrami come' }).click()
  ok(await guide(p).getByText('Tocca il menu ⋮').count() === 1, 'Android (Chrome): primo passo = menu ⋮')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-1-android.png' })
  await p.getByRole('button', { name: 'Salta, lo faccio dopo' }).click()
  ok(await guide(p).count() === 0, '«Salta» chiude la guida')
  await ctx.close()

  // iPhone con Chrome: Condividi in alto a sinistra, con freccia
  ;({ ctx, p } = await open(b, { ...devices['iPhone 13'], userAgent: devices['iPhone 13'].userAgent.replace(/Version\/[\d.]+/, 'CriOS/130.0.6723.90') })); await guide(p).waitFor({ timeout: 8000 })
  await p.getByRole('button', { name: 'Mostrami come' }).click()
  ok(await guide(p).getByText('Tocca Condividi').count() === 1 && await guide(p).getByRole('img', { name: /Chrome: Condividi è in alto a sinistra/ }).count() === 1, 'iPhone (Chrome): Condividi in alto a sinistra, con illustrazione e freccia')
  if (SHOTS) await p.screenshot({ path: SHOTS + '/guida-chrome-ios.png' })
  await ctx.close()

  ;({ ctx, p } = await open(b, {})); await p.waitForTimeout(1200)
  ok(await guide(p).count() === 0, 'computer: nessuna guida')
  await b.close()
})()
