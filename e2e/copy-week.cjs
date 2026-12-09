// E2E (demo): «Copia settimana» del Piano: nella prossima e in un altro piano.
// Uso: npm run build && npx vite preview --port 4173 & poi node e2e/copy-week.cjs
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi')
  await p.getByRole('navigation').getByRole('button', { name: 'Piano', exact: true }).click(); await p.waitForTimeout(500)
  const count = async () => { const t = await p.locator('main p.text-sm.font-bold').first().innerText(); return Number(t.split('/')[1].trim().split(' ')[0]) }
  const here = await count()
  // la prossima settimana prima della copia
  await p.getByRole('button', { name: 'Successiva' }).click(); await p.waitForTimeout(300); const nextBefore = await count()
  await p.getByRole('button', { name: 'Precedente' }).click(); await p.waitForTimeout(300)
  await p.locator('[data-tour="plan-copy"]').click()
  const d = p.getByRole('dialog', { name: 'Copia settimana' }); await d.waitFor()
  await d.getByRole('button', { name: /Copia questa settimana nella prossima/ }).click(); await p.waitForTimeout(600)
  ok(await count() === nextBefore + here, `copiata nella prossima: ${nextBefore} + ${here}`)
  // da questa (la prossima) in un altro piano
  await p.locator('[data-tour="plan-copy"]').click(); await d.waitFor()
  const opts = await d.getByLabel('Atleta o gruppo').locator('option').allInnerTexts()
  ok(opts.length >= 2, 'si può scegliere un altro atleta o gruppo: ' + opts.slice(1).join(', '))
  await d.getByLabel('Atleta o gruppo').selectOption({ index: 1 })
  await d.getByRole('button', { name: 'Copia', exact: true }).click(); await p.waitForTimeout(600)
  ok(await p.getByText(/Copiat/).count() >= 1, 'conferma della copia')
  ok(errs.length === 0, 'nessun errore di pagina ' + errs.join('|'))
  await b.close()
})()
