// E2E: da «/?regalo» la lingua si imposta su italiano senza scelta lingua e compare subito la dedica (ogni volta che si apre il QR, prima dell'accesso).
// Uso: npm run build && npx vite preview --port 4173 & poi node e2e/gift.cjs [cartella-screenshot]
const { chromium, devices } = require('playwright')
const BASE = 'http://localhost:4173/'
const SHOTS = process.argv[2]
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const lang = (p) => p.getByRole('dialog', { name: 'Lingua / Language' })
const guide = (p) => p.getByRole('dialog', { name: 'Aggiungi alla schermata Home' })
const skipGuide = async (p) => { await guide(p).waitFor({ timeout: 5000 }); await guide(p).getByRole('button', { name: 'Salta, lo faccio dopo' }).click(); await guide(p).waitFor({ state: 'detached' }) }
const gift = (p) => p.getByRole('dialog', { name: /Buon Natale, Marzio/ })
const gate = (p) => p.getByRole('dialog', { name: 'Accesso' })
;(async () => {
  const b = await chromium.launch()
  // 1) dal QR: niente scelta lingua, lingua impostata su italiano → dedica → accesso
  let ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'en-GB' }); let p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto(BASE + '?regalo'); await gift(p).waitFor({ timeout: 8000 })
  ok(await lang(p).count() === 0, 'dal QR: la scelta della lingua non compare')
  ok(!/regalo/.test(p.url()), 'il parametro «?regalo» è tolto dall’indirizzo')
  ok(await p.evaluate(() => localStorage.getItem('trainer:lang') === 'it' && localStorage.getItem('trainer:lang_chosen') === '1'), 'dal QR: la lingua è impostata su italiano (anche con dispositivo in inglese)')
  ok(await gate(p).count() === 0, 'sotto la dedica non c’è ancora l’accesso')
  const txt = await gift(p).innerText()
  ok(await gift(p).getByText('Il tuo Secret Santa', { exact: true }).count() === 1 && /tua app personale/.test(txt) && /solo una bozza/.test(txt), 'ha il messaggio e la firma')
  ok(await gift(p).locator('[data-gift-snow="1"]').count() === 1, 'ha l’effetto neve')
  const imgs = await gift(p).locator('img').evaluateAll((els) => els.map((e) => e.getAttribute('src') || ''))
  ok(imgs.some((s) => s.includes('mascot-coach-natale-bust.webp')) && imgs.some((s) => s.includes('mascot-atleta-natale-bust.webp')) && imgs.some((s) => s.includes('mascot-atleta-f-natale-bust.webp')), 'mostra le tre mascotte natalizie a mezzobusto')
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/gift.png` })
  await gift(p).getByRole('button', { name: 'Scopri l’app' }).click(); await gift(p).waitFor({ state: 'detached' })
  await skipGuide(p); ok(true, 'dopo la dedica (iPhone) compare la guida «salva l’app», prima dell’accesso')
  await gate(p).waitFor({ timeout: 5000 }); ok(true, 'continuando si arriva alla schermata di accesso')
  ok(await gate(p).getByRole('button', { name: /Sono il Coach/ }).locator('svg.lucide-check').count() === 1, 'dalla pagina regalo: «Sono il Coach» è preimpostato nel login')
  await p.reload(); await p.waitForTimeout(1200)
  ok(await gift(p).count() === 0 && await gate(p).count() === 1, 'dopo il ricaricamento la dedica non ricompare')
  await p.goto(BASE + '?regalo'); await gift(p).waitFor({ timeout: 8000 })
  ok(await lang(p).count() === 0, 'riaprendo il QR dopo averla vista ricompare di nuovo, senza scelta lingua')
  await gift(p).getByRole('button', { name: 'Scopri l’app' }).click(); await gift(p).waitFor({ state: 'detached' })
  await p.reload(); await p.waitForTimeout(1200)
  ok(await gift(p).count() === 0, 'ricaricando senza «?regalo» la dedica non ricompare')
  ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | ')); await ctx.close()

  // 2) ricaricando prima di chiudere la dedica resta in italiano senza scelta lingua
  ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'en-GB' }); p = await ctx.newPage()
  await p.goto(BASE + '?regalo'); await gift(p).waitFor({ timeout: 8000 }); await p.reload(); await gift(p).waitFor({ timeout: 8000 })
  ok(await lang(p).count() === 0, 'ricaricando prima di chiudere la dedica resta in italiano senza scelta lingua')
  await ctx.close()

  // 3) indirizzo normale: scelta lingua presente, mai la dedica
  ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'it-IT' }); p = await ctx.newPage()
  await p.goto(BASE); await lang(p).waitFor(); await lang(p).getByRole('button', { name: /Italiano/ }).click(); await p.waitForTimeout(1200); await skipGuide(p)
  ok(await gift(p).count() === 0 && await gate(p).count() === 1, 'indirizzo normale: nessuna dedica, si va all’accesso')
  await ctx.close()

  // 4) in demo (accesso già saltato): la dedica viene comunque prima del tour
  ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'it-IT' }); await ctx.addInitScript(() => { localStorage.setItem('trainer:gate', 'skip') })
  p = await ctx.newPage(); await p.goto(BASE + '?regalo'); await gift(p).waitFor({ timeout: 8000 })
  await p.waitForTimeout(1500); ok(await p.getByRole('dialog', { name: 'Tour guidato' }).count() === 0, 'il tour non parte sotto la dedica')
  await gift(p).getByRole('button', { name: 'Scopri l’app' }).click(); await skipGuide(p); await p.getByRole('dialog', { name: 'Tour guidato' }).waitFor({ timeout: 8000 }); ok(true, 'dopo la dedica parte il tour')
  await ctx.close(); await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
