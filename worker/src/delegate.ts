import { refreshAccess, verifyBearer } from './google'
import { HttpError, json, seal, unseal, type Env } from './util'
import { bridgeReady, coachAllowed } from './bridge'

/**
 * Delega del coach: un account delegato può «impersonare» il coach, cioè agire con il suo accesso (stessi piani, stesso registro).
 * Il coach affida al Worker la propria sessione persistente (come per il ponte) e indica le email dei delegati. Il delegato, accedendo
 * con il suo account Google, chiede al Worker un token d'accesso del coach: il Worker lo concede solo se l'email compare tra i delegati
 * e il token di rinnovo del coach non esce mai dal Worker. Il coach toglie un delegato in qualsiasi momento (il token già emesso
 * scade entro un'ora). Solo i coach ammessi (`COACH_EMAILS`) possono delegare.
 */

const MAX_DELEGATES = 5
const TTL = 180 * 86_400
const dkey = (coach: string) => `deleg:${coach.toLowerCase()}`
const bykey = (delegate: string) => `dby:${delegate.toLowerCase()}`
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/

interface Deleg { rt: string; delegates: string[] }
interface Session { refresh: string; email: string }

const readBody = async (req: Request): Promise<Record<string, unknown>> => {
  const text = await req.text()
  if (text.length > 8192) throw new HttpError(413, 'Richiesta troppo grande')
  try { const o = JSON.parse(text); if (o && typeof o === 'object') return o as Record<string, unknown> } catch { /* sotto */ }
  throw new HttpError(400, 'JSON non valido')
}
const loadDeleg = async (env: Env, coach: string): Promise<Deleg | null> => {
  const v = await env.KV.get(dkey(coach))
  return v ? unseal<Deleg>(env, v) : null
}
const getList = async (env: Env, k: string): Promise<string[]> => {
  try { const l = JSON.parse((await env.KV.get(k)) ?? '[]'); return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : [] } catch { return [] }
}
const putList = (env: Env, k: string, l: string[]) => (l.length ? env.KV.put(k, JSON.stringify(l), { expirationTtl: TTL }) : env.KV.delete(k))

/** POST /delegate/set {session, emails}: il coach imposta chi può impersonarlo (lista vuota = nessuno). */
export async function delegateSet(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  if (!bridgeReady(env)) throw new HttpError(503, 'Il server non è configurato')
  const body = await readBody(req)
  const me = await verifyBearer(env, req)
  if (!coachAllowed(env, me.email)) throw new HttpError(403, 'Questo account non può delegare')
  if (!Array.isArray(body.emails)) throw new HttpError(400, 'Elenco non valido')
  const emails = [...new Set(body.emails.filter((x): x is string => typeof x === 'string').map((x) => x.trim().toLowerCase()))]
  if (emails.some((x) => !EMAIL.test(x))) throw new HttpError(400, 'Email non valida')
  if (emails.includes(me.email)) throw new HttpError(400, 'Non puoi delegare te stesso')
  if (emails.length > MAX_DELEGATES) throw new HttpError(400, `Al massimo ${MAX_DELEGATES} delegati`)
  const old = await loadDeleg(env, me.email)
  if (emails.length) {
    if (typeof body.session !== 'string' || !/^[\w-]{20,80}$/.test(body.session)) throw new HttpError(400, 'Sessione non valida')
    const stored = await env.KV.get(`sess:${body.session}`)
    const sess = stored ? await unseal<Session>(env, stored) : null
    if (!sess || sess.email.toLowerCase() !== me.email) throw new HttpError(403, 'La sessione non corrisponde all’account')
    await env.KV.put(dkey(me.email), await seal(env, { rt: sess.refresh, delegates: emails } satisfies Deleg), { expirationTtl: TTL })
  } else await env.KV.delete(dkey(me.email))
  const before = old?.delegates ?? []
  for (const d of before.filter((x) => !emails.includes(x))) await putList(env, bykey(d), (await getList(env, bykey(d))).filter((c) => c !== me.email))
  for (const d of emails.filter((x) => !before.includes(x))) { const l = await getList(env, bykey(d)); if (!l.includes(me.email)) await putList(env, bykey(d), [...l, me.email].slice(-20)) }
  return json({ ok: true, delegates: emails }, 200, cors)
}

/** POST /delegate/list: i delegati del coach che chiede. */
export async function delegateList(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  if (!bridgeReady(env)) return json({ delegates: [] }, 200, cors)
  const me = await verifyBearer(env, req)
  return json({ delegates: (await loadDeleg(env, me.email))?.delegates ?? [] }, 200, cors)
}

/** POST /delegate/mine: i coach che hanno delegato questo account. */
export async function delegateMine(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  if (!bridgeReady(env)) return json({ coaches: [] }, 200, cors)
  const me = await verifyBearer(env, req)
  const coaches: string[] = []
  for (const c of await getList(env, bykey(me.email))) {
    const d = await loadDeleg(env, c)
    if (d?.delegates.includes(me.email) && coachAllowed(env, c)) coaches.push(c)
  }
  return json({ coaches }, 200, cors)
}

/** POST /delegate/token {coach}: token d'accesso del coach, solo per i suoi delegati. */
export async function delegateToken(env: Env, req: Request, cors: Record<string, string>): Promise<Response> {
  if (!bridgeReady(env)) throw new HttpError(503, 'Il server non è configurato')
  const body = await readBody(req)
  const me = await verifyBearer(env, req)
  const coach = typeof body.coach === 'string' ? body.coach.trim().toLowerCase() : ''
  const d = coach ? await loadDeleg(env, coach) : null
  if (!d || !d.delegates.includes(me.email) || !coachAllowed(env, coach)) throw new HttpError(403, 'Questo coach non ti ha delegato')
  const r = await refreshAccess(env, d.rt)
  if (!r.ok || !r.access_token) {
    if (r.error === 'invalid_grant') { await env.KV.delete(dkey(coach)); throw new HttpError(410, 'La delega non è più valida: il coach deve riaprire l’app.') }
    throw new HttpError(502, 'Google non risponde')
  }
  return json({ access_token: r.access_token, expires_in: r.expires_in ?? 3600, email: coach }, 200, cors)
}
