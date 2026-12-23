import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { captureSession, getSession, startLogin } from './workerService'

const store = new Map<string, string>()
let loc: { origin: string; pathname: string; search: string; hash: string; href: string }

beforeEach(() => {
  store.clear()
  loc = { origin: 'https://francescomarziali-coach.it', pathname: '/', search: '', hash: '', href: '' }
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
  vi.stubGlobal('location', loc)
  vi.stubGlobal('history', { replaceState: (_a: unknown, _b: unknown, url: string) => { const u = new URL(url, 'https://francescomarziali-coach.it'); loc.search = u.search; loc.hash = '' } })
})
afterEach(() => vi.unstubAllGlobals())

describe('accesso persistente: la sessione si accetta solo se l’accesso l’ha avviato questa app', () => {
  it('un link con #trainer_session ma senza accesso avviato viene ignorato', () => {
    loc.hash = '#trainer_session=sessione-dell-attaccante'
    expect(captureSession()).toBeNull()
    expect(getSession()).toBeNull()
  })
  it('con un codice sbagliato viene ignorato', () => {
    startLogin()
    loc.search = '?login=sbagliato'
    loc.hash = '#trainer_session=sessione-dell-attaccante'
    expect(captureSession()).toBeNull()
    expect(getSession()).toBeNull()
  })
  it('dopo startLogin il ritorno con il codice giusto è accettato una volta sola', () => {
    startLogin()
    const nonce = new URL(new URL(loc.href, 'https://w.example').searchParams.get('return') ?? '').searchParams.get('login')!
    expect(nonce).toMatch(/^[0-9a-f]{32}$/)
    loc.search = `?login=${nonce}`
    loc.hash = '#trainer_session=mia-sessione'
    expect(captureSession()).toBe('ok')
    expect(getSession()).toBe('mia-sessione')
    expect(loc.search).toBe('')
    loc.search = `?login=${nonce}`
    loc.hash = '#trainer_session=altra'
    expect(captureSession()).toBeNull()
    expect(getSession()).toBe('mia-sessione')
  })
})
