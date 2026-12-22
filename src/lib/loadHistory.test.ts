import { describe, expect, it } from 'vitest'
import { buildLoadHistory, lastLoad, loadSeries, parseKg } from './loadHistory'
import type { WorkoutBlock, WorkoutSession } from '../types'

const blk = (title: string, load?: string): WorkoutBlock => ({ id: title + load, phase: 'main', title, load })
const ses = (date: string, status: WorkoutSession['status'], blocks: WorkoutBlock[]): WorkoutSession => ({
  id: date, date, title: 't', discipline: 'strength', blocks, coachNotes: '', createdBy: 'coach', planUpdatedAt: '', status, feedback: null, logUpdatedAt: '', updatedAt: '',
})

describe('storico dei carichi', () => {
  it('estrae i kg dal testo libero', () => {
    expect(parseKg('Manubri 12 kg')).toBe(12)
    expect(parseKg('Bilanciere con 42,5kg')).toBe(42.5)
    expect(parseKg('Elastico rosso')).toBeNull()
    expect(parseKg(undefined)).toBeNull()
  })
  it('conta solo gli allenamenti svolti e ignora maiuscole e carichi senza kg', () => {
    const h = buildLoadHistory([
      ses('2026-01-01', 'done', [blk('Back Squat', 'Bilanciere 40 kg'), blk('Pallof', 'Elastico')]),
      ses('2026-01-08', 'planned', [blk('Back squat', '50 kg')]),
      ses('2026-01-15', 'partial', [blk(' back  squat ', '45 kg')]),
    ], undefined)
    expect(h.get('back squat')!.map((p) => p.kg)).toEqual([40, 45])
    expect(h.has('pallof')).toBe(false)
  })
  it('ultima volta prima di una data, escludendo quel giorno', () => {
    const h = buildLoadHistory([ses('2026-01-01', 'done', [blk('Squat', '40 kg')]), ses('2026-01-15', 'done', [blk('Squat', '45 kg')])], undefined)
    expect(lastLoad(h, 'squat', '2026-01-15')!.kg).toBe(40)
    expect(lastLoad(h, 'squat', '2026-02-01')!.kg).toBe(45)
    expect(lastLoad(h, 'squat', '2026-01-01')).toBeNull()
    expect(lastLoad(h, 'stacco', '2026-02-01')).toBeNull()
  })
  it('serie per il grafico', () => {
    const h = buildLoadHistory([ses('2026-01-01', 'done', [blk('Squat', '40 kg')]), ses('2026-01-15', 'done', [blk('Squat', '45 kg')])], undefined)
    const s = loadSeries(h, 'Squat')!
    expect(s.points.length).toBe(2); expect(s.delta).toBe(5); expect(s.unit).toBe('kg')
  })
  it('il carico effettivo del feedback vale più di quello della scheda', () => {
    const a = ses('2026-01-01', 'done', [blk('Squat', '40 kg')])
    a.feedback = { loads: { squat: 37.5 }, loggedAt: '' }
    const h = buildLoadHistory([a, ses('2026-01-15', 'done', [blk('Squat', '45 kg')])], undefined)
    expect(h.get('squat')!.map((p) => p.kg)).toEqual([37.5, 45])
    expect(lastLoad(h, 'squat', '2026-01-15')!.load).toBe('37.5 kg')
  })
})
