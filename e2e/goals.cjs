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

  // il «+» crea subito un allenamento; il torneo ha il suo tasto (trofeo) sopra il «+»
  ok(await p.getByRole('button', { name: 'Nuovo allenamento', exact: true }).count() === 1 && await p.getByRole('button', { name: 'Nuovo torneo', exact: true }).count() === 1, 'il + crea un allenamento e il trofeo un torneo')
  await p.getByRole('button', { name: 'Nuovo torneo', exact: true }).click()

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
  await (async () => { const a = p.getByRole('button', { name: 'Azioni', exact: true }); if (await a.count()) await a.click() })(); await p.getByRole('button', { name: /^Tornei/ }).click()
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
