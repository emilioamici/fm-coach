import { describe, expect, it } from 'vitest'
import { blankSession, newAthlete, newDb, upsertSession } from './db'
import { searchSessions } from './search'

describe('ricerca negli allenamenti', () => {
  let db = newDb(newAthlete('A'), 'c')
  db = upsertSession(db, { ...blankSession('2027-01-05', 'coach'), title: 'Agilità e footwork', blocks: [{ id: 'b1', phase: 'main', title: 'Spider drill', notes: 'tempo sul campo' }] }, 'c')
  db = upsertSession(db, { ...blankSession('2027-01-12', 'coach'), title: 'Servizio', coachNotes: 'Lavoro sul servizio kick' }, 'c')
  const plans = [{ sourceId: 'x', plan: 'A', db }]
  it('senza accenti e maiuscole', () => { expect(searchSessions(plans, 'AGILITA').map((h) => h.s.title)).toEqual(['Agilità e footwork']) })
  it('negli esercizi, con il pezzo di testo', () => {
    const [h] = searchSessions(plans, 'spider')
    expect(h.where).toBe('block'); expect(h.snippet).toMatch(/Spider drill/)
  })
  it('tutte le parole, i più recenti prima', () => {
    expect(searchSessions(plans, 'servizio kick')).toHaveLength(1)
    expect(searchSessions(plans, 'servizio spider')).toHaveLength(0)
    expect(searchSessions(plans, 'a')).toHaveLength(0)
  })
})
