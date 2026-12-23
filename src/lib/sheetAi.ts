/**
 * Modifica di una scheda con l'IA: cosa si manda, come si applicano le operazioni proposte e il «prima e dopo».
 * Le operazioni arrivano da un modello: qui si accetta solo ciò che si riconosce, il resto si ignora.
 */
import type { WorkoutBlock } from '../types'
import { PHASE_ORDER } from './disciplines'
import { uid } from './ids'
import { groupBlocks } from './timer'

export const MAX_AI_BLOCKS = 60
const TEXT_FIELDS = ['sets', 'reps', 'load', 'rest', 'duration', 'distance', 'pace', 'zone', 'equipment'] as const
type TextField = (typeof TEXT_FIELDS)[number]
export type ChangeField = 'title' | 'phase' | TextField | 'superset' | 'notes'

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const isPhase = (v: unknown): v is WorkoutBlock['phase'] => (PHASE_ORDER as unknown[]).includes(v)
const text = (v: unknown, max: number): string => (typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, max) : '')

/** Superset davvero visibili (almeno due esercizi vicini nella stessa fase): id del blocco → id del superset. */
const supersets = (blocks: WorkoutBlock[]): Map<string, string> =>
  new Map(PHASE_ORDER.flatMap((ph) => groupBlocks(blocks.filter((b) => b.phase === ph))).filter((g) => g.length > 1).flatMap((g) => g.map((b) => [b.id, g[0].supersetId!] as [string, string])))
const letters = (blocks: WorkoutBlock[]): Map<string, string> =>
  new Map([...new Set(supersets(blocks).values())].map((id, i) => [id, String.fromCharCode(65 + (i % 26))]))

/** Gli esercizi per il modello. Le note non partono: possono parlare dell'atleta. */
export const blocksForAi = (blocks: WorkoutBlock[]) => {
  const ss = supersets(blocks), names = letters(blocks)
  return blocks.map((b) => ({
    phase: b.phase, title: b.title,
    ...Object.fromEntries(TEXT_FIELDS.flatMap((f) => (b[f] ? [[f, b[f]]] : []))),
    ...(ss.has(b.id) ? { superset: names.get(ss.get(b.id)!) } : {}),
    ...(b.notes ? { hasNotes: true } : {}),
  }))
}

/** Applica le operazioni (i `ref` sono le posizioni, da 1, in `blocks`). Non modifica `blocks`. */
export const applyAiOps = (blocks: WorkoutBlock[], ops: unknown): WorkoutBlock[] => {
  const idOf = (ref: unknown) => blocks[Number(ref) - 1]?.id
  const ids = new Map([...letters(blocks)].map(([id, letter]) => [letter, id]))
  let out = blocks.map((b) => ({ ...b }))
  const grouped = new Set<string>()
  const last = new Map<string, string>() // dopo quale esercizio inserire: due aggiunte nello stesso punto restano in ordine

  const patch = (b: WorkoutBlock, set: unknown): WorkoutBlock => {
    if (!isObj(set)) return b
    const n = { ...b }
    if (text(set.title, 120)) n.title = text(set.title, 120)
    if (isPhase(set.phase)) n.phase = set.phase
    for (const f of TEXT_FIELDS) if (f in set) n[f] = text(set[f], 80) || undefined
    if ('notes' in set) {
      const note = text(set.notes, 500)
      n.notes = note ? [b.notes, note].filter(Boolean).join('\n') : undefined // il modello non vede la nota esistente: si aggiunge, non si sostituisce
    }
    if ('superset' in set) {
      const letter = text(set.superset, 10).toUpperCase()
      if (letter && !ids.has(letter)) ids.set(letter, uid('ss-'))
      n.supersetId = letter ? ids.get(letter) : undefined
      if (n.supersetId) grouped.add(n.supersetId)
    }
    return n
  }
  const insert = (b: WorkoutBlock, after: unknown) => {
    const key = Number(after) === 0 && after !== null && after !== '' ? 'start' : idOf(after)
    if (!key) { out.push(b); return }
    const at = out.findIndex((x) => x.id === (last.get(key) ?? key))
    if (at < 0 && key !== 'start') out.push(b)
    else out.splice(at + 1, 0, b)
    last.set(key, b.id)
  }

  for (const op of Array.isArray(ops) ? ops : []) {
    if (!isObj(op)) continue
    if (op.op === 'add') {
      if (out.length >= MAX_AI_BLOCKS) continue
      const near = out.find((b) => b.id === idOf(op.after))
      const b = patch({ id: uid('b-'), phase: near?.phase ?? 'main', title: '' }, op.set)
      if (b.title) insert(b, op.after)
      continue
    }
    const id = idOf(op.ref)
    const cur = out.find((b) => b.id === id)
    if (!cur) continue
    if (op.op === 'edit') out = out.map((b) => (b.id === id ? patch(b, op.set) : b))
    else if (op.op === 'remove') out = out.filter((b) => b.id !== id)
    else if (op.op === 'move' && idOf(op.after) !== id && (Number(op.after) === 0 || idOf(op.after))) {
      out = out.filter((b) => b.id !== id)
      const near = out.find((b) => b.id === idOf(op.after))
      insert(near ? { ...cur, phase: near.phase } : cur, op.after)
    }
  }
  // un superset esiste solo tra esercizi vicini: quelli appena creati si raccolgono accanto al primo
  for (const ss of grouped) {
    const first = out.find((b) => b.supersetId === ss)
    if (!first) continue
    const members = out.filter((b) => b.supersetId === ss && b.phase === first.phase)
    out = out.flatMap((b) => (b.id === first.id ? members : members.includes(b) ? [] : [b]))
  }
  return out
}

export interface FieldChange { field: ChangeField; from?: string; to?: string }
export type BlockChange =
  | { kind: 'added' | 'removed'; block: WorkoutBlock }
  | { kind: 'changed'; block: WorkoutBlock; before: WorkoutBlock; moved: boolean; fields: FieldChange[] }

/** Id che mantengono l'ordine tra due elenchi (sottosequenza comune più lunga): gli altri sono stati spostati. */
const steady = (a: string[], b: string[]): Set<string> => {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1])
  const out = new Set<string>()
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { out.add(a[i]); i++; j++ } else if (len[i + 1][j] >= len[i][j + 1]) i++
    else j++
  }
  return out
}

/** Differenze tra due versioni della scheda, nell'ordine in cui si vedono (gli eliminati in fondo). */
export const diffBlocks = (before: WorkoutBlock[], after: WorkoutBlock[]): BlockChange[] => {
  const old = new Map(before.map((b) => [b.id, b]))
  const kept = new Set(after.map((b) => b.id))
  const ssOld = supersets(before), ssNew = supersets(after)
  const names = letters(after), oldNames = letters(before)
  const out: BlockChange[] = []
  for (const ph of PHASE_ORDER) {
    const now = after.filter((b) => b.phase === ph)
    const still = steady(before.filter((b) => b.phase === ph && kept.has(b.id)).map((b) => b.id), now.filter((b) => old.has(b.id)).map((b) => b.id))
    for (const b of now) {
      const was = old.get(b.id)
      if (!was) { out.push({ kind: 'added', block: b }); continue }
      const fields: FieldChange[] = (['title', 'phase', ...TEXT_FIELDS, 'notes'] as const).flatMap((f) => ((was[f] ?? '') === (b[f] ?? '') ? [] : [{ field: f, from: was[f] || undefined, to: b[f] || undefined }]))
      const s0 = ssOld.get(b.id), s1 = ssNew.get(b.id)
      if (s0 !== s1) fields.push({ field: 'superset', from: s0 && oldNames.get(s0), to: s1 && names.get(s1) })
      const moved = was.phase === b.phase && !still.has(b.id)
      if (fields.length || moved) out.push({ kind: 'changed', block: b, before: was, moved, fields })
    }
  }
  return [...out, ...before.filter((b) => !kept.has(b.id)).map((block): BlockChange => ({ kind: 'removed', block }))]
}
