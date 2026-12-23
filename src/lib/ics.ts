import { t } from '../i18n'
import type { TrainingPlanDatabase } from '../types'
import { addDays } from './dates'
import { DISCIPLINES } from './disciplines'
import { sessionText } from './sessionText'

/**
 * Calendario (.ics) del piano: un evento «tutto il giorno» per ogni allenamento, aperto da qualsiasi app di calendario.
 * Ogni evento ha un promemoria alle 08:00 del giorno (le app di calendario lo mostrano come notifica).
 */
export const REMINDER_HOUR = 8

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
/** Righe oltre 75 caratteri vanno spezzate (RFC 5545), con uno spazio all'inizio della continuazione. */
const fold = (line: string): string => {
  const out: string[] = []
  let rest = line
  while (rest.length > 74) { out.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74) }
  out.push(rest)
  return out.join('\r\n')
}
const ymd = (iso: string) => iso.replace(/-/g, '')
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')

export const buildIcs = (db: TrainingPlanDatabase, range: { from?: string; to?: string } = {}, now = new Date()): string => {
  const list = db.sessions
    .filter((s) => (!range.from || s.date >= range.from) && (!range.to || s.date <= range.to))
    .sort((a, b) => a.date.localeCompare(b.date))
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FM Coach//fm-coach.it//IT', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${esc(`FM Coach · ${db.athlete.name}`)}`]
  for (const s of list) {
    const label = t((DISCIPLINES[s.discipline] ?? DISCIPLINES.other).label)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@fm-coach.it`, // identificativo, non un indirizzo: se cambia, chi reimporta il calendario si ritrova gli eventi doppi
      `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${ymd(s.date)}`,
      `DTEND;VALUE=DATE:${ymd(addDays(s.date, 1))}`,
      `SUMMARY:${esc(`${s.title || t('Senza titolo')} (${label})`)}`,
      `DESCRIPTION:${esc(sessionText(s, db.athlete.name).replace(/[*_]/g, ''))}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(s.title || t('Allenamento'))}`, `TRIGGER;RELATED=START:PT${REMINDER_HOUR}H`, 'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
