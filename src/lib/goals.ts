import { T, t } from '../i18n'
import type { Goal, GoalResult, Surface } from '../types'
import { diffDays, fmtDay } from './dates'

export const SURFACE_LABEL: Record<Surface, string> = {
  clay: T('Terra battuta'), hard: T('Cemento'), grass: T('Erba'), carpet: T('Sintetico'), indoor: T('Indoor'),
}
export const RESULT_LABEL: Record<GoalResult, string> = {
  quali: T('Qualificazioni'), r1: T('Primo turno'), r2: T('Secondo turno'), r3: T('Terzo turno'), r16: T('Ottavi'),
  qf: T('Quarti'), sf: T('Semifinale'), f: T('Finale'), w: T('Vincitore'),
}

/** «12–15 mar» oppure «12 mar» se dura un giorno. */
export const goalRange = (g: Goal) => g.startDate === g.endDate
  ? fmtDay(g.startDate, { day: 'numeric', month: 'short' })
  : `${fmtDay(g.startDate, { day: 'numeric', month: 'short' })} – ${fmtDay(g.endDate, { day: 'numeric', month: 'short' })}`
export const goalDays = (g: Goal) => diffDays(g.endDate, g.startDate) + 1
/** «giorno 2 di 4» per un giorno dentro il torneo. */
export const goalDayLabel = (g: Goal, d: string) => goalDays(g) > 1 ? t('giorno {i} di {n}', { i: diffDays(d, g.startDate) + 1, n: goalDays(g) }) : ''
/** Dettagli brevi: categoria · superficie · luogo. */
export const goalDetails = (g: Goal) => [g.category, g.surface ? t(SURFACE_LABEL[g.surface]) : '', g.place].filter(Boolean).join(' · ')
