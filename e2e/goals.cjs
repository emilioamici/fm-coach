// E2E (demo): tornei dal «+» del Piano, con date da–a, banner nei giorni, scarico la settimana prima, elenco Tornei e Oggi.
// Uso: npm run build && npx vite preview --port 4173 & poi node e2e/goals.cjs
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi')
  await p.getByRole('navigation').getByRole('button', { name: 'Piano', exact: true }).click(); await p.waitForTimeout(500)

  // il «+» chiede cosa aggiungere
  await p.locator('[data-tour="plan-add"]').click()
  const ch = p.getByRole('dialog', { name: 'Cosa vuoi aggiungere?' }); await ch.waitFor()
  ok(await ch.getByRole('button', { name: /^Allenamento/ }).count() === 1 && await ch.getByRole('button', { name: /^Obiettivo: torneo/ }).count() === 1, 'il + offre Allenamento e Obiettivo: torneo')
  await ch.getByRole('button', { name: /^Obiettivo: torneo/ }).click()

  // torneo tra 3 giorni, lungo 3 giorni
  const now = new Date(); const s = new Date(now); s.setDate(now.getDate() + 3); const e = new Date(now); e.setDate(now.getDate() + 5)
  const ed = p.getByRole('dialog', { name: 'Nuovo torneo' }); await ed.waitFor()
  await ed.getByPlaceholder('es. Torneo giovanile di Natale').fill('Open di Natale')
  await ed.getByLabel('Dal', { exact: true }).fill(iso(s)); await ed.getByLabel('Al', { exact: true }).fill(iso(e))
  await ed.getByPlaceholder('es. Under 14').fill('Under 14')
  await ed.getByLabel('Superficie').selectOption({ label: 'Terra battuta' })
  await ed.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(600)

  // banner nei giorni del torneo (nella settimana corrente o in quella dopo)
  let banners = await p.getByTestId('plan-goal').count()
  if (!banners) { await p.getByRole('button', { name: 'Successiva' }).click(); await p.waitForTimeout(400); banners = await p.getByTestId('plan-goal').count(); await p.getByRole('button', { name: 'Precedente' }).click(); await p.waitForTimeout(400) }
  ok(banners >= 1, 'il torneo compare nei suoi giorni del Piano')
  ok(await p.getByTestId('plan-taper').count() >= 1, 'nei giorni prima compare il suggerimento di scarico')

  // elenco Tornei
  await p.getByRole('button', { name: 'Tornei', exact: true }).click()
  const gl = p.getByRole('dialog', { name: 'Tornei' }); await gl.waitFor()
  ok(await gl.getByTestId('goal-row').filter({ hasText: 'Open di Natale' }).count() === 1, 'l’elenco Tornei lo mostra')
  ok(await gl.getByText(/Under 14 · Terra battuta/).count() === 1, 'con categoria e superficie')
  // risultato
  await gl.getByTestId('goal-row').first().click()
  const ed2 = p.getByRole('dialog', { name: 'Torneo' }); await ed2.waitFor()
  await ed2.getByLabel('Risultato').selectOption({ label: 'Semifinale' })
  await ed2.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(400)
  ok(await gl.getByText('Semifinale').count() === 1, 'il risultato compare nell’elenco')
  await p.keyboard.press('Escape'); await p.waitForTimeout(400)

  // Oggi: «Torneo tra 3 giorni»
  await p.getByRole('navigation').getByRole('button', { name: 'Oggi', exact: true }).click(); await p.waitForTimeout(500)
  ok(await p.getByTestId('today-goal').filter({ hasText: 'Torneo tra 3 giorni' }).count() === 1, 'Oggi mostra «Torneo tra 3 giorni»')

  // persistenza dopo ricarica
  await p.reload(); await p.waitForSelector('text=Oggi'); await p.waitForTimeout(800)
  ok(await p.getByTestId('today-goal').count() === 1, 'il torneo resta dopo la ricarica')
  ok(errs.length === 0, 'nessun errore di pagina ' + errs.join('|'))
  await b.close()
})()
