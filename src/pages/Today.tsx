import { useEffect, useMemo, useState } from 'react'
import { BatteryLow, CalendarOff, Check, ChevronDown, Plus, Share2, Timer, Trophy } from 'lucide-react'
import { t } from '../i18n'
import { SourcePicker, useActive } from '../components/common'
import { AttendanceBox, BlockList, FeedbackSummary, SheetChooser, SheetRef } from '../components/Workout'
import { useWorkoutSheets } from '../components/WorkoutSheets'
import { MakeupBox } from '../components/MakeupBox'
import { Badge, EmptyState, PageHeader } from '../components/ui'
import { DISCIPLINES, STATUS_BADGE, STATUS_LABEL, timerBlocksOf } from '../lib/disciplines'
import { addDays, fmtDay, fmtLong, todayISO, weekDays, weekStart } from '../lib/dates'
import { buildLoadHistory } from '../lib/loadHistory'
import { nextGoal, setAttendance, setMakeups, setChosenSheet, taperFor } from '../lib/db'
import { goalDayLabel, goalDetails, goalRange } from '../lib/goals'
import type { WorkoutSession } from '../types'

const CLOSED_KEY = 'trainer:today_closed'
const readClosed = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLOSED_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [] } catch { return [] } }

export default function Today({ onGoPlan }: { onGoPlan: (date?: string) => void }) {
  const { e, src, db, canEdit, canLog, role, members: groupMembers } = useActive()
  const sheets = useWorkoutSheets(src, db, canEdit, canLog)
  const [closed, setClosed] = useState<string[]>(readClosed)
  const toggle = (id: string) => setClosed((c) => {
    const valid = db ? new Set(db.sessions.map((x) => x.id)) : null
    const base = valid ? c.filter((x) => valid.has(x)) : c
    const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id]
    try { localStorage.setItem(CLOSED_KEY, JSON.stringify(next)) } catch { /* ignora */ }
    return next
  })
  const history = useMemo(() => (db ? buildLoadHistory(db.sessions, db.strengthSheets) : undefined), [db])
  // toglie dall'elenco delle card chiuse gli id di allenamenti che non esistono più (altrimenti cresce all'infinito)
  const sourcesKey = e.sources().map((x) => e.dbOf(x.id)).map((d) => (d ? d.sessions.length : -1)).join(',')
  useEffect(() => {
    const dbs = e.sources().map((x) => e.dbOf(x.id))
    if (dbs.some((d) => !d)) return // piani non ancora caricati: non si può sapere cosa esiste
    const alive = new Set(dbs.flatMap((d) => d!.sessions.map((x) => x.id)))
    setClosed((c) => {
      const next = c.filter((id) => alive.has(id))
      if (next.length === c.length) return c
      try { localStorage.setItem(CLOSED_KEY, JSON.stringify(next)) } catch { /* ignora */ }
      return next
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourcesKey])
  const today = todayISO()
  if (!src || !db) return <PageHeader title={t('Oggi')} />

  const list = db.sessions.filter((s) => s.date === today)
  const upcoming = db.sessions.filter((s) => s.date > today && s.status === 'planned').sort((a, b) => a.date.localeCompare(b.date))[0]
  const week = weekDays(weekStart(today))
  const isCoachView = role === 'coach' && src.kind !== 'personal'
  const goal = nextGoal(db, today)
  const taper = taperFor(db, today)

  const Card = ({ s }: { s: WorkoutSession }) => {
    const d = DISCIPLINES[s.discipline]
    const Icon = d.icon
    const open = !closed.includes(s.id)
    const body = (
      <article data-tour="today-card" className={`card p-3 ${open ? 'space-y-3' : 'space-y-1'}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Badge className={d.badge}><Icon size={12} />{t(d.label)}</Badge>
            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight">{s.title || t('Senza titolo')}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {s.status !== 'planned' && <Badge className={STATUS_BADGE[s.status]}>{t(STATUS_LABEL[s.status])}</Badge>}
            <button type="button" className="icon-btn !min-h-9 !min-w-9" onClick={() => sheets.shareSession(s)} aria-label={`${t('Condividi')}: ${s.title || t('Senza titolo')}`}>
              <Share2 size={16} />
            </button>
            <button className="icon-btn !min-h-9 !min-w-9" onClick={() => toggle(s.id)} aria-expanded={open} aria-label={`${open ? t('Comprimi') : t('Espandi')}: ${s.title || t('Senza titolo')}`}>
              <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
        {!open && <p className="text-xs text-muted">{[
          s.blocks.length === 1 ? t('1 esercizio') : t('{n} esercizi', { n: s.blocks.length }),
          groupMembers.length > 0 && (s.attendance?.length ?? 0) > 0 ? t('{c}/{n} presenti', { c: (s.attendance ?? []).filter((m) => groupMembers.includes(m)).length, n: groupMembers.length }) : '',
          s.feedback?.rpe ? `RPE ${s.feedback.rpe}/10` : '',
          s.coachNotes ? t('con note del coach') : '',
        ].filter(Boolean).join(' · ')}</p>}
        {open && <>
        {groupMembers.length > 0 && (
          <AttendanceBox
            members={groupMembers}
            attendance={s.attendance ?? []}
            canEdit={canEdit}
            onChange={(attendance) => {
              e.mutate(src.id, (d) => setAttendance(d, s.id, attendance, e.by()))
            }}
          />
        )}
        {groupMembers.length > 0 && (
          <MakeupBox srcId={src.id} s={s} canEdit={canEdit} onChange={(m) => e.mutate(src.id, (d) => setMakeups(d, s.id, m, e.by()))} />
        )}
        {s.coachNotes && <p className="rounded-xl bg-brand/10 px-3 py-2 text-sm"><span className="font-semibold text-brand">{t('Note del coach')}: </span>{s.coachNotes}</p>}
        <BlockList blocks={s.blocks} onTimer={canLog || canEdit ? (ids) => sheets.openTimer(s, ids) : undefined} history={history} date={s.date} />
        {s.discipline === 'strength' && !s.sheet && canLog && (db.strengthSheets?.length ?? 0) > 0 && <SheetChooser s={s} sheets={db.strengthSheets!} onChoose={(x, slot) => e.mutate(src.id, (d) => setChosenSheet(d, x.id, slot, e.by()))} />}
        <SheetRef s={s} sheets={db.strengthSheets} history={history} onTimer={canLog || canEdit ? (ids) => sheets.openTimer(s, ids) : undefined} />
        <FeedbackSummary fb={s.feedback} status={s.status} sheets={db.strengthSheets} />
        <div className="flex gap-2">
          {(canLog || canEdit) && timerBlocksOf(s, db.strengthSheets).length > 0 && <button data-tour="today-timer" className="btn btn-soft !py-2.5" aria-label={t('Avvia timer')} onClick={() => sheets.openTimer(s)}><Timer size={18} />{t('Timer')}</button>}
          {canLog && s.status === 'planned' && <button className="btn btn-soft !py-2.5" aria-label={t('Completato come da piano')} onClick={() => sheets.quickDone(s)}><Check size={18} />{t('Come da piano')}</button>}
          {canLog && <button data-tour="today-feedback" className={`btn flex-1 !py-2.5 ${s.status === 'planned' ? 'btn-primary' : 'btn-soft'}`} onClick={() => sheets.openFeedback(s)}><Check size={18} />{s.status === 'planned' ? t('Completa') : t('Feedback')}</button>}
          {canEdit && <button className="btn btn-soft" onClick={() => sheets.openDetail(s)}>{t('Dettagli')}</button>}
        </div>
        </>}
      </article>
    )
    return body
  }

  return (
    <div>
      <PageHeader title={t('Oggi')} sub={isCoachView ? `${db.athlete.name} · ${fmtLong(today)}` : fmtLong(today)}
        action={<button className="btn btn-soft !py-2 !text-xs" onClick={() => sheets.openQuickTimer()}><Timer size={15} />{t('Timer rapido')}</button>} />
      <SourcePicker />
      {sheets.resumeBar}

      {goal && (
        <button data-testid="today-goal" className="card mb-2 flex w-full items-center gap-3 p-3 text-left" onClick={() => onGoPlan(goal.days ? goal.goal.startDate : today)}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warn/20 text-warn"><Trophy size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-muted">
              {goal.days === 0 ? [t('Torneo in corso'), goalDayLabel(goal.goal, today)].filter(Boolean).join(' · ') : goal.days === 1 ? t('Torneo domani') : t('Torneo tra {n} giorni', { n: goal.days })}
            </span>
            <span className="block truncate font-bold">{goal.goal.title}</span>
            <span className="block truncate text-xs text-muted">{[goalRange(goal.goal), goalDetails(goal.goal)].filter(Boolean).join(' · ')}</span>
          </span>
          {taper && <BatteryLow size={18} className="shrink-0 text-warn" aria-label={t('Settimana di scarico')} />}
        </button>
      )}

      <div className="space-y-2">
        {list.length ? list.map((s) => <Card key={s.id} s={s} />) : (
          <EmptyState icon={CalendarOff} title={t('Nessun allenamento oggi')} text={upcoming ? t('Prossimo: {title} · {date}', { title: upcoming.title, date: fmtDay(upcoming.date) }) : t('Il piano non ha altre sessioni in programma.')}
            action={canEdit && <button className="btn btn-primary" onClick={() => sheets.openNew(today)}><Plus size={16} />{t('Aggiungi allenamento')}</button>} />
        )}
        {!list.length && upcoming && (
          <button className="card w-full p-3 text-left active:scale-[0.99]" onClick={() => sheets.openDetail(upcoming)}>
            <span className="label">{t('In arrivo')}</span>
            <span className="font-semibold">{upcoming.title}</span>
          </button>
        )}

        <section data-tour="today-week" className="card p-3">
          <h3 className="mb-2 text-sm font-bold">{t('Questa settimana')}</h3>
          <div className="grid grid-cols-7 gap-1.5">
            {week.map((d) => {
              const ss = db.sessions.filter((s) => s.date === d)
              const done = ss.length > 0 && ss.every((s) => s.status !== 'planned')
              return (
                <button key={d} onClick={() => onGoPlan(d)} className={`flex flex-col items-center gap-1 rounded-xl py-1 text-xs transition-transform active:scale-90 ${d === today ? 'bg-brand/10 font-bold text-brand' : 'text-muted'}`} aria-label={fmtLong(d)}>
                  <span className="uppercase">{fmtDay(d, { weekday: 'narrow' })}</span>
                  <span className="text-sm font-semibold text-ink">{Number(d.slice(8))}</span>
                  <span className="flex h-3 items-center gap-0.5">
                    {ss.slice(0, 3).map((s) => <span key={s.id} className={`h-2 w-2 rounded-full ${done ? 'bg-inc' : DISCIPLINES[s.discipline].dot}`} />)}
                  </span>
                </button>
              )
            })}
          </div>
          <button className="btn btn-soft mt-2 w-full !min-h-9 !py-1.5 !text-sm" onClick={() => onGoPlan(addDays(today, 0))}>{t('Apri il piano')}</button>
        </section>
      </div>
      {sheets.node}
    </div>
  )
}
