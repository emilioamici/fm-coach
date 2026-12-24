/** IA del coach (domande sull'app, modifica delle schede, voce). Passa dal Worker, che usa Workers AI di Cloudflare. */
import { workerPost } from './workerService'

export interface AiMessage { role: 'user' | 'assistant'; content: string }
export const MAX_QUESTION = 2000

export const askAi = async (token: string, messages: AiMessage[], lang: 'it' | 'en'): Promise<string> =>
  (await workerPost<{ reply: string }>('/ai/chat', token, { messages: messages.slice(-7), lang }, 60_000)).reply

export interface SheetExchange { request: string; answer: string }
/** Chiede come cambiare una scheda: torna un messaggio e le operazioni proposte (da applicare con applyAiOps). */
export const askSheetEdit = (token: string, body: { blocks: unknown[]; previous: SheetExchange[]; request: string; lang: 'it' | 'en' }) =>
  workerPost<{ message: string; ops: unknown[] }>('/ai/sheet', token, body, 90_000)

/** Messaggio vocale (WAV in base64) → testo. */
export const transcribe = async (token: string, wav: string, lang: 'it' | 'en'): Promise<string> =>
  (await workerPost<{ text: string }>(`/ai/transcribe?lang=${lang}`, token, wav, 90_000)).text
