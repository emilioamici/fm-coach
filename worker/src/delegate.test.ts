import { randomBytes, webcrypto } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker from './index'
import { seal } from './util'

const b64u = (b: Buffer | Uint8Array) => Buffer.from(b).toString('base64url')
const ORIGIN = 'https://app.github.io'
const CLIENT = 'cid.apps.googleusercontent.com'
const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const FILE = 'file000000000001'

class FakeKV {
  m = new Map<string, string>()
  async get(k: string) { return this.m.get(k) ?? null }
  async put(k: string, v: string) { this.m.set(k, v) }
  async delete(k: string) { this.m.delete(k) }
}
type Env = Parameters<typeof worker.fetch>[1] & { KV: FakeKV }
const makeEnv = async () => {
  const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign'])
  return {
    KV: new FakeKV(), GOOGLE_CLIENT_ID: CLIENT, GOOGLE_CLIENT_SECRET: 'sec', SESSION_KEY: b64u(randomBytes(32)), ALLOWED_ORIGINS: ORIGIN,
    VAPID_PUBLIC_KEY: b64u(Buffer.from(await webcrypto.subtle.exportKey('raw', kp.publicKey))), VAPID_PRIVATE_KEY: (await webcrypto.subtle.exportKey('jwk', kp.privateKey)).d!, VAPID_SUBJECT: 'mailto:t@example.com',
  } as never as Env
}

// ---- Drive simulato: i file hanno proprietario e condivisioni; con drive.file l'accesso diretto è solo del proprietario ----
interface DFile { name: string; content: string; version: number; owner: string; perms: { id: string; emailAddress: string; role: string }[] }
let files: Record<string, DFile>
let revoked: boolean
const emailOf = (t: string) => t.replace('tok-', '') + '@x.it'
const permId = () => 'p' + Math.random().toString(36).slice(2, 8)
const plan = (n = 0) => JSON.stringify({ schemaVersion: 1, athlete: { id: 'a1', name: 'Luca' }, sessions: Array.from({ length: n }, (_, i) => ({ id: 's' + i })) })

beforeEach(() => {
  revoked = false
  files = { [FILE]: { name: 'training-plan-luca.json', content: plan(1), version: 1, owner: 'coach@x.it', perms: [{ id: 'po', emailAddress: 'coach@x.it', role: 'owner' }] } }
  vi.stubGlobal('fetch', async (input: string | Request, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.url)
    const auth = ((init?.headers as Record<string, string> | undefined)?.Authorization ?? (init?.headers as Record<string, string> | undefined)?.authorization ?? '').replace('Bearer ', '')
    const me = emailOf(auth)
    const method = init?.method ?? 'GET'
    if (url.pathname === '/tokeninfo') { const t = url.searchParams.get('access_token')!; return t.startsWith('tok-') ? Response.json({ aud: t.includes('foreign') ? 'altra' : CLIENT, scope: SCOPE }) : new Response('{}', { status: 400 }) }
    if (url.pathname === '/token') {
      if (revoked) return Response.json({ error: 'invalid_grant' }, { status: 400 })
      return Response.json({ access_token: 'tok-coach', expires_in: 3599 })
    }
    if (url.pathname === '/drive/v3/about') return Response.json({ user: { emailAddress: me } })
    const m = url.pathname.match(/\/files\/([^/]+)(\/permissions)?$/)
    if (m) {
      const f = files[m[1]]
      const visible = !!f && (f.owner === me) // drive.file: solo chi ha creato il file lo vede da solo
      if (!f || !visible) return new Response('{}', { status: 404 })
      if (m[2]) {
        if (method === 'POST') { const b = JSON.parse(String(init?.body)); f.perms.push({ id: permId(), emailAddress: b.emailAddress, role: b.role }); return Response.json({ id: 'x' }) }
        return Response.json({ permissions: f.perms })
      }
      if (url.pathname.startsWith('/upload') && method === 'PATCH') { f.content = String(init?.body); f.version++; return Response.json({ id: m[1], name: f.name, version: String(f.version), modifiedTime: 'now' }) }
      if (url.searchParams.get('alt') === 'media') return new Response(f.content, { headers: { 'content-type': 'application/json' } })
      const fields = url.searchParams.get('fields') ?? ''
      if (fields === 'ownedByMe') return Response.json({ ownedByMe: f.owner === me })
      return Response.json({ id: m[1], name: f.name, version: String(f.version), modifiedTime: 'now' })
    }
    throw new Error('fetch non previsto: ' + url)
  })
})
afterEach(() => vi.unstubAllGlobals())

const call = (env: Env, path: string, o: { token?: string; body?: unknown } = {}) =>
  worker.fetch(new Request('https://w.example.workers.dev' + path, { method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', ...(o.token ? { authorization: 'Bearer ' + o.token } : {}) }, body: JSON.stringify(o.body ?? {}) }), env)

const coachSession = async (env: Env) => { const id = b64u(randomBytes(32)); await env.KV.put(`sess:${id}`, await seal(env, { refresh: 'REFRESH-1', email: 'coach@x.it', renewedAt: Date.now() })); return id }
const json = async <T>(r: Response) => (await r.json()) as T

describe('delega del coach', () => {
  it('il coach delega, il delegato ottiene il token del coach, poi la delega si toglie', async () => {
    const env = await makeEnv(); const session = await coachSession(env)
    const set = await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['Segretaria@X.it'] } })
    expect(set.status).toBe(200)
    expect((await json<{ delegates: string[] }>(await call(env, '/delegate/list', { token: 'tok-coach' }))).delegates).toEqual(['segretaria@x.it'])
    expect((await json<{ coaches: string[] }>(await call(env, '/delegate/mine', { token: 'tok-segretaria' }))).coaches).toEqual(['coach@x.it'])
    const tk = await call(env, '/delegate/token', { token: 'tok-segretaria', body: { coach: 'coach@x.it' } })
    expect(tk.status).toBe(200)
    expect(await json(tk)).toMatchObject({ access_token: 'tok-coach', email: 'coach@x.it' })
    // il token di rinnovo non compare mai in chiaro
    expect([...env.KV.m.values()].some((v) => v.includes('REFRESH-1'))).toBe(false)
    await call(env, '/delegate/set', { token: 'tok-coach', body: { emails: [] } })
    expect((await call(env, '/delegate/token', { token: 'tok-segretaria', body: { coach: 'coach@x.it' } })).status).toBe(403)
    expect((await json<{ coaches: string[] }>(await call(env, '/delegate/mine', { token: 'tok-segretaria' }))).coaches).toEqual([])
  })
  it('chi non è delegato non ottiene nulla', async () => {
    const env = await makeEnv(); const session = await coachSession(env)
    await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['segretaria@x.it'] } })
    expect((await call(env, '/delegate/token', { token: 'tok-intruso', body: { coach: 'coach@x.it' } })).status).toBe(403)
    expect((await call(env, '/delegate/token', { token: 'tok-segretaria', body: { coach: 'altro@x.it' } })).status).toBe(403)
  })
  it('rifiuta sessione di un altro account, email non valide, auto-delega e coach non ammessi', async () => {
    const env = await makeEnv(); const session = await coachSession(env)
    expect((await call(env, '/delegate/set', { token: 'tok-altro', body: { session, emails: ['a@x.it'] } })).status).toBe(403)
    expect((await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['non-email'] } })).status).toBe(400)
    expect((await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['coach@x.it'] } })).status).toBe(400)
    ;(env as unknown as { COACH_EMAILS: string }).COACH_EMAILS = 'altro-coach@x.it'
    expect((await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['a@x.it'] } })).status).toBe(403)
  })
  it('se Google ha revocato l’accesso del coach la delega decade', async () => {
    const env = await makeEnv(); const session = await coachSession(env)
    await call(env, '/delegate/set', { token: 'tok-coach', body: { session, emails: ['segretaria@x.it'] } })
    revoked = true
    expect((await call(env, '/delegate/token', { token: 'tok-segretaria', body: { coach: 'coach@x.it' } })).status).toBe(410)
    expect([...env.KV.m.keys()].some((k) => k.startsWith('deleg:'))).toBe(false)
  })
})
