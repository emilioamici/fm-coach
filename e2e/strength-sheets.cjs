// E2E (demo): schede di forza. Il coach crea una scheda, la condivide con un atleta (Scheda 1), la lega a un allenamento di forza;
// l'atleta (stessa app, ruolo Atleta su un piano collegato) non è simulabile in demo, quindi si controlla il lato coach e la persistenza.
// Uso: npm run build && npx vite preview --port 4173 & poi node e2e/strength-sheets.cjs
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi')
  await p.getByRole('navigation').getByRole('button', { name: 'Schede', exact: true }).click(); await p.waitForSelector('h1:has-text("Schede")')
  ok(await p.getByText('Nessuna scheda modello').count() === 1, 'pagina Schede: all’inizio nessuna scheda modello')

  // nuova scheda con un esercizio
  await p.getByRole('button', { name: 'Nuova scheda' }).click()
  const ed = p.getByRole('dialog', { name: 'Nuova scheda' }); await ed.waitFor()
  await ed.getByPlaceholder('es. Scheda gambe & core').fill('Gambe e core')
  await ed.getByRole('button', { name: 'Esercizio personalizzato' }).first().click()
  await ed.getByLabel('Nome esercizio').first().fill('Squat bulgaro')
  await ed.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(500)
  ok(await p.getByRole('article').filter({ hasText: 'Gambe e core' }).count() === 1, 'la scheda compare nella libreria')

  // condividila come Scheda 1 con il primo atleta/gruppo
  await p.getByRole('button', { name: /Condividi con un atleta o gruppo: Gambe e core/ }).click()
  const sh = p.getByRole('dialog', { name: 'Condividi con un atleta o gruppo' }); await sh.waitFor()
  await sh.getByRole('button', { name: 'Condividi', exact: true }).click(); await p.waitForTimeout(500)
  await p.getByRole('button', { name: /^.*\b1 scheda$/ }).first().click().catch(() => {})
  ok(await p.getByText(/Scheda 1 · Gambe e core/).count() >= 1, 'condivisa: sotto l’atleta compare «Scheda 1 · Gambe e core»')

  // collega la scheda a un nuovo allenamento di forza dal Piano
  await p.getByRole('navigation').getByRole('button', { name: 'Piano', exact: true }).click(); await p.waitForTimeout(500)
  await p.locator('[data-tour=\"plan-add\"]').click(); await p.getByRole('button', { name: /^Allenamento/ }).click(); await p.waitForTimeout(500)
  const w = p.getByRole('dialog', { name: 'Nuovo allenamento' })
  await w.getByPlaceholder('es. Forza funzionale & Core').fill('Forza con scheda')
  const sel = w.getByLabel('Scheda', { exact: true }); await sel.waitFor()
  await sel.selectOption({ label: 'Scheda 1 · Gambe e core' })
  await w.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(600)
  while (await p.locator('main button[aria-expanded="false"]').count()) await p.locator('main button[aria-expanded="false"]').first().click()
  await p.locator('main').getByText('Forza con scheda').first().click()
  const det = p.getByRole('dialog').last()
  ok(await det.getByTestId('sheet-ref').innerText().then((x) => /Scheda 1 · Gambe e core/.test(x) && /Squat bulgaro/.test(x)).catch(() => false), 'nel dettaglio dell’allenamento si vede la scheda con i suoi esercizi')
  ok(await det.getByRole('button', { name: 'Avvia timer' }).count() === 1, 'il timer parte anche con i soli esercizi della scheda')
  ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | '))
  await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
