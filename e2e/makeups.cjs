// E2E (demo): recuperi tra gruppi. Si crea un secondo gruppo con un allievo, lo si aggiunge come recupero nella lezione di oggi del Gruppo A,
// e il riepilogo mensile lo conta. Uso: npm run build && npx vite preview --port 4173 & poi node e2e/makeups.cjs
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi')
  ok(await p.getByTestId('makeups').count() === 0, 'con un solo gruppo non compaiono i recuperi')

  // nuovo gruppo con un allievo
  await p.getByRole('navigation').getByRole('button', { name: 'Gruppi', exact: true }).click(); await p.waitForTimeout(400)
  await p.getByRole('button', { name: 'Aggiungi', exact: true }).first().click()
  const d = p.getByRole('dialog').last(); await d.waitFor()
  await d.getByPlaceholder('es. Agonistica U16 - Gruppo A').fill('Gruppo B')
  await d.getByPlaceholder('Cerca allievo o scrivi un nuovo nome...').fill('Luca Neri'); await d.getByPlaceholder('Cerca allievo o scrivi un nuovo nome...').press('Enter')
  await d.locator('button.btn-primary.w-full').click(); await p.waitForTimeout(800)
  await p.keyboard.press('Escape'); await p.waitForTimeout(300)

  // Gruppo A: una lezione oggi (la demo non ne ha tutti i giorni), poi in Oggi aggiungi Luca come recupero
  const d0 = new Date(); const today = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}-${String(d0.getDate()).padStart(2, '0')}`
  await p.getByRole('navigation').getByRole('button', { name: 'Piano', exact: true }).click(); await p.waitForTimeout(400)
  await p.getByRole('tab', { name: /Agonistica U16 - Gruppo A/ }).first().click(); await p.waitForTimeout(400)
  await p.locator('[data-tour="plan-add"]').click(); await p.getByRole('button', { name: /^Allenamento/ }).click(); await p.waitForTimeout(400)
  const w = p.getByRole('dialog', { name: 'Nuovo allenamento' })
  await w.getByPlaceholder('es. Forza funzionale & Core').fill('Lezione con recupero')
  await w.getByLabel('Data', { exact: true }).fill(today)
  await w.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(600)
  await p.getByRole('navigation').getByRole('button', { name: 'Oggi', exact: true }).click(); await p.waitForTimeout(400)
  const box = p.getByTestId('makeups').first(); await box.waitFor({ timeout: 5000 }).catch(() => {})
  ok(await box.count() === 1, 'con due gruppi compare il riquadro Recuperi')
  await box.getByLabel('Aggiungi un recupero').selectOption({ label: 'Luca Neri · Gruppo B' })
  await p.waitForTimeout(400)
  ok(await box.getByText('Luca Neri').count() === 1, 'Luca Neri risulta in recupero')

  // riepilogo mensile (Gruppi): presenze di Luca con il recupero
  await p.getByRole('navigation').getByRole('button', { name: 'Gruppi', exact: true }).click(); await p.waitForTimeout(400)
  await p.getByRole('button', { name: 'Riepilogo mensile' }).click()
  const r = p.getByRole('dialog', { name: 'Riepilogo mensile' }); await r.waitFor()
  const rowB = r.getByTestId('recap-row').filter({ hasText: 'Gruppo B' })
  await rowB.getByText('Presenze degli allievi').click()
  ok(await rowB.getByText(/di cui 1 recuperi/).count() === 1, 'il riepilogo del Gruppo B conta il recupero di Luca')
  ok(errs.length === 0, 'nessun errore di pagina ' + errs.join('|'))
  await b.close()
})()
