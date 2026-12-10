import { RotateCcw, X } from 'lucide-react'
import { t } from '../i18n'
import { todayISO } from '../lib/dates'
import { makeupCandidates } from '../lib/makeups'
import { useEngine } from '../state/store'
import type { Makeup, WorkoutSession } from '../types'

/** Recuperi: allievi di altri gruppi che recuperano in questa lezione una lezione persa. Solo per il coach con più gruppi. */
export function MakeupBox({ srcId, s, canEdit, onChange }: { srcId: string; s: WorkoutSession; canEdit: boolean; onChange: (m: Makeup[]) => void }) {
  const e = useEngine()
  const groups = e.groupPlans()
  if (groups.length < 2 || !groups.some((g) => g.id === srcId)) return null
  const list = s.makeups ?? []
  const has = (m: Makeup) => list.some((x) => x.name === m.name && x.from === m.from)
  const cands = makeupCandidates(groups, srcId, todayISO()).filter((c) => !has(c))
  const groupName = (id: string) => groups.find((g) => g.id === id)?.name ?? ''
  if (!list.length && !canEdit) return null
  return (
    <div className="space-y-1.5 rounded-xl border border-line bg-surface px-2.5 py-2" data-testid="makeups">
      <div className="flex items-center gap-1.5 text-sm font-bold">
        <RotateCcw size={15} className="text-brand" />
        <span>{t('Recuperi')}</span>
        {list.length > 0 && <span className="text-xs font-semibold text-muted">{list.length}</span>}
      </div>
      {list.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {list.map((m) => (
            <span key={m.from + m.name} className="flex items-center gap-1 rounded-full border border-trf/40 bg-trf/10 px-2 py-0.5 text-xs font-semibold">
              {m.name}<span className="font-normal text-muted">· {groupName(m.from)}</span>
              {canEdit && <button type="button" aria-label={`${t('Togli')}: ${m.name}`} onClick={() => onChange(list.filter((x) => !(x.name === m.name && x.from === m.from)))}><X size={12} /></button>}
            </span>
          ))}
        </div>
      )}
      {canEdit && cands.length > 0 && (
        <select className="input !py-1.5 !text-sm" value="" aria-label={t('Aggiungi un recupero')}
          onChange={(ev) => { const c = cands[Number(ev.target.value)]; if (c) onChange([...list, { name: c.name, from: c.from }]) }}>
          <option value="">{t('+ Aggiungi un recupero da un altro gruppo')}</option>
          {cands.map((c, i) => <option key={c.from + c.name} value={i}>{c.name} · {c.group}{c.owed ? ` · ${t('da recuperare: {n}', { n: c.owed })}` : ''}</option>)}
        </select>
      )}
    </div>
  )
}
