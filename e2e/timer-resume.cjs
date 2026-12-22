// E2E: se l'app si ricarica durante il timer, in «Oggi» compare «Riprendi allenamento» e il timer riparte in pausa dal punto di prima.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/timer-resume.cjs
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('trainer:lang_chosen', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:tutorial_completed', 'true'); localStorage.setItem('trainer:role', 'coach') })
  // la demo ha un allenamento ogni giorno tranne il giovedì: si fissa un mercoledì
  await ctx.clock.setFixedTime(new Date(2026, 11, 2, 10, 0, 0))
  const errs = []
  let p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi')
  ok(await p.getByTestId('resume-timer').count() === 0, 'senza allenamento interrotto non c’è l’avviso')
  await p.getByRole('button', { name: 'Avvia timer' }).first().click()
  await p.getByRole('button', { name: 'Inizia' }).click()
  const label = await p.getByTestId('timer-label').innerText()
  // si passa al passaggio successivo (se manuale, «Fatto»; se a tempo, «Salta»)
  await p.getByRole('button', { name: 'Salta' }).click()
  const label2 = await p.getByTestId('timer-label').innerText()
  await p.waitForTimeout(300)
  // ricarica: stato perso in React, ma salvato nel dispositivo
  await p.reload(); await p.waitForSelector('text=Oggi')
  ok(await p.getByTestId('resume-timer').count() === 1, 'dopo il ricaricamento compare «Riprendi allenamento»')
  await p.getByRole('button', { name: 'Riprendi allenamento' }).click()
  await p.getByTestId('timer-label').waitFor()
  ok(await p.getByTestId('timer-label').count() === 1 && (await p.getByTestId('timer-label').innerText()) === label2, `riparte dal passaggio ${label2} (non da ${label})`)
  ok(await p.getByRole('button', { name: 'Indietro' }).isEnabled(), 'non riparte dal primo passaggio')
  ok(await p.getByRole('button', { name: 'Riprendi', exact: true }).count() === 1, 'riparte in pausa')
  // chiudere con X lascia l'avviso; scartare lo toglie
  await p.getByRole('button', { name: 'Chiudi timer' }).click(); await p.waitForTimeout(400)
  ok(await p.getByTestId('resume-timer').count() === 1, 'chiusura con X: l’avviso resta')
  await p.getByRole('button', { name: 'Scarta allenamento interrotto' }).click()
  ok(await p.getByTestId('resume-timer').count() === 0, 'scarta: l’avviso sparisce')
  await p.reload(); await p.waitForSelector('text=Oggi')
  ok(await p.getByTestId('resume-timer').count() === 0, 'dopo scarta e ricaricamento non torna')
  ok(errs.length === 0, 'nessun errore JS ' + errs.join('|'))
  await b.close()
})()
