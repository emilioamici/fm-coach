import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Rgb = number[]
const lum = (c: Rgb) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const contrast = (a: Rgb, b: Rgb) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
const mix = (a: Rgb, b: Rgb, t: number) => a.map((x, i) => x + (b[i] - x) * t)

const css = ['src/styles/tokens.css', 'src/palettes.css'].map((f) => readFileSync(f, 'utf8')).join('\n')
const themes = [...css.matchAll(/(:root[^{\n]*)\{([^}]*--bg:[^}]*)\}/g)].map(([, name, body]) => {
  const get = (n: string): Rgb => { const m = body.match(new RegExp(`--${n}: (\\d+) (\\d+) (\\d+)`)); if (!m) throw new Error(`${name}: manca --${n}`); return m.slice(1, 4).map(Number) }
  return { name: name.trim(), get }
})

describe('contrasto dei temi (WCAG AA, 4,5:1)', () => {
  it('ci sono Classico e 7 temi, ognuno chiaro, scuro automatico e scuro manuale', () => { expect(themes).toHaveLength(24) })
  it.each(themes)('$name', ({ get }) => {
    const bases = [get('bg'), get('surface'), mix(get('surface'), get('ink'), 0.05)]
    for (const b of bases) for (const n of ['ink', 'muted']) expect(contrast(get(n), b), n).toBeGreaterThanOrEqual(4.5)
    // testi colorati: sulla superficie e sulla tinta del colore stesso (le etichette usano il 15%)
    for (const n of ['brand', 'inc', 'exp', 'trf', 'warn']) for (const b of bases) {
      expect(contrast(get(`${n}-text`), b), n).toBeGreaterThanOrEqual(4.5)
      expect(contrast(get(`${n}-text`), mix(b, get(n), 0.15)), `${n} sulla sua tinta`).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(get('onbrand'), get('brand')), 'tasto principale').toBeGreaterThanOrEqual(4.5)
  })
})
