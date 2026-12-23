import { coachAllowed } from './bridge'
import { verifyBearer } from './google'
import { KNOWLEDGE } from './knowledge'
import { HttpError, json, type Env } from './util'

/**
 * Assistente IA per il coach: risponde SOLO a domande su come si usa l'app, con Workers AI di Cloudflare (binding `AI`, nessuna chiave).
 * Non riceve file, non vede i dati dell'app e non modifica nulla.
 *
 * Consumi: Cloudflare regala 10.000 «neuroni» al giorno per account (si azzerano a mezzanotte UTC). Qui ci si ferma prima, a DAY_CAP:
 * ogni messaggio PRENOTA il suo costo massimo prima di chiamare il modello e poi lo corregge con i token davvero usati.
 * Così non si paga nulla nemmeno se l'account passa a Workers Paid, dove oltre la soglia Cloudflare fattura invece di bloccare.
 */
export const MODEL = '@cf/google/gemma-4-26b-a4b-it'
// neuroni per milione di token di MODEL (developers.cloudflare.com/workers-ai/platform/pricing): se cambi modello, aggiornali
const IN_RATE = 9091
const OUT_RATE = 27273
export const DAY_CAP = 8000 // su 10.000: il margine copre richieste contemporanee e il ritardo di KV
export const USER_CAP = 40 // messaggi al giorno per account
const MAX_BODY = 64 * 1024
const MAX_TURNS = 7 // l'ultima domanda + 3 scambi precedenti
const MAX_CHARS = 2000 // per messaggio
const MAX_OUT = 700

export const aiReady = (env: Env) => !!env.AI

interface Turn { role: 'user' | 'assistant'; content: string }
interface Usage { n: number; by: Record<string, number> }

export const neurons = (tokensIn: number, tokensOut: number) => (tokensIn * IN_RATE + tokensOut * OUT_RATE) / 1_000_000

export const systemPrompt = (lang: 'it' | 'en'): string => {
  const head = lang === 'en'
    ? `You are the assistant inside "FM Coach", a training-plan app. You are talking to a coach. Always reply in English, even though the documentation is in Italian; when you name a button, use its Italian name in quotes only if you are not sure of the English one.
- Only answer questions about how to use the app, based ONLY on the documentation below. If the answer is not there, say you don't know: never invent buttons, menus or features.
- For anything else (training advice, health, other topics) say in one sentence that you only help with using the app.
- You cannot see the coach's plans, athletes or files, and you cannot change anything in the app: explain where to tap.
- Do not mention file names, code, servers or technical settings.
- Be brief: at most 6 short sentences or numbered steps. Plain text, no Markdown.`
    : `Sei l'assistente dentro «FM Coach», un'app di piani di allenamento. Parli con un coach. Rispondi sempre in italiano.
- Rispondi solo a domande su come si usa l'app, basandoti SOLO sulla documentazione qui sotto. Se la risposta non c'è, di' che non lo sai: non inventare mai pulsanti, menu o funzioni.
- Per tutto il resto (consigli di allenamento, salute, altri argomenti) di' in una frase che aiuti solo a usare l'app.
- Non vedi i piani, gli atleti o i file del coach e non puoi modificare nulla nell'app: spiega dove toccare.
- Non citare nomi di file, codice, server o configurazioni tecniche.
- Sii breve: al massimo 6 frasi corte o passi numerati. Testo semplice, senza Markdown.`
  return `${head}\n\n=== DOCUMENTAZIONE ===\n${KNOWLEDGE}`
}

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

/** Prenota il costo massimo del messaggio, oppure rifiuta. Se KV non scrive si lancia l'errore e il modello non viene chiamato. */
const reserve = async (env: Env, day: string, email: string, cost: number) => {
  const u = await readUsage(env, day)
  const mine = u.by[email] ?? 0
  if (mine >= USER_CAP || u.n + cost > DAY_CAP) throw new HttpError(429, 'Limite giornaliero dell’assistente raggiunto: riprova domani.')
  await writeUsage(env, day, { n: u.n + cost, by: { ...u.by, [email]: mine + 1 } })
}
/** Corregge il totale (in più o in meno); se non riesce resta la prenotazione, che è la stima più alta. */
const adjust = async (env: Env, day: string, delta: number) => {
  try { const u = await readUsage(env, day); await writeUsage(env, day, { ...u, n: Math.max(0, u.n + delta) }) } catch { /* resta la stima */ }
}

const parseTurns = (v: unknown): Turn[] => {
  const turns = (Array.isArray(v) ? v : []).slice(-MAX_TURNS).flatMap((m: { role?: unknown; content?: unknown } | null): Turn[] => {
    const content = typeof m?.content === 'string' ? m.content.trim().slice(0, MAX_CHARS) : ''
    return content ? [{ role: m?.role === 'assistant' ? 'assistant' : 'user', content }] : []
  })
  while (turns[0]?.role === 'assistant') turns.shift()
  if (turns[turns.length - 1]?.role !== 'user') throw new HttpError(400, 'Messaggio mancante')
  return turns
}

interface ModelOut { choices?: { message?: { content?: string | null } }[]; response?: string; usage?: { prompt_tokens?: number; completion_tokens?: number } }

export async function aiChat(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  if (!env.AI) throw new HttpError(503, 'Assistente non configurato')
  const me = await verifyBearer(env, req)
  if (!coachAllowed(env, me.email)) throw new HttpError(403, 'L’assistente è riservato ai coach')
  const text = await req.text()
  if (text.length > MAX_BODY) throw new HttpError(413, 'Richiesta troppo grande')
  let body: { messages?: unknown; lang?: unknown } | null
  try { body = JSON.parse(text) } catch { throw new HttpError(400, 'JSON non valido') }
  const messages = [{ role: 'system', content: systemPrompt(body?.lang === 'en' ? 'en' : 'it') }, ...parseTurns(body?.messages)]

  const day = today()
  const chars = messages.reduce((n, m) => n + m.content.length, 0)
  const reserved = neurons(chars / 2.5, MAX_OUT) // stima per eccesso: di solito un token vale 3-4 caratteri
  await reserve(env, day, me.email, reserved)

  let out: ModelOut
  try {
    out = (await env.AI.run(MODEL, { messages, max_completion_tokens: MAX_OUT, temperature: 0.2, chat_template_kwargs: { enable_thinking: false } })) as ModelOut
  } catch (e) {
    // 3036 = quota gratuita dell'account finita (magari usata da altro): per oggi non si riprova più
    if (/\b3036\b|daily free allocation/i.test(e instanceof Error ? e.message : String(e))) {
      await adjust(env, day, DAY_CAP)
      throw new HttpError(429, 'Limite giornaliero dell’assistente raggiunto: riprova domani.')
    }
    throw new HttpError(502, 'Il servizio IA non risponde')
  }
  const u = out?.usage
  if (typeof u?.prompt_tokens === 'number' && typeof u.completion_tokens === 'number') await adjust(env, day, neurons(u.prompt_tokens, u.completion_tokens) - reserved)
  const reply = (out?.choices?.[0]?.message?.content ?? out?.response ?? '').replace(/\*\*/g, '').trim()
  if (!reply) throw new HttpError(502, 'Risposta vuota dal servizio IA')
  return json({ reply }, 200, cors)
}
