import { describe, expect, it } from 'vitest'
import { desiredEvents, eventHash, eventId, planSync } from './calendarSync'
import { blankSession } from './db'
import type { TrainingPlanDatabase } from '../types'

const mk = (sessions: ReturnType<typeof blankSession>[], slots?: { id: string; day: string; startTime: string; endTime: string }[]) =>
  ({ athlete: { name: 'Gruppo A', scheduleSlots: slots }, sessions } as unknown as TrainingPlanDatabase)
const s = (id: string, date: string, extra = {}) => ({ ...blankSession(date, 'coach'), id, title: 'Campo', ...extra })

describe('lezioni → eventi del calendario', () => {
  it('senza orario è un evento tutto il giorno', () => {
    const m = desiredEvents([{ id: 'athlete:1', db: mk([s('a', '2026-12-24')]) }], '2026-12-23', 'Europe/Rome')
    expect(m.get('athlete:1:a')?.start).toEqual({ date: '2026-12-24' })
    expect(m.get('athlete:1:a')?.end).toEqual({ date: '2026-12-25' })
    expect(m.get('athlete:1:a')?.summary).toContain('Gruppo A')
  })
  it('con uno slot nello stesso giorno della settimana usa l’orario', () => {
    // 24/12/2026 è giovedì
    const db = mk([s('a', '2026-12-24')], [{ id: 'x', day: 'Giovedì', startTime: '15:30', endTime: '17:00' }])
    const e = desiredEvents([{ id: 'p', db }], '2026-12-23', 'Europe/Rome').get('p:a')!
    expect(e.start).toEqual({ dateTime: '2026-12-24T15:30:00', timeZone: 'Europe/Rome' })
    expect(e.end).toEqual({ dateTime: '2026-12-24T17:00:00', timeZone: 'Europe/Rome' })
  })
  it('salta le lezioni annullate e quelle passate da più di una settimana', () => {
    const db = mk([s('a', '2026-12-24', { status: 'skipped' }), s('b', '2026-12-01'), s('c', '2026-12-20')])
    expect([...desiredEvents([{ id: 'p', db }], '2026-12-23', 'UTC').keys()]).toEqual(['p:c'])
  })
  it('id evento stabile e ammesso da Google; impronta cambia col contenuto', async () => {
    const a = await eventId('p:a')
    expect(a).toBe(await eventId('p:a'))
    expect(a).toMatch(/^fmc[0-9a-f]{40}$/)
    const e = desiredEvents([{ id: 'p', db: mk([s('a', '2026-12-24')]) }], '2026-12-23', 'UTC').get('p:a')!
    expect(eventHash(e)).not.toBe(eventHash({ ...e, summary: 'altro' }))
  })
  it('piano: crea, aggiorna, toglie', () => {
    const p = planSync(new Map([['n', 'h1'], ['u', 'h2'], ['k', 'h3']]), [{ id: 'u', hash: 'old' }, { id: 'k', hash: 'h3' }, { id: 'gone', hash: 'x' }])
    expect(p).toEqual({ create: ['n'], update: ['u'], remove: ['gone'] })
  })
})
