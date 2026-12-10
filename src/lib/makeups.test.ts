import { describe, expect, it } from 'vitest'
import { blankSession, newAthlete, newDb, parseSession, mergeSession, duplicateSession, setMakeups, upsertSession } from './db'
import { absencesOf, makeupCandidates, makeupsDone, monthPresences, owedOf, type GroupPlan } from './makeups'

const group = (id: string, name: string, members: string[]): GroupPlan => ({ id, name, db: newDb(newAthlete(name, '', null, null, 'group', members), 'c') })
const add = (g: GroupPlan, date: string, attendance: string[], makeups: { name: string; from: string }[] = []) => {
  const s = { ...blankSession(date, 'coach'), title: 'x', status: 'done' as const, attendance, ...(makeups.length ? { makeups } : {}) }
  g.db = upsertSession(g.db, s, 'c')
  return s
}

describe('recuperi tra gruppi', () => {
  it('assenze solo dove c’è l’appello, recuperi altrove, saldo mai negativo', () => {
    const a = group('A', 'Gruppo A', ['Luca', 'Sara']); const b = group('B', 'Gruppo B', ['Teo'])
    add(a, '2026-12-28', ['Sara']) // prima che Luca entrasse: non è un'assenza
    add(a, '2027-01-02', ['Luca', 'Sara']); add(a, '2027-01-04', ['Sara']); add(a, '2027-01-11', ['Sara']); add(a, '2027-01-18', []) // senza appello: non conta
    add(b, '2027-01-07', ['Teo'], [{ name: 'Luca', from: 'A' }])
    const gs = [a, b]
    expect(absencesOf(a.db, 'Luca', '2027-02-01')).toBe(2)
    expect(makeupsDone(gs, 'Luca', 'A')).toBe(1)
    expect(owedOf(gs, a, 'Luca', '2027-02-01')).toBe(1)
    expect(owedOf(gs, a, 'Sara', '2027-02-01')).toBe(0)
    const c = makeupCandidates(gs, 'B', '2027-02-01')
    expect(c[0]).toMatchObject({ name: 'Luca', from: 'A', owed: 1 })
    expect(monthPresences(gs, a, 'Luca', '2027-01-01')).toEqual({ own: 1, makeups: 1, total: 2 })
    expect(absencesOf(a.db, 'Mai', '2027-02-01')).toBe(0)
    expect(monthPresences(gs, a, 'Sara', '2027-01-01').total).toBe(3)
  })
  it('parse, merge (parte piano) e duplicazione senza presenze', () => {
    const g = group('A', 'A', ['Luca'])
    const s = add(g, '2027-01-04', ['Luca'])
    const withMk = setMakeups(g.db, s.id, [{ name: 'Teo', from: 'B' }], 'c').sessions[0]
    expect(parseSession(JSON.parse(JSON.stringify(withMk)))?.makeups).toEqual([{ name: 'Teo', from: 'B' }])
    expect(parseSession({ ...withMk, makeups: [{ name: '' }, 3] })?.makeups).toBeUndefined()
    expect(mergeSession(withMk, { ...s, planUpdatedAt: '2000' }).makeups).toHaveLength(1)
    const dup = duplicateSession(withMk, '2027-01-11')
    expect(dup.makeups).toBeUndefined(); expect(dup.attendance).toBeUndefined()
  })
})
