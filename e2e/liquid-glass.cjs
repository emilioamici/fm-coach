// E2E: stile Liquid Glass — barre fluttuanti (nomi, testata fissa, barra che si stringe), scheda che riparte dall'inizio,
// contrasto dei testi (4,5:1; 3:1 per quelli grandi) in chiaro, scuro e tema Junior, trasparenza ridotta. Modalità demo.
// Uso: npm run build && npx vite preview --port 4173 &  poi  node e2e/liquid-glass.cjs [cartella-screenshot]
const { chromium } = require('playwright')
const ok = (c, msg) => { console.log(c ? 'OK  ' : 'FAIL', msg); if (!c) process.exitCode = 1 }
const out = process.argv[2]

/** Testi visibili sotto soglia: compone i colori di sfondo degli antenati (senza ciò che scorre dietro il vetro). */
const lowContrast = () => {
  const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const parse = (c) => { px.clearRect(0, 0, 1, 1); px.fillStyle = c; px.fillRect(0, 0, 1, 1); const d = px.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]))
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const page = parse(getComputedStyle(document.body).backgroundColor).slice(0, 3)
  const bad = new Map()
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (tw.nextNode()) {
    const el = tw.currentNode.parentElement, txt = tw.currentNode.textContent.trim()
    if (!txt || !/[\p{L}\p{N}]/u.test(txt) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || el.closest('[disabled],script,style,option,.sr-only')) continue
    const cs = getComputedStyle(el), chain = []
    let op = 1
    for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); chain.unshift(parse(s.backgroundColor)); op *= +s.opacity }
    const bg = chain.reduce((b, c) => over(c, b), page)
    const f = parse(cs.color); f[3] *= op
    const [x, y] = [lum(over(f, bg)), lum(bg)].sort((p, q) => q - p), r = (x + 0.05) / (y + 0.05)
    const size = parseFloat(cs.fontSize), big = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700)
    if (r < (big ? 3 : 4.5) - 0.02) bad.set(`${txt.slice(0, 28)} ${r.toFixed(2)} [${String(el.className).slice(0, 60)}]`, 1)
  }
  return [...bad.keys()]
}

const open = async (b, { w = 390, h = 700, scheme = 'light', role = 'coach', pal = '', glass = '' } = {}) => {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'it-IT', colorScheme: scheme })
  await ctx.addInitScript(([role, pal, glass]) => { const L = localStorage; L.setItem('trainer:lang_chosen', '1'); L.setItem('trainer:gate', 'skip'); L.setItem('trainer:tutorial_completed', 'true'); L.setItem('trainer:role', role); if (pal) L.setItem('trainer:palette', pal); if (glass) L.setItem('trainer:glass', glass) }, [role, pal, glass])
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)))
  await p.goto('http://localhost:4173/'); await p.waitForSelector('text=Oggi'); await p.waitForTimeout(400)
  const nav = async (n) => { await p.getByRole('navigation').getByRole('button', { name: n, exact: true }).click(); await p.waitForTimeout(600) }
  return { ctx, p, errs, nav }
}

;(async () => {
  const b = await chromium.launch()
  // ---- barre ----
  {
    const { ctx, p, errs, nav } = await open(b)
    const label = p.getByRole('navigation').getByText('Piano', { exact: true })
    ok((await label.boundingBox()).height >= 14, 'barra in basso: i nomi sono sotto le icone')
    const wide = (await p.getByRole('navigation').boundingBox())
    await nav('Piano')
    await p.mouse.move(195, 350); await p.mouse.wheel(0, 220); await p.waitForTimeout(700)
    const top = () => p.evaluate(() => document.getElementById('root').scrollTop)
    ok(await top() > 30, 'la pagina scorre')
    const small = await p.getByRole('navigation').boundingBox()
    ok(small.width < wide.width && small.height < wide.height, `scorrendo la barra si stringe (${Math.round(wide.width)}×${Math.round(wide.height)} → ${Math.round(small.width)}×${Math.round(small.height)})`)
    const hits = await p.getByRole('navigation').getByRole('button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => Math.min(r.width, r.height)))
    ok(hits.every((x) => x >= 44), `anche stretta, ogni tasto è di almeno 44 px (${hits.map(Math.round).join(', ')})`)
    const gear = await p.getByRole('button', { name: 'Impostazioni', exact: true }).first().boundingBox()
    ok(gear.y >= 0 && gear.y < 60, 'i tasti in alto restano fissi')
    if (out) await p.screenshot({ path: out + '/lg-scrolled.png' })
    await nav('Atleti')
    ok(await top() === 0, 'cambiando scheda si riparte dall’inizio')
    ok((await p.getByRole('navigation').boundingBox()).height === wide.height, 'e la barra torna intera')
    ok(errs.length === 0, 'nessun errore in console ' + errs.join(' | '))
    await ctx.close()
  }
  // ---- contrasto ----
  const scan = async (name, opt) => {
    const { ctx, p, errs, nav } = await open(b, opt)
    // su una macchina lenta la dissolvenza di pagina o foglio può durare più dell'attesa fissa: a metà i testi sembrano sbiaditi.
    // Se l'opacità non arriva mai a 1 si misura lo stesso, e il difetto si vede.
    const settled = () => p.waitForFunction(() => { const m = document.querySelectorAll('main'); return m.length === 1 && [...m, ...document.querySelectorAll('[role=dialog] > *')].every((x) => getComputedStyle(x).opacity === '1') }, null, { timeout: 5000 }).catch(() => undefined)
    const check = async (what) => { await settled(); const bad = await p.evaluate(lowContrast); ok(bad.length === 0, `${name} · ${what}: testi leggibili ${bad.join(' ; ')}`); if (out) await p.screenshot({ path: `${out}/lg-${name}-${what}.png` }) }
    await check('oggi')
    for (const n of opt.role === 'athlete' ? ['Piano', 'Progressi', 'Schede'] : ['Piano', 'Gruppi', 'Atleti', 'Schede']) { await nav(n); await check(n.toLowerCase()) }
    if (opt.role !== 'athlete') {
      await nav('Piano'); await p.getByText('Agilità, Footwork & Scaletta coordinazione').first().click(); await p.waitForTimeout(700); await check('dettaglio-allenamento')
      await p.keyboard.press('Escape'); await p.waitForTimeout(500)
      await p.locator('[data-tour="plan-add"]').click(); await p.waitForTimeout(700); await check('nuovo-allenamento')
      await p.keyboard.press('Escape'); await p.waitForTimeout(500)
      await nav('Atleti'); await p.getByRole('button', { name: 'Aggiungi', exact: true }).first().click(); await p.waitForTimeout(700); await check('nuovo-atleta')
      await p.keyboard.press('Escape'); await p.waitForTimeout(500)
    }
    await p.getByRole('button', { name: 'Impostazioni', exact: true }).first().click(); await p.waitForTimeout(700)
    const look = p.getByRole('button', { name: /Aspetto/ }); if ((await look.getAttribute('aria-expanded')) === 'false') await look.click()
    await look.scrollIntoViewIfNeeded(); await p.waitForTimeout(300)
    await check('impostazioni')
    ok(errs.length === 0, `${name}: nessun errore in console ` + errs.join(' | '))
    await ctx.close()
  }
  await Promise.all([
    scan('chiaro', { scheme: 'light' }), scan('scuro', { scheme: 'dark' }),
    scan('junior-chiaro', { scheme: 'light', pal: 'jtp' }), scan('junior-scuro', { scheme: 'dark', pal: 'jtp' }),
    scan('atleta-chiaro', { scheme: 'light', role: 'athlete' }), scan('atleta-scuro', { scheme: 'dark', role: 'athlete' }),
  ])
  // ---- «Solido» ----
  {
    const { ctx, p } = await open(b, { glass: 'solid' })
    const n = await p.evaluate(() => { const s = getComputedStyle(document.querySelector('nav')); return { f: s.backdropFilter, bg: s.backgroundColor } })
    ok(n.f === 'none' && !/rgba|\/ 0/.test(n.bg), `«Solido»: barra piena e senza sfocatura (${n.bg})`)
    await ctx.close()
  }
  await b.close()
})().catch((e) => { console.error('ERRORE', e); process.exit(1) })
