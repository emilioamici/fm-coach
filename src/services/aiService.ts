/** Chat IA (solo coach): passa dal Worker, che tiene la chiave del fornitore. La chat non salva nulla da sola. */
import { workerUrl, WorkerError } from './workerService'

export interface AiAttachment { name: string; mediaType?: string; data?: string; text?: string }
export interface AiMessage { role: 'user' | 'assistant'; content: string; attachments?: AiAttachment[] }
export interface AiReply { reply: string; truncated: boolean }

export const askAi = async (token: string, body: { messages: AiMessage[]; lang: 'it' | 'en'; rules?: string }): Promise<AiReply> => {
  let res: Response
  try {
    res = await fetch(workerUrl() + '/ai/chat', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(150_000) })
  } catch { throw new WorkerError(0, 'Rete non raggiungibile') }
  const j = (await res.json().catch(() => ({}))) as Partial<AiReply> & { error?: string }
  if (!res.ok || !j.reply) throw new WorkerError(res.status, j.error || res.statusText)
  return { reply: j.reply, truncated: !!j.truncated }
}

const IMAGE = /^image\/(png|jpeg|webp|gif)$/
const TEXT_EXT = /\.(txt|csv|tsv|json|md)$/i
export const MAX_FILE_BYTES = 3 * 1024 * 1024
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024

const toBase64 = (buf: ArrayBuffer): string => {
  const u = new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Legge un file scelto dall'utente: immagine e PDF in base64, testo/CSV/JSON come testo. Altri formati (Excel, Word) → errore chiaro. */
export const readAttachment = async (f: File): Promise<AiAttachment> => {
  if (f.size > MAX_FILE_BYTES) throw new Error('size')
  if (IMAGE.test(f.type) || f.type === 'application/pdf') return { name: f.name, mediaType: f.type, data: toBase64(await f.arrayBuffer()) }
  if (f.type.startsWith('text/') || f.type === 'application/json' || TEXT_EXT.test(f.name)) return { name: f.name, text: await f.text() }
  throw new Error('type')
}
