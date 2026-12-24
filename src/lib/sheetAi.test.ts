import { describe, expect, it } from 'vitest'
import type { WorkoutBlock } from '../types'
import { applyAiOps, blocksForAi, diffBlocks } from './sheetAi'
import { encodeWav, toBase64 } from './voice'

const S: WorkoutBlock[] = [
  { id: 'a', phase: 'warmup', title: 'Bici', duration: '5’' },
  { id: 'b', phase: 'main', title: 'Squat', sets: '3', reps: '10', load: '60 kg', notes: 'Attento al ginocchio di Luca' },
  { id: 'c', phase: 'main', title: 'Panca', sets: '3', reps: '8', supersetId: 'x' },
  { id: 'd', phase: 'main', title: 'Rematore', sets: '3', reps: '8', supersetId: 'x' },
  { id: 'e', phase: 'main', title: 'Plank' },
]
const titles = (b: WorkoutBlock[]) => b.map((x) => x.title)

describe('schede con l’IA: cosa parte', () => {
  it('niente note né id, solo il segno che una nota c’è', () => {
    const out = blocksForAi(S)
    expect(JSON.stringify(out)).not.toMatch(/Luca|ginocchio|"id"/)
    expect(out[1]).toEqual({ phase: 'main', title: 'Squat', sets: '3', reps: '10', load: '60 kg', hasNotes: true })
    expect(out[2].superset).toBe('A')
  })
})

describe('schede con l’IA: operazioni', () => {
  it('modifica solo i campi nominati e conserva id e originale', () => {
    const copy = structuredClone(S)
    const out = applyAiOps(S, [{ op: 'edit', ref: 2, set: { sets: 4, load: null } }])
    expect(out[1]).toEqual({ ...S[1], sets: '4', load: undefined })
    expect(out.filter((_, i) => i !== 1)).toEqual(S.filter((_, i) => i !== 1))
    expect(S).toEqual(copy)
  })
  it('una nota nuova si aggiunge a quella che il modello non vede; null la toglie', () => {
    expect(applyAiOps(S, [{ op: 'edit', ref: 2, set: { notes: 'Scendi piano' } }])[1].notes).toBe('Attento al ginocchio di Luca\nScendi piano')
    expect(applyAiOps(S, [{ op: 'edit', ref: 2, set: { notes: null } }])[1].notes).toBeUndefined()
  })
  it('aggiunte nello stesso punto restano in ordine, con la fase del vicino; i ref restano quelli di partenza', () => {
    const out = applyAiOps(S, [
      { op: 'remove', ref: 5 }, { op: 'add', after: 1, set: { title: 'Mobilità' } }, { op: 'add', after: 1, set: { title: 'Skip' } },
      { op: 'add', set: { title: 'Affondi', phase: 'main' } }, { op: 'add', after: 0, set: { title: 'Corda', phase: 'warmup' } }, { op: 'edit', ref: 2, set: { title: 'Front squat' } },
    ])
    expect(titles(out)).toEqual(['Corda', 'Bici', 'Mobilità', 'Skip', 'Front squat', 'Panca', 'Rematore', 'Affondi'])
    expect(out[2].phase).toBe('warmup')
  })
  it('spostare e creare un superset: gli esercizi finiscono vicini', () => {
    expect(titles(applyAiOps(S, [{ op: 'move', ref: 5, after: 1 }]))).toEqual(['Bici', 'Plank', 'Squat', 'Panca', 'Rematore'])
    const out = applyAiOps(S, [{ op: 'edit', ref: 2, set: { superset: 'B' } }, { op: 'edit', ref: 5, set: { superset: 'B' } }])
    expect(titles(out)).toEqual(['Bici', 'Squat', 'Plank', 'Panca', 'Rematore'])
    expect(out[1].supersetId).toBe(out[2].supersetId)
    expect(out[3].supersetId).toBe('x')
  })
  it('ciò che non si riconosce non cambia nulla', () => {
    for (const bad of [null, 'x', {}, [null, 3, {}, { op: 'drop' }, { op: 'remove', ref: 99 }, { op: 'edit', ref: 2 }, { op: 'edit', ref: 2, set: { id: 'z', title: '', phase: 'altro' } }, { op: 'add', set: {} }, { op: 'move', ref: 2, after: 2 }, { op: 'move', ref: 2, after: 77 }]]) expect(applyAiOps(S, bad)).toEqual(S)
  })
})

describe('schede con l’IA: prima e dopo', () => {
  it('elenca solo ciò che cambia', () => {
    expect(diffBlocks(S, S)).toEqual([])
    const out = diffBlocks(S, applyAiOps(S, [{ op: 'edit', ref: 2, set: { reps: '8' } }, { op: 'remove', ref: 1 }, { op: 'add', set: { title: 'Crunch' } }]))
    expect(out.map((c) => [c.kind, c.block.title])).toEqual([['changed', 'Squat'], ['added', 'Crunch'], ['removed', 'Bici']])
    expect(out[0]).toMatchObject({ moved: false, fields: [{ field: 'reps', from: '10', to: '8' }] })
  })
  it('segna come spostato solo l’esercizio che si muove; togliere un superset si vede su entrambi', () => {
    expect(diffBlocks(S, applyAiOps(S, [{ op: 'move', ref: 5, after: 1 }])).map((c) => c.block.title)).toEqual(['Plank'])
    expect(diffBlocks(S, applyAiOps(S, [{ op: 'edit', ref: 4, set: { superset: null } }])).map((c) => c.block.title)).toEqual(['Panca', 'Rematore'])
  })
})

it('voce: WAV mono a 16 kHz e 16 bit', () => {
  const w = encodeWav(new Float32Array([0, 1, -1, 2]))
  const v = new DataView(w.buffer)
  expect(String.fromCharCode(...w.slice(0, 4), ...w.slice(8, 12))).toBe('RIFFWAVE')
  expect([v.getUint16(22, true), v.getUint32(24, true), v.getUint16(34, true), v.getUint32(40, true)]).toEqual([1, 16000, 16, 8])
  expect([v.getInt16(46, true), v.getInt16(48, true), v.getInt16(50, true)]).toEqual([32767, -32767, 32767])
  expect(atob(toBase64(new Uint8Array(100_000).fill(65)))).toBe('A'.repeat(100_000))
})
