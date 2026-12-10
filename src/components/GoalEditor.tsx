import { useEffect, useState } from 'react'
import { Dumbbell, Plus, Trash2, Trophy } from 'lucide-react'
import { t } from '../i18n'
import { blankGoal, GOAL_RESULTS, MAX_GOAL_DAYS, SURFACES } from '../lib/db'
import { addDays, diffDays } from '../lib/dates'
import { goalDetails, goalRange, RESULT_LABEL, SURFACE_LABEL } from '../lib/goals'
import type { Goal, GoalResult, Surface, UserRole } from '../types'
import { Confirm, Field, Sheet, Toggle } from './ui'

/** Nuovo torneo o modifica: nome, date da–a, categoria, superficie, luogo, risultato, scarico e note. */
export function GoalEditor({ goal, by, onSave, onDelete, onClose }: { goal: Goal | null; by: UserRole; onSave: (g: Goal) => void; onDelete?: (g: Goal) => void; onClose: () => void }) {
  const [g, setG] = useState<Goal>(() => goal ?? blankGoal('2000-01-01', by))
  const [ask, setAsk] = useState(false)
  useEffect(() => { if (goal) setG(goal) }, [goal])
  const isNew = !!goal && !goal.title
  const set = (p: Partial<Goal>) => setG((x) => ({ ...x, ...p }))
  const valid = g.title.trim().length > 0 && !!g.startDate && !!g.endDate && g.endDate >= g.startDate && diffDays(g.endDate, g.startDate) <= MAX_GOAL_DAYS
  const save = () => { if (!valid) return; onSave({ ...g, title: g.title.trim() }); onClose() }
  return (
    <>
      <Sheet open={!!goal} onClose={onClose} zIndex={60} title={isNew ? t('Nuovo torneo') : t('Torneo')}
        footer={<button className="btn btn-primary w-full !py-3" disabled={!valid} onClick={save}><Trophy size={18} />{t('Salva')}</button>}>
        <div className="space-y-3 px-5 pb-3">
          <Field label={t('Nome del torneo')}>
            <input className="input" value={g.title} maxLength={100} placeholder={t('es. Torneo giovanile di Natale')} onChange={(e) => set({ title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label={t('Dal')}>
              <input type="date" className="input" value={g.startDate} aria-label={t('Dal')} onChange={(e) => { const v = e.target.value; if (!v) return; set({ startDate: v, endDate: g.endDate < v ? v : g.endDate }) }} />
            </Field>
            <Field label={t('Al')}>
              <input type="date" className="input" value={g.endDate} min={g.startDate} max={addDays(g.startDate, MAX_GOAL_DAYS)} aria-label={t('Al')} onChange={(e) => { const v = e.target.value; if (v) set({ endDate: v }) }} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label={t('Categoria')}>
              <input className="input" value={g.category ?? ''} maxLength={60} placeholder={t('es. Under 14')} onChange={(e) => set({ category: e.target.value || undefined })} />
            </Field>
            <Field label={t('Superficie')}>
              <select className="input" value={g.surface ?? ''} aria-label={t('Superficie')} onChange={(e) => set({ surface: (e.target.value || undefined) as Surface | undefined })}>
                <option value="">—</option>
                {SURFACES.map((s) => <option key={s} value={s}>{t(SURFACE_LABEL[s])}</option>)}
              </select>
            </Field>
          </div>
          <Field label={t('Luogo')}>
            <input className="input" value={g.place ?? ''} maxLength={80} placeholder={t('es. Circolo Tennis Roma')} onChange={(e) => set({ place: e.target.value || undefined })} />
          </Field>
          <Field label={t('Risultato')}>
            <select className="input" value={g.result ?? ''} aria-label={t('Risultato')} onChange={(e) => set({ result: (e.target.value || undefined) as GoalResult | undefined })}>
              <option value="">{t('Non ancora giocato')}</option>
              {GOAL_RESULTS.map((r) => <option key={r} value={r}>{t(RESULT_LABEL[r])}</option>)}
            </select>
          </Field>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{t('Settimana di scarico prima del torneo')}</span>
            <Toggle checked={!!g.taper} onChange={(v) => set({ taper: v || undefined })} label={t('Settimana di scarico prima del torneo')} />
          </div>
          <p className="-mt-2 text-xs text-muted">{t('Nei 7 giorni prima, il Piano ricorda di alleggerire gli allenamenti. Gli allenamenti non cambiano da soli.')}</p>
          <Field label={t('Note')}>
            <textarea className="input min-h-20" value={g.notes} onChange={(e) => set({ notes: e.target.value })} />
          </Field>
          {!isNew && onDelete && <button className="btn btn-danger w-full" onClick={() => setAsk(true)}><Trash2 size={16} />{t('Elimina torneo')}</button>}
        </div>
      </Sheet>
      <Confirm open={ask} title={t('Eliminare il torneo?')} text={t('Sparirà dal piano dell’atleta.')} confirmLabel={t('Elimina')} zIndex={70}
        onConfirm={() => { onDelete?.(g); onClose() }} onClose={() => setAsk(false)} />
    </>
  )
}

/** Il «+» del Piano: Allenamento oppure Obiettivo (torneo). */
export function AddChoiceSheet({ open, onWorkout, onGoal, onClose }: { open: boolean; onWorkout: () => void; onGoal: () => void; onClose: () => void }) {
  const item = 'flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left active:bg-line/30'
  return (
    <Sheet open={open} onClose={onClose} title={t('Cosa vuoi aggiungere?')}>
      <div className="space-y-2 px-5 pb-4">
        <button className={item} onClick={() => { onClose(); onWorkout() }}>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/15 text-brand"><Dumbbell size={20} /></span>
          <span><span className="block font-bold">{t('Allenamento')}</span><span className="text-xs text-muted">{t('Una sessione in un giorno')}</span></span>
        </button>
        <button className={item} onClick={() => { onClose(); onGoal() }}>
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-warn/20 text-warn"><Trophy size={20} /></span>
          <span><span className="block font-bold">{t('Obiettivo: torneo')}</span><span className="text-xs text-muted">{t('Un torneo dal giorno al giorno')}</span></span>
        </button>
      </div>
    </Sheet>
  )
}

/** Elenco dei tornei del piano: prossimi e passati con il risultato. */
export function GoalsSheet({ open, goals, today, canAdd, onAdd, onOpen, onClose }: { open: boolean; goals: Goal[]; today: string; canAdd: boolean; onAdd: () => void; onOpen: (g: Goal) => void; onClose: () => void }) {
  const next = goals.filter((g) => g.endDate >= today)
  const past = goals.filter((g) => g.endDate < today).reverse()
  const row = (g: Goal) => (
    <li key={g.id}>
      <button className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left active:bg-line/30" onClick={() => onOpen(g)} data-testid="goal-row">
        <Trophy size={18} className="shrink-0 text-warn" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold">{g.title}</span>
          <span className="block truncate text-xs text-muted">{[goalRange(g), goalDetails(g)].filter(Boolean).join(' · ')}</span>
        </span>
        {g.result && <span className="shrink-0 rounded-full bg-inc/15 px-2 py-0.5 text-xs font-bold text-inc">{t(RESULT_LABEL[g.result])}</span>}
      </button>
    </li>
  )
  return (
    <Sheet open={open} onClose={onClose} title={t('Tornei')}
      headerAction={canAdd ? <button className="icon-btn" aria-label={t('Nuovo torneo')} onClick={onAdd}><Plus size={18} /></button> : undefined}>
      <div className="space-y-3 px-5 pb-4">
        {goals.length === 0 && <p className="text-sm text-muted">{t('Nessun torneo in programma.')}</p>}
        {next.length > 0 && <><p className="label">{t('In programma')}</p><ul className="space-y-2">{next.map(row)}</ul></>}
        {past.length > 0 && <><p className="label">{t('Giocati')}</p><ul className="space-y-2">{past.map(row)}</ul></>}
      </div>
    </Sheet>
  )
}
