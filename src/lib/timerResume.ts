/**
 * Allenamento in corso: mentre il timer è aperto ne salviamo lo stato nel dispositivo, così se l'app viene chiusa
 * o ricaricata si può riprendere da dove eravamo (in pausa). Lo stato scade dopo 12 ore.
 */
export interface TimerSnapshot {
  sessionId: string
  /** blocchi scelti per il timer; null = tutto l'allenamento */
  blockIds: string[] | null
  idx: number
  /** millisecondi rimasti nel passaggio corrente */
  remaining: number
  /** millisecondi di allenamento già trascorsi */
  elapsed: number
  savedAt: number
}

const KEY = 'trainer:timerRun'
export const TIMER_RESUME_MAX_AGE = 12 * 3600 * 1000

export function saveTimerSnapshot(s: TimerSnapshot): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* spazio finito o storage non disponibile */ }
}

export function clearTimerSnapshot(): void {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}

export function loadTimerSnapshot(now = Date.now()): TimerSnapshot | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Partial<TimerSnapshot>
    const ok = typeof s.sessionId === 'string' && Number.isInteger(s.idx) && (s.idx as number) >= 0
      && Number.isFinite(s.remaining) && Number.isFinite(s.elapsed) && typeof s.savedAt === 'number'
      && (s.blockIds === null || (Array.isArray(s.blockIds) && s.blockIds.every((x) => typeof x === 'string')))
    if (!ok || now - (s.savedAt as number) > TIMER_RESUME_MAX_AGE || (s.savedAt as number) > now + 60000) { clearTimerSnapshot(); return null }
    return s as TimerSnapshot
  } catch { return null }
}
