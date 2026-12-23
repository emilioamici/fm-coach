// E2E: «Modifica con l'IA» su una scheda di forza, scritta e a voce, con Worker e Google simulati e il microfono finto di Chromium.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/sheet-ai.cjs [cartella-screenshot]
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const W = 'https://w.example'
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
const mk = async (b, { aiEdit = true, sheet, voice } = {}) => {
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2, locale: 'it-IT', serviceWorkers: 'block' })
  await ctx.addInitScript((W) => {
    if (sessionStorage.getItem('init')) return
    sessionStorage.setItem('init', '1')
    for (const [k, v] of Object.entries({ 'trainer:lang_chosen': '1', 'trainer:gate': 'skip', 'trainer:tutorial_completed': 'true', 'trainer:walkthrough_done': '1', 'trainer:role': 'coach', 'trainer:seenVersion': '99.0.0', 'trainer:session': 's'.repeat(32), 'trainer:cfg:pushUrl': W })) localStorage.setItem(k, v)
  }, W)
  await ctx.route('https://www.googleapis.com/**', (r) => r.fulfill({ headers: cors, json: { files: [], user: { emailAddress: 'coach@x.it' } } }))
  await ctx.route(W + '/**', (r) => {
    const path = new URL(r.request().url()).pathname
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    if (path === '/health') return r.fulfill({ headers: cors, json: { ok: true, auth: true, push: false, bridge: false, ai: true, aiEdit } })
    if (path === '/auth/refresh') return r.fulfill({ headers: cors, json: { access_token: 'tok', expires_in: 3600, email: 'coach@x.it' } })
    if (path === '/ai/sheet') return sheet(r)
    if (path === '/ai/transcribe') return voice(r)
    return r.fulfill({ headers: cors, json: {} })
  })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi'); await p.waitForTimeout(1500)
  await p.getByRole('navigation').getByRole('button', { name: 'Schede', exact: true }).click(); await p.waitForSelector('h1:has-text("Schede")')
  await p.getByRole('button', { name: 'Nuova scheda' }).click()
  const ed = p.getByRole('dialog', { name: 'Nuova scheda' }); await ed.waitFor()
  return { ctx, p, errs, ed }
}
const shot = async (p, n) => { if (process.argv[2]) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.argv[2]}/${n}.png` }) } }
;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] })
  const asked = []; const audio = []; let fail = false
  const { ctx, p, errs, ed } = await mk(b, {
    sheet: (r) => {
      asked.push(r.request().postDataJSON())
      if (fail) return r.fulfill({ status: 429, headers: cors, json: { error: 'limite' } })
      return r.fulfill({ headers: cors, json: asked.length === 1
        ? { message: 'Porto lo squat a 4 × 8 e aggiungo il plank.', ops: [{ op: 'edit', ref: 1, set: { sets: '4', reps: '8', rest: '90"' } }, { op: 'add', after: 1, set: { title: 'Plank', sets: '3', duration: '45"' } }] }
        : { message: 'Tolgo l’affondo.', ops: [{ op: 'remove', ref: 3 }] } })
    },
    voice: (r) => { audio.push({ url: r.request().url(), body: r.request().postData(), type: r.request().headers()['content-type'] }); return r.fulfill({ headers: cors, json: { text: 'Togli l’affondo' } }) },
  })
  await ed.getByPlaceholder('es. Scheda gambe & core').fill('Scheda di Luca')
  const add = async (name) => {
    await ed.getByRole('button', { name: 'Esercizio personalizzato' }).nth(1).click()
    await ed.getByLabel('Nome esercizio').last().fill(name)
  }
  await add('Squat'); await add('Affondo')
  await shot(p, 'scheda-editor')
  await ed.getByRole('button', { name: 'Modifica con l’IA' }).click()
  const ai = p.getByRole('dialog', { name: 'Modifica con l’IA' }); await ai.waitFor(); await shot(p, 'scheda-ia-vuota')
  await ai.getByRole('textbox').fill('Squat 4 per 8 con 90 secondi, e aggiungi il plank'); await ai.getByRole('button', { name: 'Invia' }).click()
  await ai.getByRole('button', { name: 'Applica' }).waitFor(); await shot(p, 'scheda-ia-proposta')
  ok(await ai.getByTestId('ai-change').count() === 2, 'la proposta mostra le due modifiche')
  ok(!JSON.stringify(asked[0]).includes('Luca') && asked[0].blocks.length === 2, 'al Worker vanno gli esercizi, non il nome della scheda')
  ok(await ed.getByLabel('Nome esercizio').count() === 2, 'prima di applicare la scheda non cambia')

  // messaggio vocale: registra, diventa testo, si invia
  await ai.getByRole('button', { name: 'Registra un messaggio vocale' }).click()
  await ai.getByText('Registro…').waitFor(); await p.waitForTimeout(1600); await shot(p, 'scheda-ia-voce')
  await ai.getByRole('button', { name: 'Fine registrazione' }).click()
  await p.waitForFunction(() => [...document.querySelectorAll('textarea')].some((x) => x.value === 'Togli l’affondo'))
  const wav = Buffer.from(audio[0].body, 'base64')
  ok(wav.subarray(0, 4).toString() === 'RIFF' && wav.readUInt32LE(24) === 16000 && wav.length > 32000 && wav.length < 160000, `la voce parte in WAV 16 kHz (${wav.length} byte)`)
  ok(wav.subarray(44).some((x) => x !== 0), 'la registrazione contiene suono')
  ok(audio[0].url.endsWith('lang=it') && audio[0].type === 'text/plain', 'lingua e tipo giusti')
  ok(asked.length === 1, 'il testo dettato si controlla prima di inviarlo')
  await ai.getByRole('button', { name: 'Invia' }).click()
  await ai.getByText('Tolgo l’affondo.').waitFor(); await shot(p, 'scheda-ia-seconda')
  ok(asked[1].blocks.length === 3 && asked[1].previous.length === 1, 'la seconda richiesta parte dalla proposta precedente')
  ok(await ai.getByTestId('ai-change').count() === 3, 'il prima e dopo somma le due richieste')

  // annullare una registrazione non manda nulla
  await ai.getByRole('button', { name: 'Registra un messaggio vocale' }).click(); await ai.getByText('Registro…').waitFor()
  await ai.getByRole('button', { name: 'Annulla registrazione' }).click()
  ok(audio.length === 1, 'registrazione annullata: niente inviato')

  fail = true
  await ai.getByRole('textbox').fill('Altro'); await ai.getByRole('textbox').press('Enter'); await ai.getByText('riprova domani').waitFor()
  ok(await ai.getByRole('textbox').inputValue() === 'Altro' && await ai.getByTestId('ai-change').count() === 3, 'limite raggiunto: restano la richiesta e la proposta')
  await ai.getByRole('button', { name: 'Applica' }).click(); await ai.waitFor({ state: 'detached' })
  ok((await ed.getByLabel('Nome esercizio').evaluateAll((x) => x.map((i) => i.value))).join() === 'Squat,Plank', '«Applica» porta le modifiche nell’editor')
  await ed.getByRole('button', { name: 'Salva', exact: true }).click(); await p.waitForTimeout(500)
  await p.getByRole('button', { name: 'Scheda di Luca: Espandi' }).click()
  ok(await p.getByRole('article').filter({ hasText: 'Scheda di Luca' }).getByText('4 × 8').count() === 1, 'salvata con le modifiche')
  await shot(p, 'scheda-salvata')
  ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | '))
  await ctx.close()

  const O = await mk(b, { aiEdit: false }); ok(await O.ed.getByRole('button', { name: 'Modifica con l’IA' }).count() === 0, 'Worker non aggiornato: niente tasto'); await O.ctx.close()

  // microfono negato: messaggio chiaro
  const D = await mk(b)
  await D.p.evaluate(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')) })
  await D.ed.getByRole('button', { name: 'Modifica con l’IA' }).click()
  await D.p.getByRole('button', { name: 'Registra un messaggio vocale' }).click()
  ok(await D.p.getByText('Microfono non autorizzato').waitFor({ timeout: 5000 }).then(() => true, () => false), 'microfono negato: spiegazione')
  await b.close()
})().catch((e) => { console.error(e); process.exit(1) })
