import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import worker from './index'
import { systemPrompt } from './chat'

const ORIGIN = 'https://app.example'
const CLIENT = 'cid.apps.googleusercontent.com'
const SCOPE = 'https://www.googleapis.com/auth/drive.file'

class FakeKV {
  m = new Map<string, string>()
  async get(k: string) { return this.m.get(k) ?? null }
  async put(k: string, v: string) { this.m.set(k, v) }
  async delete(k: string) { this.m.delete(k) }
}
const makeEnv = (extra: Record<string, string> = {}) =>
  ({ KV: new FakeKV(), GOOGLE_CLIENT_ID: CLIENT, ALLOWED_ORIGINS: ORIGIN, ANTHROPIC_API_KEY: 'sk-test', COACH_EMAILS: 'coach@x.it', ...extra }) as never as Parameters<typeof worker.fetch>[1] & { KV: FakeKV }

let sent: { url: string; headers: Headers; body: { model: string; system: { text: string }[]; messages: { role: string; content: { type: string; text?: string }[] }[] } }[]
let gem: { url: string; key: string | null; body: { systemInstruction: { parts: { text: string }[] }; contents: { role: string; parts: { text?: string; inlineData?: { mimeType: string } }[] }[] } }[]
beforeEach(() => {
  sent = []
  gem = []
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    if (input.startsWith('https://oauth2.googleapis.com/tokeninfo')) return new URL(input).searchParams.get('access_token')!.startsWith('tok-') ? Response.json({ aud: CLIENT, scope: SCOPE }) : new Response('{}', { status: 400 })
    if (input.startsWith('https://www.googleapis.com/drive/v3/about')) {
      const tok = (init?.headers as Record<string, string>).Authorization.replace('Bearer ', '')
      return Response.json({ user: { emailAddress: tok.replace('tok-', '') + '@x.it' } })
    }
    if (input === 'https://api.anthropic.com/v1/messages') {
      sent.push({ url: input, headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) })
      return Response.json({ content: [{ type: 'text', text: 'Ecco la risposta' }], stop_reason: 'end_turn' })
    }
    if (input.startsWith('https://generativelanguage.googleapis.com/')) {
      gem.push({ url: input, key: new Headers(init?.headers).get('x-goog-api-key'), body: JSON.parse(String(init?.body)) })
      return Response.json({ candidates: [{ content: { parts: [{ text: 'Risposta Gemini' }] }, finishReason: 'STOP' }] })
    }
    throw new Error('fetch non previsto: ' + input)
  })
})
afterEach(() => vi.unstubAllGlobals())

const chat = (env: ReturnType<typeof makeEnv>, body: unknown, token = 'tok-coach') =>
  worker.fetch(new Request('https://w.example/ai/chat', { method: 'POST', headers: { origin: ORIGIN, authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(body) }), env)
const hello = { messages: [{ role: 'user', content: 'Come aggiungo un atleta?' }], lang: 'it' }

describe('chat IA', () => {
  it('risponde al coach, con la chiave solo verso il fornitore e la documentazione nel contesto', async () => {
    const r = await chat(makeEnv(), hello)
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ reply: 'Ecco la risposta', truncated: false })
    expect(sent[0].headers.get('x-api-key')).toBe('sk-test')
    expect(sent[0].body.system[0].text).toContain('DOCUMENTAZIONE DELL\'APP')
    expect(sent[0].body.messages[0].content[0].text).toBe('Come aggiungo un atleta?')
  })
  it('è spenta senza chiave, vietata a chi non è coach e senza accesso Google', async () => {
    expect((await chat(makeEnv({ ANTHROPIC_API_KEY: '' }), hello)).status).toBe(503)
    expect((await chat(makeEnv(), hello, 'tok-atleta')).status).toBe(403)
    expect((await chat(makeEnv(), hello, 'sbagliato')).status).toBe(401)
    expect(sent).toHaveLength(0)
  })
  it('allegati: immagini e PDF in base64, testo come testo, altri tipi rifiutati', async () => {
    const env = makeEnv()
    const ok = await chat(env, { messages: [{ role: 'user', content: 'Importa', attachments: [{ name: 'a.pdf', mediaType: 'application/pdf', data: 'QUJD' }, { name: 'b.png', mediaType: 'image/png', data: 'QUJD' }, { name: 'c.csv', text: 'a;b' }] }] })
    expect(ok.status).toBe(200)
    expect(sent[0].body.messages[0].content.map((b) => b.type)).toEqual(['document', 'image', 'text', 'text'])
    expect((await chat(env, { messages: [{ role: 'user', content: 'x', attachments: [{ name: 'x.exe', mediaType: 'application/x-msdownload', data: 'QUJD' }] }] })).status).toBe(400)
  })
  it('la regola del formato va in un blocco a parte, il messaggio finale deve essere dell’utente, c’è un limite giornaliero', async () => {
    const env = makeEnv()
    await chat(env, { ...hello, rules: 'FORMATO X' })
    expect(sent[0].body.system[1].text).toContain('FORMATO X')
    expect((await chat(env, { messages: [{ role: 'assistant', content: 'ciao' }] })).status).toBe(400)
    for (const k of env.KV.m.keys()) env.KV.m.set(k, '60')
    expect((await chat(env, hello)).status).toBe(429)
  })
  it('con GEMINI_API_KEY usa Gemini (chiave in intestazione, allegati inline) e non Anthropic', async () => {
    const env = makeEnv({ GEMINI_API_KEY: 'g-test', ANTHROPIC_API_KEY: '' })
    const r = await chat(env, { messages: [{ role: 'user', content: 'Ciao', attachments: [{ name: 'a.pdf', mediaType: 'application/pdf', data: 'QUJD' }] }] })
    expect(await r.json()).toEqual({ reply: 'Risposta Gemini', truncated: false })
    expect(gem[0].key).toBe('g-test')
    expect(gem[0].url).toContain('gemini-3.5-flash:generateContent')
    expect(gem[0].url).not.toContain('g-test')
    expect(gem[0].body.contents[0].parts[0].inlineData?.mimeType).toBe('application/pdf')
    expect(gem[0].body.systemInstruction.parts[0].text).toContain('DOCUMENTAZIONE')
    expect(sent).toHaveLength(0)
  })
  it('il prompt di sistema esiste in italiano e in inglese', () => {
    expect(systemPrompt('en')).toContain('Reply in English')
    expect(systemPrompt('it')).toContain('Rispondi in italiano')
  })
})
