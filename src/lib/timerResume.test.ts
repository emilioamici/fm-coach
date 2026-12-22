import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearTimerSnapshot, loadTimerSnapshot, saveTimerSnapshot, TIMER_RESUME_MAX_AGE, type TimerSnapshot } from './timerResume'

const snap = (o: Partial<TimerSnapshot> = {}): TimerSnapshot => ({ sessionId: 's1', blockIds: null, idx: 2, remaining: 12000, elapsed: 90000, savedAt: 1_000_000, ...o })

describe('timerResume', () => {
  beforeEach(() => {
    const m = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) } })
  })
  it('salva e rilegge lo stato', () => {
    saveTimerSnapshot(snap({ blockIds: ['a', 'b'] }))
    expect(loadTimerSnapshot(1_000_500)).toEqual(snap({ blockIds: ['a', 'b'] }))
  })
  it('dopo clear non c’è nulla', () => {
    saveTimerSnapshot(snap()); clearTimerSnapshot()
    expect(loadTimerSnapshot(1_000_500)).toBeNull()
  })
  it('scade dopo 12 ore', () => {
    saveTimerSnapshot(snap())
    expect(loadTimerSnapshot(1_000_000 + TIMER_RESUME_MAX_AGE + 1)).toBeNull()
    expect(localStorage.getItem('trainer:timerRun')).toBeNull()
  })
  it('scarta dati corrotti', () => {
    localStorage.setItem('trainer:timerRun', '{"sessionId":1}')
    expect(loadTimerSnapshot()).toBeNull()
    localStorage.setItem('trainer:timerRun', 'non json')
    expect(loadTimerSnapshot()).toBeNull()
  })
})
