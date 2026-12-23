/** Assistente IA (solo coach): domande su come si usa l'app. Passa dal Worker, che usa Workers AI di Cloudflare. */
import { workerPost } from './workerService'

export interface AiMessage { role: 'user' | 'assistant'; content: string }
export const MAX_QUESTION = 2000

export const askAi = async (token: string, messages: AiMessage[], lang: 'it' | 'en'): Promise<string> =>
  (await workerPost<{ reply: string }>('/ai/chat', token, { messages: messages.slice(-7), lang }, 60_000)).reply
