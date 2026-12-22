import { t } from '../i18n'
import type { WorkoutSession } from '../types'
import { addDays } from './dates'

/** Controlli sul file da importare, mostrati PRIMA di unirlo al piano: non bloccano l'import, avvisano soltanto. */
export interface ImportReport {
  count: number
  from: string
  to: string
  warnings: string[]
}

const MAX_SHOWN = 4

export const checkImport = (sessions: WorkoutSession[], existing: WorkoutSession[], today: string, skipped = 0): ImportReport => {
  const warnings: string[] = []
  const label = (s: WorkoutSession) => `${s.title || t('Senza titolo')} (${s.date})`
  const list = (items: string[]) => items.slice(0, MAX_SHOWN).join(', ') + (items.length > MAX_SHOWN ? '…' : '')

  if (skipped > 0) warnings.push(skipped === 1 ? t('1 voce del file non è valida e verrà ignorata.') : t('{n} voci del file non sono valide e verranno ignorate.', { n: skipped }))

  const empty = sessions.filter((s) => s.blocks.length === 0)
  if (empty.length) warnings.push(t('Senza esercizi: {list}', { list: list(empty.map(label)) }))

  // esercizi senza nessun parametro (serie, ripetizioni, durata, distanza, carico, note)
  const bare = sessions.flatMap((s) => s.blocks.filter((b) => b.title.trim() && !b.sets && !b.reps && !b.duration && !b.distance && !b.load && !b.notes).map((b) => `${b.title.trim()} (${s.date})`))
  if (bare.length) warnings.push(t('Esercizi senza serie, ripetizioni o durata: {list}', { list: list(bare) }))

  const seen = new Map<string, number>()
  for (const s of sessions) { const k = `${s.date}|${s.title.trim().toLowerCase()}`; seen.set(k, (seen.get(k) ?? 0) + 1) }
  const dup = sessions.filter((s, i) => (seen.get(`${s.date}|${s.title.trim().toLowerCase()}`) ?? 0) > 1 && sessions.findIndex((x) => x.date === s.date && x.title.trim().toLowerCase() === s.title.trim().toLowerCase()) === i)
  if (dup.length) warnings.push(t('Doppioni nel file: {list}', { list: list(dup.map(label)) }))

  const known = new Set(existing.map((s) => `${s.date}|${s.title.trim().toLowerCase()}`))
  const already = sessions.filter((s) => known.has(`${s.date}|${s.title.trim().toLowerCase()}`))
  if (already.length) warnings.push(t('Già presenti nel piano: {list}', { list: list(already.map(label)) }))

  const far = sessions.filter((s) => s.date < addDays(today, -366) || s.date > addDays(today, 366))
  if (far.length) warnings.push(t('Date lontane da oggi (oltre un anno): {list}', { list: list(far.map(label)) }))

  const dates = sessions.map((s) => s.date).sort()
  return { count: sessions.length, from: dates[0] ?? '', to: dates[dates.length - 1] ?? '', warnings }
}
