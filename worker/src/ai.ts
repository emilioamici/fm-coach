import { coachAllowed } from './bridge'
import { verifyBearer } from './google'
import { HttpError, type Env } from './util'

/**
 * Parti comuni alle funzioni IA del coach (chat, modifica delle schede, voce): accesso, chiamata al modello e tetto giornaliero.
 *
 * Consumi: Cloudflare regala 10.000 «neuroni» al giorno per account (si azzerano a mezzanotte UTC). Qui ci si ferma prima, a DAY_CAP:
 * ogni richiesta PRENOTA il suo costo massimo prima di chiamare il modello e poi lo corregge con i token davvero usati.
 * Così non si paga nulla nemmeno se l'account passa a Workers Paid, dove oltre la soglia Cloudflare fattura invece di bloccare.
 */
export const MODEL = '@cf/google/gemma-4-26b-a4b-it'
// neuroni per milione di token di MODEL (developers.cloudflare.com/workers-ai/platform/pricing): se cambi modello, aggiornali
const IN_RATE = 9091
const OUT_RATE = 27273
export const DAY_CAP = 8000 // su 10.000: il margine copre richieste contemporanee e il ritardo di KV
export const USER_CAP = 80 // richieste al giorno per account (domande, modifiche e messaggi vocali insieme)
const LIMIT = 'Limite giornaliero dell’assistente raggiunto: riprova domani.'

export const aiReady = (env: Env) => !!env.AI
export const neurons = (tokensIn: number, tokensOut: number) => (tokensIn * IN_RATE + tokensOut * OUT_RATE) / 1_000_000

/** Email del coach che chiama; rifiuta chi non lo è. */
export const aiCoach = async (env: Env, req: Request): Promise<string> => {
  if (!env.AI) throw new HttpError(503, 'Assistente non configurato')
  const me = await verifyBearer(env, req)
  if (!coachAllowed(env, me.email)) throw new HttpError(403, 'L’assistente è riservato ai coach')
  return me.email
}

export const readText = async (req: Request, max: number): Promise<string> => {
  const tooBig = () => new HttpError(413, 'Richiesta troppo grande')
  if (Number(req.headers.get('content-length') ?? 0) > max) throw tooBig()
  const text = await req.text()
  if (text.length > max) throw tooBig()
  return text
}
export const parseBody = <T>(text: string): T | null => { try { return JSON.parse(text) as T | null } catch { throw new HttpError(400, 'JSON non valido') } }

interface Usage { n: number; by: Record<string, number> }
const today = () => new Date().toISOString().slice(0, 10) // UTC, come l'azzeramento di Cloudflare
let mem = { day: '', n: 0 } // KV può rispondere con un valore vecchio di qualche secondo: vale il più alto visto da questa istanza

const readUsage = async (env: Env, day: string): Promise<Usage> => {
  const raw = await env.KV.get(`ai:${day}`)
  const u = raw ? (JSON.parse(raw) as Usage) : { n: 0, by: {} }
  return mem.day === day ? { ...u, n: Math.max(u.n, mem.n) } : u
}
const writeUsage = async (env: Env, day: string, u: Usage) => {
  mem = { day, n: u.n }
  await env.KV.put(`ai:${day}`, JSON.stringify(u), { expirationTtl: 2 * 86_400 })
}
/** Prenota il costo massimo della richiesta, oppure rifiuta. Se KV non scrive si lancia l'errore e il modello non viene chiamato. */
const reserve = async (env: Env, day: string, email: string, cost: number) => {
  const u = await readUsage(env, day)
  const mine = u.by[email] ?? 0
  if (mine >= USER_CAP || u.n + cost > DAY_CAP) throw new HttpError(429, LIMIT)
  await writeUsage(env, day, { n: u.n + cost, by: { ...u.by, [email]: mine + 1 } })
}
/** Corregge il totale (in più o in meno); se non riesce resta la prenotazione, che è la stima più alta. */
const adjust = async (env: Env, day: string, delta: number) => {
  try { const u = await readUsage(env, day); await writeUsage(env, day, { ...u, n: Math.max(0, u.n + delta) }) } catch { /* resta la stima */ }
}

/** Chiama un modello entro il tetto. `cost` = costo massimo; `actual` (se si può sapere) = costo vero, letto dalla risposta. */
export const runAi = async <T>(env: Env, email: string, model: string, input: unknown, cost: number, actual?: (out: T) => number | null): Promise<T> => {
  const day = today()
  await reserve(env, day, email, cost)
  let out: T
  try { out = (await env.AI!.run(model, input)) as T } catch (e) {
    // 3036 = quota gratuita dell'account finita (magari usata da altro): per oggi non si riprova più
    if (/\b3036\b|daily free allocation/i.test(e instanceof Error ? e.message : String(e))) {
      await adjust(env, day, DAY_CAP)
      throw new HttpError(429, LIMIT)
    }
    throw new HttpError(502, 'Il servizio IA non risponde')
  }
  const real = actual?.(out) ?? null
  if (real !== null) await adjust(env, day, real - cost)
  return out
}

export interface Message { role: 'system' | 'user' | 'assistant'; content: string }
interface ModelOut { choices?: { message?: { content?: string | null } }[]; response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } }

/** Risposta testuale del modello di chat. */
export const runText = async (env: Env, email: string, messages: Message[], maxOut: number): Promise<string> => {
  const chars = messages.reduce((n, m) => n + m.content.length, 0)
  const cost = neurons(chars / 2.5, maxOut) // stima per eccesso: di solito un token vale 3-4 caratteri
  const out = await runAi<ModelOut>(env, email, MODEL, { messages, max_completion_tokens: maxOut, temperature: 0.2, chat_template_kwargs: { enable_thinking: false } }, cost, (o) => {
    const u = o?.usage
    return typeof u?.prompt_tokens === 'number' && typeof u.completion_tokens === 'number' ? neurons(u.prompt_tokens, u.completion_tokens) : null
  })
  return out?.choices?.[0]?.message?.content ?? out?.response ?? ''
}
