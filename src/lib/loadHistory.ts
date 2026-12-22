import type { Measurement, StrengthSheet, WorkoutSession } from '../types'
import { CUSTOM_METRIC, groupSeries, type Series } from './measurements'
import { timerBlocksOf } from './disciplines'

/**
 * Storico dei carichi: si ricava dagli allenamenti già nel piano: prima i carichi effettivi scritti dall'atleta nel feedback (`feedback.loads`),
 * altrimenti il campo `load` dei blocchi (testo libero come «Manubri 12 kg»). Così i dati esistenti e quelli su Drive restano validi.
 * Contano solo gli allenamenti svolti (completati o parziali) e i carichi in kg.
 */
export interface LoadPoint { date: string; kg: number; load: string }
export type LoadHistory = Map<string, LoadPoint[]>

const KG = /(\d+(?:[.,]\d+)?)\s*kg\b/i

/** Kg scritti nel carico libero («Bilanciere con 45 kg», «12,5kg»): null se non ce ne sono (es. «Elastico rosso»). */
export const parseKg = (load: string | undefined): number | null => {
  const m = KG.exec(load ?? '')
  if (!m) return null
  const v = Number(m[1].replace(',', '.'))
  return Number.isFinite(v) && v > 0 ? v : null
}

export const exerciseKey = (title: string): string => title.trim().toLowerCase().replace(/\s+/g, ' ')

export const buildLoadHistory = (sessions: WorkoutSession[], sheets: StrengthSheet[] | undefined): LoadHistory => {
  const byKey = new Map<string, Map<string, LoadPoint>>()
  for (const s of sessions) {
    if (s.status !== 'done' && s.status !== 'partial') continue
    for (const b of timerBlocksOf(s, sheets)) {
      const key = exerciseKey(b.title ?? '')
      // il carico davvero usato (scritto dall'atleta nel feedback) vale più di quello previsto dalla scheda
      const real = s.feedback?.loads?.[key]
      const kg = typeof real === 'number' && real > 0 ? real : parseKg(b.load)
      if (kg === null || !key) continue
      const days = byKey.get(key) ?? new Map<string, LoadPoint>()
      const prev = days.get(s.date)
      if (!prev || kg > prev.kg) days.set(s.date, { date: s.date, kg, load: typeof real === 'number' && real > 0 ? `${real} kg` : (b.load ?? '').trim() })
      byKey.set(key, days)
    }
  }
  const out: LoadHistory = new Map()
  for (const [k, days] of byKey) out.set(k, [...days.values()].sort((a, b) => a.date.localeCompare(b.date)))
  return out
}

/** L'ultima volta svolta prima di `beforeDate` (esclusa): null se l'esercizio non è mai stato fatto con un carico in kg. */
export const lastLoad = (h: LoadHistory, title: string, beforeDate: string): LoadPoint | null => {
  const pts = (h.get(exerciseKey(title)) ?? []).filter((p) => p.date < beforeDate)
  return pts.length ? pts[pts.length - 1] : null
}

/** Serie per il grafico (riusa i tipi delle misurazioni). */
export const loadSeries = (h: LoadHistory, title: string): Series | null => {
  const ms: Measurement[] = (h.get(exerciseKey(title)) ?? []).map((p) => ({ id: `${p.date}-${p.kg}`, date: p.date, metric: CUSTOM_METRIC, label: title.trim(), unit: 'kg', value: p.kg, updatedAt: p.date }))
  return groupSeries(ms)[0] ?? null
}
