// E2E: assistente IA del coach (✨), con Worker e Google simulati: nessun account e nessuna quota consumata.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/assistant.cjs [cartella-screenshot]
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const W = 'https://w.example'
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
const mk = async (b, { role = 'coach', ai = true, width = 390, chat }) => {
  const ctx = await b.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, locale: 'it-IT', serviceWorkers: 'block' })
  await ctx.addInitScript(([role, W]) => {
    for (const [k, v] of Object.entries({ 'trainer:lang_chosen': '1', 'trainer:gate': 'skip', 'trainer:tutorial_completed': 'true', 'trainer:walkthrough_done': '1', 'trainer:role': role, 'trainer:session': 's'.repeat(32), 'trainer:cfg:pushUrl': W })) localStorage.setItem(k, v)
  }, [role, W])
  await ctx.route('https://www.googleapis.com/**', (r) => r.fulfill({ headers: cors, json: { files: [], user: { emailAddress: 'coach@x.it' } } }))
  await ctx.route(W + '/**', (r) => {
    const path = new URL(r.request().url()).pathname
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    if (path === '/health') return r.fulfill({ headers: cors, json: { ok: true, auth: true, push: false, bridge: false, ai } })
    if (path === '/auth/refresh') return r.fulfill({ headers: cors, json: { access_token: 'tok', expires_in: 3600, email: 'coach@x.it' } })
    if (path === '/ai/chat') return chat(r)
    return r.fulfill({ headers: cors, json: {} })
  })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi'); await p.waitForTimeout(1500)
  return { ctx, p, errs }
}
const btn = (p) => p.getByRole('button', { name: 'Assistente', exact: true })
const shot = (p, n) => (process.argv[2] ? p.screenshot({ path: `${process.argv[2]}/${n}.png` }) : null)
;(async () => {
  const b = await chromium.launch()
  let full = false; const asked = []
  const C = await mk(b, { width: 360, chat: (r) => {
    asked.push(r.request().postDataJSON())
    return full ? r.fulfill({ status: 429, headers: cors, json: { error: 'limite' } }) : r.fulfill({ headers: cors, json: { reply: '1. Apri Atleti.\n2. Tocca l’ingranaggio sulla scheda.\n3. Scrivi l’email Google e tocca Invia.' } })
  } })
  const p = C.p
  ok(await btn(p).count() === 1, 'coach: c’è il tasto dell’assistente')
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'a 360 px la testata non esce dallo schermo')
  await shot(p, 'assistente-testata')
  await btn(p).click()
  const d = p.getByRole('dialog', { name: 'Assistente' })
  await d.getByRole('button', { name: 'Come invito un atleta?' }).waitFor(); await p.waitForTimeout(500); await shot(p, 'assistente-vuoto')
  ok(await d.locator('input[type=file]').count() === 0, 'nessun allegato')
  await d.getByRole('button', { name: 'Come invito un atleta?' }).click()
  await d.getByText('Apri Atleti').waitFor(); await p.waitForTimeout(400); await shot(p, 'assistente-risposta')
  ok(asked[0].messages.length === 1 && asked[0].lang === 'it' && Object.keys(asked[0]).length === 2, 'al Worker vanno solo la domanda e la lingua')
  full = true
  await d.getByRole('textbox').fill('E per un gruppo?'); await d.getByRole('textbox').press('Enter')
  await d.getByText('riprova domani').waitFor(); await shot(p, 'assistente-limite')
  ok(await d.getByRole('textbox').inputValue() === 'E per un gruppo?', 'limite raggiunto: messaggio chiaro e domanda conservata')
  ok(asked[1].messages.length === 3, 'la seconda domanda porta con sé lo scambio precedente')
  ok(C.errs.length === 0, 'nessun errore in console ' + C.errs.join(' | '))
  await C.ctx.close()
  const A = await mk(b, { role: 'athlete' }); ok(await btn(A.p).count() === 0, 'atleta: niente tasto'); await A.ctx.close()
  const O = await mk(b, { ai: false }); ok(await btn(O.p).count() === 0, 'Worker senza IA: niente tasto'); await O.ctx.close()
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
