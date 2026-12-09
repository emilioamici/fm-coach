import type { Makeup, TrainingPlanDatabase, WorkoutSession } from '../types'

/** Un gruppo del coach con il suo piano. */
export interface GroupPlan { id: string; name: string; db: TrainingPlanDatabase }

/** Sessioni in cui si è fatto l'appello (almeno un presente), fino a oggi e non saltate. */
export const recorded = (ss: WorkoutSession[], today: string) => ss.filter((s) => s.date <= today && s.status !== 'skipped' && (s.attendance?.length ?? 0) > 0)

/** Lezioni perse da un allievo nel suo gruppo (solo dove è stato fatto l'appello). */
export const absencesOf = (db: TrainingPlanDatabase, name: string, today: string) => {
  const rec = recorded(db.sessions, today)
  // si conta dalla prima presenza: le lezioni prima che l'allievo entrasse nel gruppo non sono assenze
  const first = rec.filter((s) => s.attendance!.includes(name)).map((s) => s.date).sort()[0]
  return first ? rec.filter((s) => s.date >= first && !s.attendance!.includes(name)).length : 0
}

/** Recuperi fatti dall'allievo (di casa nel gruppo `from`) in qualsiasi gruppo. */
export const makeupsDone = (groups: GroupPlan[], name: string, from: string, today?: string) =>
  groups.reduce((n, g) => n + g.db.sessions.filter((s) => (!today || s.date <= today) && s.makeups?.some((m) => m.name === name && m.from === from)).length, 0)

/** Lezioni ancora da recuperare (mai sotto zero). */
export const owedOf = (groups: GroupPlan[], home: GroupPlan, name: string, today: string) =>
  Math.max(0, absencesOf(home.db, name, today) - makeupsDone(groups, name, home.id))

/** Chi può recuperare in un gruppo: gli allievi degli altri gruppi, prima chi ha lezioni da recuperare. */
export const makeupCandidates = (groups: GroupPlan[], currentId: string, today: string): (Makeup & { group: string; owed: number })[] =>
  groups.filter((g) => g.id !== currentId).flatMap((g) => (g.db.athlete.members ?? []).map((name) => ({ name, from: g.id, group: g.name, owed: owedOf(groups, g, name, today) })))
    .sort((a, b) => b.owed - a.owed || a.name.localeCompare(b.name))

/** Presenze di un allievo in un mese: nel suo gruppo più i recuperi fatti altrove. */
export const monthPresences = (groups: GroupPlan[], home: GroupPlan, name: string, month: string) => {
  const m = month.slice(0, 7)
  const own = home.db.sessions.filter((s) => s.date.startsWith(m) && s.attendance?.includes(name)).length
  const mk = groups.reduce((n, g) => n + g.db.sessions.filter((s) => s.date.startsWith(m) && s.makeups?.some((x) => x.name === name && x.from === home.id)).length, 0)
  return { own, makeups: mk, total: own + mk }
}
