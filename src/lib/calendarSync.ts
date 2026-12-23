import type { TrainingPlanDatabase, WorkoutSession } from '../types'
import { t } from '../i18n'
import { addDays, fromISODate } from './dates'
import { DISCIPLINES } from './disciplines'
import { WEEK_DAYS } from './branding'

/**
 * Lezioni → eventi del calendario Google «FM Coach» (solo coach, solo piani dei suoi atleti e gruppi).
 * Funzioni pure: il confronto con il calendario vero (creare, aggiornare, togliere) sta in services/calendarService.ts.
 * Una sessione senza orario diventa un evento «tutto il giorno»; se il piano è un gruppo con uno slot settimanale
 * (giorno + orario) che cade nello stesso giorno, l'evento ha quell'orario.
 */
export interface CalEvent {
  summary: string
  description: string
  start: { date: string } | { dateTime: string; timeZone: string }
  end: { date: string } | { dateTime: string; timeZone: string }
}
export interface CalSource { id: string; db: TrainingPlanDatabase }

/** Le lezioni già passate da più di una settimana non si toccano più. */
export const PAST_DAYS = 7
const HHMM = /^([01]?\d|2[0-3]):([0-5]\d)$/
const pad = (s: string) => (s.length === 4 ? '0' + s : s)

const slotFor = (db: TrainingPlanDatabase, date: string) => {
  const day = WEEK_DAYS[(fromISODate(date).getDay() + 6) % 7]
  return (db.athlete.scheduleSlots ?? []).find((s) => (s.day === day || s.day === date) && HHMM.test(s.startTime) && HHMM.test(s.endTime) && pad(s.endTime) > pad(s.startTime))
}

const toEvent = (db: TrainingPlanDatabase, s: WorkoutSession, tz: string): CalEvent => {
  const label = t((DISCIPLINES[s.discipline] ?? DISCIPLINES.other).label)
  const title = s.title || t('Allenamento')
  const summary = `${db.athlete.name} · ${title} (${label})`
  const description = [s.coachNotes?.trim(), t('Creato da FM Coach: le modifiche fatte qui vengono sovrascritte.')].filter(Boolean).join('\n\n')
  const slot = slotFor(db, s.date)
  if (!slot) return { summary, description, start: { date: s.date }, end: { date: addDays(s.date, 1) } }
  return {
    summary, description,
    start: { dateTime: `${s.date}T${pad(slot.startTime)}:00`, timeZone: tz },
    end: { dateTime: `${s.date}T${pad(slot.endTime)}:00`, timeZone: tz },
  }
}

/** Eventi desiderati, per chiave stabile `${piano}:${sessione}`. Le lezioni saltate/annullate non hanno evento. */
export const desiredEvents = (sources: CalSource[], today: string, tz: string): Map<string, CalEvent> => {
  const from = addDays(today, -PAST_DAYS)
  const out = new Map<string, CalEvent>()
  for (const { id, db } of sources) {
    for (const s of db.sessions) {
      if (s.date < from || s.status === 'skipped') continue
      out.set(`${id}:${s.id}`, toEvent(db, s, tz))
    }
  }
  return out
}

/** Identificativo evento stabile (cifre e lettere a-f, ammesse da Google): lo stesso su ogni dispositivo, così non nascono doppioni. */
export const eventId = async (key: string): Promise<string> => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return 'fmc' + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40)
}

/** Impronta del contenuto: se non cambia, l'evento non si riscrive. */
export const eventHash = (e: CalEvent): string => {
  const s = JSON.stringify(e)
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0
  return h.toString(36)
}

export interface Existing { id: string; hash: string }
export interface Plan { create: string[]; update: string[]; remove: string[] }
/** Confronta ciò che serve (id → impronta) con ciò che c'è nel calendario. */
export const planSync = (desired: Map<string, string>, existing: Existing[]): Plan => {
  const have = new Map(existing.map((e) => [e.id, e.hash]))
  const plan: Plan = { create: [], update: [], remove: [] }
  for (const [id, h] of desired) { if (!have.has(id)) plan.create.push(id); else if (have.get(id) !== h) plan.update.push(id) }
  for (const id of have.keys()) if (!desired.has(id)) plan.remove.push(id)
  return plan
}
