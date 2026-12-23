import { getSession, health, workerPost } from './workerService'

/**
 * Delega del coach (vedi worker/src/delegate.ts): il coach indica le email dei delegati; un delegato, dalle impostazioni,
 * tocca «Impersona Coach» e da lì l'app usa l'accesso del coach (stessi atleti, stesso registro) finché non esce.
 * Serve il Worker con il ponte e l'accesso persistente (il coach lo affida al Worker, il delegato chiede il token).
 */
const KEY = 'trainer:impersonate'

/** Email del coach che stiamo impersonando, o null. */
export const impersonatedCoach = (): string | null => { try { return localStorage.getItem(KEY) || null } catch { return null } }
export const setImpersonatedCoach = (coach: string | null) => { try { coach ? localStorage.setItem(KEY, coach) : localStorage.removeItem(KEY) } catch { /* ignora */ } }

export const delegationAvailable = async (): Promise<boolean> => !!(await health())?.bridge && !!getSession()

/** Coach: imposta i delegati (lista vuota = nessuno). Lancia l'errore del server. */
export const setDelegates = async (token: string, emails: string[]): Promise<string[]> => {
  const session = getSession()
  const r = await workerPost<{ delegates: string[] }>('/delegate/set', token, { session, emails })
  return r.delegates
}
export const listDelegates = async (token: string): Promise<string[]> => {
  try { const r = await workerPost<{ delegates?: string[] }>('/delegate/list', token, {}); return Array.isArray(r.delegates) ? r.delegates : [] } catch { return [] }
}
/** Delegato: i coach che lo hanno delegato. */
export const myCoaches = async (token: string): Promise<string[]> => {
  if (!(await health())?.bridge) return []
  try { const r = await workerPost<{ coaches?: string[] }>('/delegate/mine', token, {}); return Array.isArray(r.coaches) ? r.coaches : [] } catch { return [] }
}
/** Delegato: token d'accesso del coach (1 ora). */
export const coachToken = (token: string, coach: string) => workerPost<{ access_token: string; expires_in: number; email: string }>('/delegate/token', token, { coach })
