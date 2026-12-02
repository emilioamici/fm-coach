import { describe, expect, it } from 'vitest'
import { ABOUT, aboutLinks } from './about'

describe('info sull’app: riferimenti dell’autore', () => {
  it('ogni indirizzo impostato è un https valido e punta al sito giusto', () => {
    const host: Record<string, RegExp> = { linkedin: /(^|\.)linkedin\.com$/, instagram: /(^|\.)instagram\.com$/, github: /^github\.com$/ }
    for (const l of aboutLinks()) {
      const u = new URL(l.url)
      expect(u.protocol, l.id).toBe('https:')
      expect(u.hostname, l.id).toMatch(host[l.id])
    }
  })
  it('ci sono LinkedIn, Instagram e GitHub, in questo ordine', () => {
    expect(aboutLinks().map((l) => l.id)).toEqual(['linkedin', 'instagram', 'github'])
    expect(aboutLinks().find((l) => l.id === 'linkedin')?.url).toBe('https://www.linkedin.com/in/emilioamici')
    expect(aboutLinks().find((l) => l.id === 'instagram')?.url).toBe('https://www.instagram.com/emilioamici')
  })
  it('c’è sempre il collegamento alla repo GitHub del progetto', () => {
    expect(aboutLinks().find((l) => l.id === 'github')?.url).toBe('https://github.com/emilioamici/marziali-trainer')
    expect(ABOUT.author).toBe('Emilio Amici')
  })
  it('un pulsante senza indirizzo non compare', () => {
    expect(aboutLinks({ author: 'x', github: '', linkedin: '  ', instagram: '' })).toEqual([])
    expect(aboutLinks({ author: 'x', github: 'https://github.com/a/b', linkedin: 'https://www.linkedin.com/in/x', instagram: '' }).map((l) => l.id)).toEqual(['linkedin', 'github'])
  })
})
