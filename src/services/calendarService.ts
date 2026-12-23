/**
 * Google Calendar, tutto lato client. Scope: solo `calendar.app.created` → l'app crea il proprio calendario «FM Coach»
 * e vede/modifica soltanto quello (mai gli altri calendari dell'utente). Il token (1 ora) è separato da quello di Drive
 * e si chiede solo quando il coach attiva l'opzione.
 */
import { t } from '../i18n'
import { eventHash, eventId, planSync, type CalEvent } from '../lib/calendarSync'
import { config, loadScript, rememberedAccount } from './googleDriveService'

export const CAL_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created'
const API = 'https://www.googleapis.com/calendar/v3'
const TOKEN_KEY = 'trainer:calToken'
const ON_KEY = 'trainer:calendarOn'
export const CAL_NAME = 'FM Coach'

export class CalendarError extends Error { constructor(public status: number, message: string) { super(message) } }

export const calendarWanted = (): boolean => { try { return localStorage.getItem(ON_KEY) === '1' } catch { return false } }
export const setCalendarWanted = (on: boolean) => { try { on ? localStorage.setItem(ON_KEY, '1') : localStorage.removeItem(ON_KEY) } catch { /* ignora */ } }

const readToken = (): { token: string; exp: number } | null => { try { const v = sessionStorage.getItem(TOKEN_KEY); return v ? JSON.parse(v) : null } catch { return null } }
export const calendarToken = (): string | null => { const k = readToken(); return k && k.exp - Date.now() > 60_000 ? k.token : null }
export const forgetCalendarToken = () => { try { sessionStorage.removeItem(TOKEN_KEY) } catch { /* ignora */ } }

/** Chiede il permesso a Google. `interactive` apre il popup di consenso; senza, prova in silenzio e fallisce se serve il consenso. */
export const calendarSignIn = async (interactive: boolean): Promise<string> => {
  const have = calendarToken()
  if (have) return have
  const clientId = config.clientId()
  if (!clientId) throw new CalendarError(0, t('Manca il Google Client ID (Profilo → Sincronizzazione).'))
  await loadScript('https://accounts.google.com/gsi/client')
  return new Promise<string>((resolve, reject) => {
    const hint = rememberedAccount() || undefined
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: CAL_SCOPE, hint,
      callback: (r: { access_token?: string; expires_in?: number; error?: string; scope?: string }) => {
        if (!r.access_token) return reject(new CalendarError(401, r.error || t('Accesso negato')))
        if (r.scope && !r.scope.split(' ').includes(CAL_SCOPE)) return reject(new CalendarError(403, t('Permesso per il calendario non concesso.')))
        try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 })) } catch { /* ignora */ }
        resolve(r.access_token)
      },
      error_callback: (e: { type?: string; message?: string }) => reject(new CalendarError(401, e?.message || e?.type || t('Accesso annullato'))),
    })
    client.requestAccessToken({ prompt: interactive ? (hint ? '' : 'consent') : 'none' })
  })
}

const call = async (token: string, path: string, init: RequestInit = {}): Promise<Response> => {
  let res: Response
  try { res = await fetch(API + path, { ...init, headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json', ...(init.headers as Record<string, string> | undefined) } }) }
  catch { throw new CalendarError(0, t('Rete non raggiungibile')) }
  if (!res.ok) {
    let msg = res.statusText
    try { msg = (await res.json())?.error?.message || msg } catch { /* ignora */ }
    throw new CalendarError(res.status, msg)
  }
  return res
}

/** Verifica che il calendario esista ancora (l'utente può averlo eliminato) oppure ne crea uno nuovo. */
export const ensureCalendar = async (token: string, known: string | undefined, tz: string): Promise<string> => {
  if (known) {
    try { await call(token, `/calendars/${encodeURIComponent(known)}`); return known }
    catch (e) { if (!(e instanceof CalendarError && (e.status === 404 || e.status === 410))) throw e }
  }
  const j = await (await call(token, '/calendars', { method: 'POST', body: JSON.stringify({ summary: CAL_NAME, timeZone: tz, description: t('Lezioni e allenamenti pianificati in FM Coach.') }) })).json()
  return String(j.id)
}

const body = (id: string, e: CalEvent, hash: string) => ({
  id, summary: e.summary, description: e.description, start: e.start, end: e.end,
  extendedProperties: { private: { fmc: '1', h: hash } },
  reminders: { useDefault: true }, transparency: 'transparent', status: 'confirmed',
})

interface Listed { id: string; extendedProperties?: { private?: { h?: string } } }
const listOurs = async (token: string, cal: string, timeMin: string): Promise<{ id: string; hash: string }[]> => {
  const out: { id: string; hash: string }[] = []
  let page = ''
  do {
    const q = new URLSearchParams({ privateExtendedProperty: 'fmc=1', timeMin, maxResults: '2500', singleEvents: 'true', showDeleted: 'false' })
    if (page) q.set('pageToken', page)
    const j = await (await call(token, `/calendars/${encodeURIComponent(cal)}/events?${q}`)).json() as { items?: Listed[]; nextPageToken?: string }
    for (const it of j.items ?? []) out.push({ id: it.id, hash: it.extendedProperties?.private?.h ?? '' })
    page = j.nextPageToken ?? ''
  } while (page)
  return out
}

export interface SyncResult { created: number; updated: number; removed: number }
/** Porta il calendario «FM Coach» allineato agli eventi desiderati (chiave → evento). Idempotente: riprovare è sicuro. */
export const syncCalendar = async (token: string, cal: string, desired: Map<string, CalEvent>, fromISO: string): Promise<SyncResult> => {
  const byId = new Map<string, { e: CalEvent; h: string }>()
  for (const [key, e] of desired) byId.set(await eventId(key), { e, h: eventHash(e) })
  const existing = await listOurs(token, cal, `${fromISO}T00:00:00Z`)
  const plan = planSync(new Map([...byId].map(([id, v]) => [id, v.h])), existing)
  const base = `/calendars/${encodeURIComponent(cal)}/events`
  const put = async (id: string, create: boolean) => {
    const v = byId.get(id)!
    if (create) {
      try { await call(token, base, { method: 'POST', body: JSON.stringify(body(id, v.e, v.h)) }); return }
      catch (e) { if (!(e instanceof CalendarError && e.status === 409)) throw e } // esiste già (altro dispositivo, o annullato in passato)
    }
    await call(token, `${base}/${id}`, { method: 'PATCH', body: JSON.stringify(body(id, v.e, v.h)) })
  }
  const run = async (ids: string[], fn: (id: string) => Promise<void>) => { for (let i = 0; i < ids.length; i += 5) await Promise.all(ids.slice(i, i + 5).map(fn)) }
  await run(plan.create, (id) => put(id, true))
  await run(plan.update, (id) => put(id, false))
  await run(plan.remove, async (id) => { try { await call(token, `${base}/${id}`, { method: 'DELETE' }) } catch (e) { if (!(e instanceof CalendarError && (e.status === 404 || e.status === 410))) throw e } })
  return { created: plan.create.length, updated: plan.update.length, removed: plan.remove.length }
}
