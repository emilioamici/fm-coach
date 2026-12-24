import { aiCoach, parseBody, readText, runText, type Message } from './ai'
import { KNOWLEDGE } from './knowledge'
import { HttpError, json, type Env } from './util'

/**
 * Assistente IA per il coach: risponde SOLO a domande su come si usa l'app, con Workers AI di Cloudflare (binding `AI`, nessuna chiave).
 * Non riceve file, non vede i dati dell'app e non modifica nulla. Il tetto giornaliero è in ai.ts.
 */
const MAX_BODY = 64 * 1024
const MAX_TURNS = 7 // l'ultima domanda + 3 scambi precedenti
const MAX_CHARS = 2000 // per messaggio
const MAX_OUT = 700

interface Turn { role: 'user' | 'assistant'; content: string }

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

const parseTurns = (v: unknown): Turn[] => {
  const turns = (Array.isArray(v) ? v : []).slice(-MAX_TURNS).flatMap((m: { role?: unknown; content?: unknown } | null): Turn[] => {
    const content = typeof m?.content === 'string' ? m.content.trim().slice(0, MAX_CHARS) : ''
    return content ? [{ role: m?.role === 'assistant' ? 'assistant' : 'user', content }] : []
  })
  while (turns[0]?.role === 'assistant') turns.shift()
  if (turns[turns.length - 1]?.role !== 'user') throw new HttpError(400, 'Messaggio mancante')
  return turns
}

export async function aiChat(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  const email = await aiCoach(env, req)
  const body = parseBody<{ messages?: unknown; lang?: unknown }>(await readText(req, MAX_BODY))
  const messages: Message[] = [{ role: 'system', content: systemPrompt(body?.lang === 'en' ? 'en' : 'it') }, ...parseTurns(body?.messages)]
  const reply = (await runText(env, email, messages, MAX_OUT)).replace(/\*\*/g, '').trim()
  if (!reply) throw new HttpError(502, 'Risposta vuota dal servizio IA')
  return json({ reply }, 200, cors)
}
