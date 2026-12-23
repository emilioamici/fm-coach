import { useState } from 'react'
import { ArrowUpDown, BatteryLow, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Copy, MoreHorizontal, Plus, Search, Trophy } from 'lucide-react'
import { m } from 'framer-motion'
import { t } from '../i18n'
import { SourcePicker, useActive } from '../components/common'
import { ImportExportSheet } from '../components/ImportExport'
import { WorkoutRow } from '../components/Workout'
import { useWorkoutSheets } from '../components/WorkoutSheets'
import { PeriodSheet } from '../components/PeriodSheet'
import { SearchSheet } from '../components/SearchSheet'
import { CopyWeekSheet, type CopyWeekAction } from '../components/CopyWeekSheet'
import { GoalEditor, GoalsSheet } from '../components/GoalEditor'
import { goalDayLabel } from '../lib/goals'
import type { Goal } from '../types'
import { Badge, EmptyState, Fixed, PageHeader, Sheet } from '../components/ui'
import { DISCIPLINES } from '../lib/disciplines'
import { addDays, addMonths, fmtDay, fmtMonth, fmtWeekRange, monthGrid, monthStart, todayISO, weekDays, weekStart } from '../lib/dates'
import { blankGoal, copySessions, dropGoal, goalsIn, putGoal, taperFor, upsertSession } from '../lib/db'

export default function Plan({ initialDate }: { initialDate: string | null }) {
  const { e, src, db, canEdit, canLog, members } = useActive()
  const sheets = useWorkoutSheets(src, db, canEdit, canLog)
  const today = todayISO()
  const [view, setView] = useState<'week' | 'month'>('week')
  const [cursor, setCursor] = useState(initialDate ?? today)
  const [ie, setIe] = useState(false)
  const [periodOpen, setPeriodOpen] = useState(false)
  // giorni aperti/chiusi a mano: di base quelli passati sono chiusi
  const [dayOpen, setDayOpen] = useState<Record<string, boolean>>({})
  const [actionsOpen, setActionsOpen] = useState(false)
  const [goalEdit, setGoalEdit] = useState<Goal | null>(null)
  const [goalsOpen, setGoalsOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  if (!src || !db) return <PageHeader title={t('Piano')} />

  const start = weekStart(cursor)
  const days = weekDays(start)
  const weekSessions = db.sessions.filter((s) => s.date >= start && s.date <= addDays(start, 6))
  const weekTaper = days.filter((d) => d >= today).map((d) => (goalsIn(db, d).length ? null : taperFor(db, d))).find(Boolean) ?? null
  const doneCount = weekSessions.filter((s) => s.status === 'done' || s.status === 'partial').length

  // i tornei li aggiungono e modificano sia il coach sia l'atleta
  const canGoal = canEdit || canLog
  const by = src.kind === 'linked' ? 'athlete' : e.role
  const newGoal = (d: string) => setGoalEdit(blankGoal(d, by))
  // il «+» crea subito un allenamento (il coach); il torneo ha il suo tasto piccolo sopra. L'atleta senza permessi crea solo tornei.
  const add = (d: string) => (canEdit ? sheets.openNew(d) : newGoal(d))
  const fabDay = cursor.slice(0, 7) === today.slice(0, 7) && view === 'month' ? today : view === 'week' ? (weekDays(start).includes(today) ? today : start) : cursor
  const saveGoal = (g: Goal) => { e.mutate(src.id, (x) => putGoal(x, g, e.by())); e.announce(src.id, { type: 'plan', title: g.title }); e.notify(t('Torneo salvato')) }
  const delGoal = (g: Goal) => {
    const srcId = src.id
    const deleted = { ...g }
    e.mutate(srcId, (x) => dropGoal(x, g.id, e.by()))
    e.announce(srcId, { type: 'plan' })
    e.notify(t('Torneo eliminato'), 'info', {
      label: t('Ripristina'),
      onClick: () => { e.mutate(srcId, (x) => putGoal(x, deleted, e.by())); e.announce(srcId, { type: 'plan', title: deleted.title }) },
    })
  }
  const move = (dir: -1 | 1) => setCursor(view === 'week' ? addDays(cursor, 7 * dir) : addMonths(cursor, dir))
  /** copia gli allenamenti di [from, from+6] spostandoli di `days` giorni, nel piano `to` */
  const copyWeek = (from: string, days: number, toId: string) => {
    const list = db.sessions.filter((s) => s.date >= from && s.date <= addDays(from, 6))
    if (!list.length) { e.notify(t('La settimana è vuota'), 'info'); return }
    e.mutate(toId, (d) => copySessions(list, days, toId === src.id).reduce((acc, s) => upsertSession(acc, s, e.by()), d))
    e.announce(toId, { type: 'plan' })
    e.notify(list.length === 1 ? t('Copiato 1 allenamento') : t('Copiati {n} allenamenti', { n: list.length }))
  }
  const onCopy = (a: CopyWeekAction) => {
    if (a.kind === 'prev') copyWeek(addDays(start, -7), 7, src.id)
    else if (a.kind === 'next') { copyWeek(start, 7, src.id); setCursor(addDays(start, 7)) }
    else copyWeek(start, a.offsetWeeks * 7, a.targetId)
  }
  const copyTargets = e.role === 'coach' ? e.sources().filter((x) => x.id !== src.id && (x.kind === 'coach-athlete' || x.kind === 'demo') && !!e.dbOf(x.id)) : []

  return (
    <div>
      <PageHeader title={t('Piano')} sub={view === 'week' ? fmtWeekRange(start) : fmtMonth(cursor)}
        action={<div className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => setSearchOpen(true)} aria-label={t('Cerca negli allenamenti')}><Search size={18} /></button>
          <button className="btn btn-soft !min-h-10 !px-3 !py-1.5 !text-sm" onClick={() => setActionsOpen(true)} aria-haspopup="dialog"><MoreHorizontal size={18} />{t('Azioni')}</button>
        </div>} />
      <SourcePicker />

      <div className="mb-2 space-y-1.5">
        <div className="flex items-center gap-2">
          <button className="icon-btn" onClick={() => move(-1)} aria-label={t('Precedente')}><ChevronLeft size={18} /></button>
          {/* il periodo che si sta guardando; un tocco apre la scelta di settimana o mese */}
          <button data-tour="plan-view" className="btn btn-soft flex-1 capitalize" onClick={() => setPeriodOpen(true)} aria-haspopup="dialog" aria-label={`${view === 'week' ? t('Settimana') : t('Mese')}: ${view === 'week' ? fmtWeekRange(start) : fmtMonth(cursor)}. ${t('Scegli il periodo')}`}>
            <CalendarDays size={16} />{view === 'week' ? fmtWeekRange(start) : fmtMonth(cursor)}<ChevronDown size={16} className="text-muted" />
          </button>
          <button className="icon-btn" onClick={() => move(1)} aria-label={t('Successiva')}><ChevronRight size={18} /></button>
        </div>
        {(view === 'week' ? start !== weekStart(today) : monthStart(cursor) !== monthStart(today)) && (
          <div className="flex justify-center">
            <button type="button" data-testid="plan-today" className="btn btn-soft !min-h-8 !px-3 !py-1 !text-xs" onClick={() => setCursor(today)}>
              {t('Torna a oggi')}
            </button>
          </div>
        )}
      </div>

      {view === 'week' ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{doneCount}<span className="font-semibold text-muted"> / {weekSessions.length} {t('completati')}</span></p>
              {weekSessions.length > 0 && <div className="mt-1 h-1.5 w-full max-w-[10rem] overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={weekSessions.length} aria-valuenow={doneCount} aria-label={t('Avanzamento della settimana')}><div className="h-full rounded-full bg-inc transition-[width]" style={{ width: `${Math.round((doneCount / weekSessions.length) * 100)}%` }} /></div>}
            </div>
            {canEdit && <button data-tour="plan-copy" className="btn btn-soft !min-h-8 !px-3 !py-1 !text-xs" onClick={() => setCopyOpen(true)}><Copy size={14} />{t('Copia settimana')}</button>}
          </div>
          {weekTaper && (
            <p data-testid="plan-taper" className="flex items-center gap-2 rounded-2xl bg-warn/10 px-3 py-2 text-xs font-semibold">
              <BatteryLow size={16} className="shrink-0 text-warn" />
              {t('Settimana di scarico: {name} inizia {date}', { name: weekTaper.goal.title, date: fmtDay(weekTaper.goal.startDate, { weekday: 'short', day: 'numeric', month: 'short' }) })}
            </p>
          )}
          <div className="card overflow-hidden">
            {days.map((d) => {
              const ss = db.sessions.filter((s) => s.date === d)
              const gs = goalsIn(db, d)
              const taper = gs.length || d < today ? null : taperFor(db, d)
              const past = d < today
              const open = dayOpen[d] ?? !past
              const doneN = ss.filter((s) => s.status === 'done' || s.status === 'partial').length
              const allDone = ss.length > 0 && doneN === ss.length
              const tone = allDone ? 'bg-inc/15 text-inc' : past ? 'bg-exp/15 text-exp' : 'bg-warn/20 text-warn'
              const badge = ss.length === 1 ? (allDone ? t('Completato') : past ? t('Non completato') : t('Da fare')) : t('{c}/{n} completati', { c: doneN, n: ss.length })
              const label = <>{fmtDay(d)}{d === today && ` · ${t('oggi')}`}</>
              return (
                <section key={d} className="border-t border-line/70 first:border-t-0">
                  <div className={`flex items-center justify-between gap-2 px-3 py-1 ${d === today ? 'bg-brand/10' : 'bg-ink/[0.035]'}`}>
                    {ss.length ? (
                      <button type="button" className={`flex min-h-8 min-w-0 flex-1 items-center gap-1 text-left text-xs font-bold capitalize ${d === today ? 'text-brand' : ''}`} aria-expanded={open}
                        onClick={() => setDayOpen((o) => ({ ...o, [d]: !open }))} aria-label={`${open ? t('Comprimi') : t('Espandi')}: ${fmtDay(d)}`}>
                        <ChevronDown size={14} className={`shrink-0 text-muted transition-transform ${open ? '' : '-rotate-90'}`} />
                        <span className="truncate">{label}</span>{taper && <BatteryLow size={14} className="shrink-0 text-warn" aria-label={t('Settimana di scarico')} />}
                      </button>
                    ) : (
                      <h3 className={`min-w-0 flex-1 truncate py-1 pl-[18px] text-xs font-bold capitalize ${d === today ? 'text-brand' : ''}`}>
                        {label}{taper && <BatteryLow size={14} className="ml-1 inline align-[-2px] text-warn" aria-label={t('Settimana di scarico')} />}{!gs.length && <span className="ml-2 font-medium normal-case text-muted">{t('Riposo')}</span>}
                      </h3>
                    )}
                    {ss.length > 0 && <Badge className={`shrink-0 !text-[11px] ${tone}`}>{badge}</Badge>}
                    {canEdit && <button className="icon-btn !min-h-7 !min-w-7 !p-1" onClick={() => sheets.openNew(d)} aria-label={t('Aggiungi allenamento')}><Plus size={15} /></button>}
                  </div>
                  {gs.map((g) => (
                    <button key={g.id} data-testid="plan-goal" className="flex w-full items-center gap-2 border-t border-line/40 bg-warn/10 px-3 py-2 text-left text-sm" onClick={() => setGoalEdit(g)} disabled={!canGoal}>
                      <Trophy size={16} className="shrink-0 text-warn" />
                      <span className="min-w-0 flex-1 truncate font-bold">{g.title}</span>
                      <span className="shrink-0 text-xs text-muted">{goalDayLabel(g, d)}</span>
                    </button>
                  ))}
                  {open && ss.length > 0 && <div className="divide-y divide-line/60">{ss.map((s) => <WorkoutRow key={s.id} flat hideStatus={ss.length === 1} s={s} groupMembers={members} onClick={() => sheets.openDetail(s)} />)}</div>}
                </section>
              )
            })}
          </div>
          {!weekSessions.length && <EmptyState icon={CalendarDays} title={t('Settimana libera')} text={canEdit ? t('Aggiungi un allenamento o importa un piano JSON.') : t('Il tuo coach non ha ancora programmato questa settimana.')} />}
        </div>
      ) : (
        <div className="card p-3">
          <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-muted">
            {weekDays(weekStart(today)).map((d) => <span key={d}>{fmtDay(d, { weekday: 'short' })}</span>)}
          </div>
          <m.div key={monthStart(cursor)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-7 gap-1">
            {monthGrid(cursor).map((d) => {
              const ss = db.sessions.filter((s) => s.date === d)
              const inGoal = goalsIn(db, d).length > 0
              const inMonth = d.slice(0, 7) === cursor.slice(0, 7)
              return (
                <button key={d} onClick={() => { setCursor(d); setView('week') }} aria-label={fmtDay(d)}
                  className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl text-sm font-semibold transition-transform active:scale-90 ${d === today ? 'bg-brand/10 text-brand' : inGoal ? 'bg-warn/15' : ''} ${inMonth ? '' : 'text-muted/60'}`}>
                  <span className="flex items-center gap-0.5">{inGoal && <Trophy size={10} className="text-warn" aria-label={t('Torneo')} />}{Number(d.slice(8))}</span>
                  <span className="flex h-2 gap-0.5">{ss.slice(0, 3).map((s) => <span key={s.id} className={`h-1.5 w-1.5 rounded-full ${DISCIPLINES[s.discipline].dot}`} />)}</span>
                </button>
              )
            })}
          </m.div>
        </div>
      )}

      {canGoal && (
        <Fixed>
          {canEdit && (
            <m.button whileTap={{ scale: 0.9 }} onClick={() => newGoal(fabDay)} className="glass fixed right-[1.625rem] z-30 flex h-10 w-10 items-center justify-center rounded-full text-warn md:right-[2.625rem]" style={{ bottom: 'calc(10.25rem + env(safe-area-inset-bottom))' }} aria-label={t('Nuovo torneo')}>
              <Trophy size={18} />
            </m.button>
          )}
          <m.button data-tour="plan-add" whileTap={{ scale: 0.9 }} onClick={() => add(fabDay)}
          className="fixed right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-onbrand md:right-10" style={{ bottom: 'calc(5.75rem + env(safe-area-inset-bottom))', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.35), 0 8px 20px -8px rgb(var(--brand) / 0.7)' }} aria-label={canEdit ? t('Nuovo allenamento') : t('Nuovo torneo')}>
          <Plus size={26} />
        </m.button></Fixed>
      )}
      <PeriodSheet open={periodOpen} view={view} cursor={cursor} today={today} onPick={(v, d) => { setView(v); setCursor(d) }} onClose={() => setPeriodOpen(false)} />
      <ImportExportSheet open={ie} onClose={() => setIe(false)} src={src} db={db} week={start} canEdit={canEdit} />
      {sheets.node}
      <SearchSheet open={searchOpen} current={src} onClose={() => setSearchOpen(false)}
        onPick={(h) => { setSearchOpen(false); if (h.sourceId !== src.id) e.setActive(h.sourceId); setView('week'); setCursor(h.s.date); setDayOpen((o) => ({ ...o, [h.s.date]: true })); sheets.openDetail(h.s) }} />
      <CopyWeekSheet open={copyOpen} week={start} targets={copyTargets} onCopy={onCopy} onClose={() => setCopyOpen(false)} />
      <Sheet open={actionsOpen} onClose={() => setActionsOpen(false)} title={t('Azioni')}>
        <div className="space-y-2 px-5 pb-4">
          {([
            { icon: Trophy, tone: 'bg-warn/20 text-warn', title: t('Tornei'), text: t('Elenco dei tornei, aggiungi o modifica'), run: () => setGoalsOpen(true) },
            { icon: ArrowUpDown, tone: 'bg-brand/15 text-brand', title: t('Importa / Esporta'), text: t('JSON, PDF, file Excel o AI, condivisione'), run: () => setIe(true) },
          ]).map((a) => (
            <button key={a.title} className="flex w-full items-center gap-3 rounded-inset glass-inset p-3 text-left active:bg-line/30" onClick={() => { setActionsOpen(false); a.run() }}>
              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${a.tone}`}><a.icon size={20} /></span>
              <span><span className="block font-bold">{a.title}</span><span className="text-xs text-muted">{a.text}</span></span>
            </button>
          ))}
        </div>
      </Sheet>
      <GoalsSheet open={goalsOpen} goals={db.goals ?? []} today={today} canAdd={canGoal} onAdd={() => newGoal(today)} onOpen={(g) => canGoal && setGoalEdit(g)} onClose={() => setGoalsOpen(false)} />
      <GoalEditor goal={goalEdit} by={by} onSave={saveGoal} onDelete={delGoal} onClose={() => setGoalEdit(null)} />
    </div>
  )
}
