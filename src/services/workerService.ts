/** Client del Worker Cloudflare (facoltativo): accesso persistente (OAuth "broker") e notifiche push. */
const cfg = (k: string) => { try { return localStorage.getItem('trainer:cfg:' + k) || '' } catch { return '' } }
const SESSION_KEY = 'trainer:session'

export const workerUrl = () => (import.meta.env.VITE_PUSH_URL || cfg('pushUrl')).trim().replace(/\/+$/, '')
export const vapidKey = () => (import.meta.env.VITE_VAPID_PUBLIC_KEY || cfg('vapidKey')).trim()
export const workerFromBuild = () => !!import.meta.env.VITE_PUSH_URL
export const saveWorkerCfg = (k: 'pushUrl' | 'vapidKey', v: string) => { try { v ? localStorage.setItem('trainer:cfg:' + k, v.trim()) : localStorage.removeItem('trainer:cfg:' + k) } catch { /* ignora */ } }

export class WorkerError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export interface Health { ok: boolean; auth: boolean; push: boolean; bridge?: boolean; ai?: boolean; aiEdit?: boolean }
let healthP: Promise<Health | null> | null = null
/** Funzioni del server attive? (feature detection: un Worker vecchio o assente non rompe nulla) */
export const health = (): Promise<Health | null> => {
  if (!workerUrl()) return Promise.resolve(null)
  healthP ??= fetch(`${workerUrl()}/health`).then((r) => (r.ok ? (r.json() as Promise<Health>) : null)).catch(() => { healthP = null; return null })
  return healthP
}
export const resetHealth = () => { healthP = null }

// ---------- sessione persistente (identificativo casuale, il token di rinnovo resta nel Worker) ----------
export const getSession = (): string | null => { try { return localStorage.getItem(SESSION_KEY) } catch { return null } }
export const setSession = (id: string) => { try { localStorage.setItem(SESSION_KEY, id) } catch { /* ignora */ } }
export const clearSession = () => { try { localStorage.removeItem(SESSION_KEY) } catch { /* ignora */ } }

const LOGIN_KEY = 'trainer:loginNonce'
const LOGIN_PARAM = 'login'
const LOGIN_TTL_MS = 15 * 60_000

/**
 * Al ritorno dal Worker l'indirizzo contiene #trainer_session=<id>: lo si salva e lo si toglie dalla barra.
 * Si accetta SOLO se l'accesso l'ha avviato questa app: startLogin ricorda un codice casuale e lo manda nell'indirizzo di ritorno
 * (?login=…), che il Worker restituisce così com'è. Un link costruito da altri (#trainer_session=<la loro sessione>) non ha il
 * codice giusto e viene ignorato: altrimenti l'app si collegherebbe all'account Google di chi ha mandato il link.
 */
export const captureSession = (): 'ok' | 'error' | null => {
  const m = /[#&]trainer_session=([\w-]+)/.exec(location.hash)
  const err = /[#&]trainer_error=(\w+)/.exec(location.hash)
  if (!m && !err) return null
  let accepted = false
  try {
    const raw = localStorage.getItem(LOGIN_KEY)
    const [nonce, at] = (raw ?? '').split('.')
    const got = new URLSearchParams(location.search).get(LOGIN_PARAM)
    accepted = !!nonce && got === nonce && Date.now() - Number(at) < LOGIN_TTL_MS
    localStorage.removeItem(LOGIN_KEY)
  } catch { /* ignora */ }
  if (m && accepted) setSession(m[1])
  try {
    const q = new URLSearchParams(location.search)
    q.delete(LOGIN_PARAM)
    history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : ''))
  } catch { /* ignora */ }
  return accepted ? (m ? 'ok' : 'error') : null
}

export const startLogin = (hint?: string | null) => {
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
  try { localStorage.setItem(LOGIN_KEY, `${nonce}.${Date.now()}`) } catch { /* ignora */ }
  const ret = `${location.origin}${import.meta.env.BASE_URL}?${LOGIN_PARAM}=${nonce}`
  location.href = `${workerUrl()}/auth/start?return=${encodeURIComponent(ret)}${hint ? `&hint=${encodeURIComponent(hint)}` : ''}`
}

/** Un corpo di testo parte così com'è, il resto come JSON. */
const post = async <T>(path: string, bearer: string, body: unknown = {}, timeoutMs = 20_000): Promise<T> => {
  let res: Response
  try { res = await fetch(workerUrl() + path, { method: 'POST', headers: { Authorization: `Bearer ${bearer}`, 'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json' }, body: typeof body === 'string' ? body : JSON.stringify(body), signal: AbortSignal.timeout(timeoutMs) }) }
  catch { throw new WorkerError(0, 'Rete non raggiungibile') }
  const j = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new WorkerError(res.status, j.error || res.statusText)
  return j
}

export interface Refreshed { token: string; exp: number; email: string }
/** Token d'accesso fresco (1 ora) dalla sessione. 401 = sessione revocata/scaduta. */
export const refreshSession = async (): Promise<Refreshed> => {
  const id = getSession()
  if (!id) throw new WorkerError(401, 'Nessuna sessione')
  const r = await post<{ access_token: string; expires_in: number; email: string }>('/auth/refresh', id)
  return { token: r.access_token, exp: Date.now() + r.expires_in * 1000, email: r.email }
}
export const logoutSession = async () => {
  const id = getSession()
  clearSession()
  if (id && workerUrl()) await post('/auth/logout', id).catch(() => undefined)
}

// ---------- push (token Google dell'utente) ----------
export const workerPost = post
