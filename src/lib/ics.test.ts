import { describe, expect, it } from 'vitest'
import { buildIcs } from './ics'
import { blankSession } from './db'
import type { TrainingPlanDatabase } from '../types'

const db = (sessions: ReturnType<typeof blankSession>[]) => ({ athlete: { name: 'Mario, Rossi' }, sessions } as unknown as TrainingPlanDatabase)
const s1 = { ...blankSession('2026-12-24', 'coach'), id: 'a1', title: 'Gambe; core' }
const s2 = { ...blankSession('2027-01-02', 'coach'), id: 'a2', title: 'Corsa' }

describe('calendario .ics', () => {
  it('un evento tutto-il-giorno per allenamento, con promemoria e testi protetti', () => {
    const out = buildIcs(db([s2, s1]), {}, new Date('2026-12-22T10:00:00Z'))
    expect(out.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(out.match(/BEGIN:VEVENT/g)).toHaveLength(2)
    expect(out.indexOf('UID:a1@')).toBeLessThan(out.indexOf('UID:a2@')) // in ordine di data
    expect(out).toContain('DTSTART;VALUE=DATE:20261224')
    expect(out).toContain('DTEND;VALUE=DATE:20261225')
    expect(out).toContain('DTSTAMP:20261222T100000Z')
    expect(out).toContain('Gambe\\; core')
    expect(out).toContain('Mario\\, Rossi')
    expect(out).toContain('TRIGGER;RELATED=START:PT8H')
  })
  it('rispetta l’intervallo di date e non supera i 75 caratteri per riga', () => {
    const out = buildIcs(db([s1, { ...s2, title: 'x'.repeat(300) }]), { from: '2027-01-01', to: '2027-01-31' })
    expect(out.match(/BEGIN:VEVENT/g)).toHaveLength(1)
    expect(out.split('\r\n').every((l) => l.length <= 75)).toBe(true)
  })
})
