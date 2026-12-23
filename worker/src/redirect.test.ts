import { describe, expect, it } from 'vitest'
import redirect, { RETIRE_SW } from './redirect'

const get = (u: string) => redirect.fetch(new Request(u))

describe('vecchio indirizzo → nuovo', () => {
  it('il QR del libretto arriva alla dedica: percorso e parametri restano', async () => {
    const r = await get('https://fm-coach.it/?regalo')
    expect(r.status).toBe(302)
    expect(r.headers.get('location')).toBe('https://francescomarziali-coach.it/?regalo')
    expect((await get('https://www.fm-coach.it/privacy.html?a=1&b=2')).headers.get('location')).toBe('https://francescomarziali-coach.it/privacy.html?a=1&b=2')
  })
  it('un percorso che comincia con // non porta fuori dal nuovo dominio', async () => {
    expect(new URL((await get('https://fm-coach.it//evil.example/x')).headers.get('location')!).host).toBe('francescomarziali-coach.it')
  })
  it('sw.js non è reindirizzato (il browser rifiuterebbe l’aggiornamento) ed è JavaScript valido', async () => {
    const r = await get('https://fm-coach.it/sw.js')
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toContain('javascript')
    expect(() => new Function(RETIRE_SW)).not.toThrow()
  })
})
