import { describe, expect, it } from 'vitest'
import { checkImport } from './importCheck'
import { blankSession } from './db'
import type { WorkoutBlock, WorkoutSession } from '../types'

const blk = (title: string, extra: Partial<WorkoutBlock> = {}): WorkoutBlock => ({ id: title, phase: 'main', title, ...extra })
const ses = (date: string, title: string, blocks: WorkoutBlock[]): WorkoutSession => ({ ...blankSession(date, 'coach'), id: date + title, title, blocks })

describe('controllo prima dell’import', () => {
  it('file pulito: nessun avviso, con intervallo di date', () => {
    const r = checkImport([ses('2026-12-23', 'A', [blk('Squat', { sets: '3', reps: '8' })]), ses('2026-12-25', 'B', [blk('Corsa', { duration: "30'" })])], [], '2026-12-22')
    expect(r).toMatchObject({ count: 2, from: '2026-12-23', to: '2026-12-25', warnings: [] })
  })
  it('segnala sessioni vuote, esercizi senza parametri, doppioni, già presenti e date lontane', () => {
    const file = [ses('2026-12-23', 'A', []), ses('2026-12-24', 'B', [blk('Squat')]), ses('2026-12-24', 'b', [blk('Squat', { sets: '3' })]), ses('2026-12-26', 'C', [blk('Plank', { duration: "1'" })]), ses('2030-01-01', 'D', [blk('X', { sets: '1' })])]
    const r = checkImport(file, [ses('2026-12-26', 'c', [])], '2026-12-22', 2)
    const all = r.warnings.join('\n')
    expect(r.warnings).toHaveLength(6)
    for (const w of ['A (2026-12-23)', 'Squat (2026-12-24)', 'B (2026-12-24)', 'C (2026-12-26)', 'D (2030-01-01)']) expect(all).toContain(w)
  })
})
