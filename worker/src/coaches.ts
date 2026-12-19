import { verifyBearer } from './google'
import { HttpError, json, type Env } from './util'

/** Elenco dei coach abilitati: lo gestisce l'amministratore dall'app (Impostazioni › Amministrazione). Sta nel KV, senza scadenza. */
const KEY = 'coaches'
const MAX_COACHES = 50
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const csv = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
const isAdmin = (env: Env, email: string) => csv(env.ADMIN_EMAILS).includes(email)

const readList = async (env: Env): Promise<string[]> => {
  try { const l = JSON.parse((await env.KV.get(KEY)) ?? '[]') as unknown; return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}

/** Chi sono io? Per tutti: se sono coach/amministratore. Solo all'amministratore torna anche l'elenco. */
export async function coachesMe(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  const me = await verifyBearer(env, req)
  const admin = isAdmin(env, me.email)
  const list = await readList(env)
  return json({ admin, coach: admin || list.includes(me.email), ...(admin ? { emails: list } : {}) }, 200, cors)
}

/** Solo l'amministratore (ADMIN_EMAILS) sostituisce l'elenco. */
export async function coachesSet(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  const me = await verifyBearer(env, req)
  if (!isAdmin(env, me.email)) throw new HttpError(403, 'Riservato all’amministratore')
  let body: { emails?: unknown }
  try { body = JSON.parse(await req.text()) as { emails?: unknown } } catch { throw new HttpError(400, 'JSON non valido') }
  if (!Array.isArray(body.emails)) throw new HttpError(400, 'Elenco mancante')
  const emails = [...new Set(body.emails.map((e) => String(e).trim().toLowerCase()).filter(Boolean))]
  if (emails.length > MAX_COACHES) throw new HttpError(400, `Massimo ${MAX_COACHES} coach`)
  if (emails.some((e) => e.length > 254 || !EMAIL.test(e))) throw new HttpError(400, 'Indirizzo email non valido')
  await env.KV.put(KEY, JSON.stringify(emails))
  return json({ ok: true, emails }, 200, cors)
}
