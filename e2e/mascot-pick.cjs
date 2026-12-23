// E2E (demo, nessun account): il coach sceglie la mascotte di un gruppo (Maschi, Femmine, Misto: compare nella scheda del gruppo).
// Chi apre il piano del gruppo (nella demo «Agonistica U16») continua a vedere la mascotte atleta predefinita: le coppie non hanno pose.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/mascot-pick.cjs [cartella-screenshot]
const { chromium } = require('playwright')
const BASE = 'http://localhost:4173/'
const SHOTS = process.argv[2]
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
;(async () => {
  const b = await chromium.launch()
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'it-IT' })
  await ctx.addInitScript(() => { localStorage.setItem('trainer:lang_chosen', '1'); if (sessionStorage.getItem('init')) return; sessionStorage.setItem('init', '1'); localStorage.setItem('trainer:gate', 'skip'); localStorage.setItem('trainer:walkthrough_done', '1'); localStorage.setItem('trainer:role', 'coach'); localStorage.setItem('trainer:seenVersion', '99.0.0') })
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  const avatarSrc = () => p.locator('[role=img][aria-label="FM Coach"] img').first().getAttribute('src')
  await p.goto(BASE); await p.waitForSelector('text=Oggi')
  ok(/mascot-coach-bust/.test(await avatarSrc()), 'coach: la mascotte del coach è nel logo in alto')
  await p.getByRole('tab', { name: 'Gruppi' }).or(p.getByRole('button', { name: 'Gruppi' })).first().click()
  await p.waitForSelector('[data-tour="team-card"]')
  const card = p.locator('[data-tour="team-card"]', { hasText: 'Agonistica U16' }).first()
  await card.getByRole('button', { name: 'Impostazioni' }).click()
  const sheet = p.getByRole('dialog').last()
  await sheet.getByText('Mascotte', { exact: true }).first().click()
  const radios = sheet.getByRole('radio')
  ok(await radios.count() === 3, 'il coach vede tre mascotte di gruppo tra cui scegliere')
  ok(await sheet.getByRole('radio', { name: 'Misto', exact: true }).getAttribute('aria-checked') === 'true', 'predefinita: «Misto»')
  const thumbsOk = await p.waitForFunction(() => { const l = [...document.querySelectorAll('[role=radio] img')]; return l.length === 3 && l.every((i) => i.complete && i.naturalWidth > 0) }, null, { timeout: 5000 }).then(() => true, () => false)
  ok(thumbsOk, 'le tre miniature si vedono')
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/mascot-picker.png` })
  await sheet.getByRole('radio', { name: 'Femmine' }).click()
  ok(await sheet.getByRole('radio', { name: 'Femmine' }).getAttribute('aria-checked') === 'true', 'scelta «Femmine» registrata')
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  ok(/mascot-gruppo-f-bust/.test(await card.locator('img').first().getAttribute('src')), 'la scheda del gruppo mostra la mascotte scelta')
  // il coach passa al ruolo atleta: per il piano del gruppo vale la mascotte atleta predefinita
  await p.getByRole('button', { name: 'Impostazioni', exact: true }).first().click()
  await p.getByRole('tab', { name: 'Atleta', exact: true }).click(); await p.waitForTimeout(500)
  await p.keyboard.press('Escape'); await p.waitForTimeout(500)
  ok(await p.locator('[data-tour="settings"] img').count() === 0 && await p.locator('[data-tour="settings"] svg').count() === 1, 'atleta: in alto c’è l’icona a ingranaggio, non un avatar')
  // la mascotte scelta resta nelle Impostazioni
  const mascotInSettings = async () => { await p.getByRole('button', { name: 'Impostazioni', exact: true }).first().click(); await p.waitForTimeout(600); const v = await p.locator('img[src*="mascot-atleta"]').first().getAttribute('src'); await p.keyboard.press('Escape'); await p.waitForTimeout(500); return v }
  const src = await mascotInSettings()
  ok(/mascot-atleta(-[a-z]+)?-bust/.test(src), `atleta: nelle Impostazioni la mascotte è quella atleta predefinita, ${src}`)
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/mascot-athlete-view.png` })
  const loaded = await p.evaluate(async (u) => { const r = await fetch(u); return r.ok }, src)
  ok(loaded, 'il file della mascotte si carica')
  // la scelta resta dopo il ricaricamento (cache locale)
  await p.reload(); await p.waitForSelector('text=Oggi'); await p.waitForTimeout(800)
  ok(/mascot-atleta(-[a-z]+)?-bust/.test(await mascotInSettings()), 'dopo il ricaricamento la mascotte resta')
  ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | '))
  await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
