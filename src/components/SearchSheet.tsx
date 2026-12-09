import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { t } from '../i18n'
import { DISCIPLINES } from '../lib/disciplines'
import { fmtDay } from '../lib/dates'
import { searchSessions, type SearchHit } from '../lib/search'
import { useEngine } from '../state/store'
import type { Source } from '../types'
import { Sheet } from './ui'

/** Cerca negli allenamenti (titolo, note, esercizi, commenti): nel piano attivo o, per il coach, in tutti i piani. */
export function SearchSheet({ open, current, onPick, onClose }: { open: boolean; current: Source; onPick: (h: SearchHit) => void; onClose: () => void }) {
  const e = useEngine()
  const [q, setQ] = useState('')
  const [all, setAll] = useState(false)
  const sources = e.role === 'coach' && all ? e.sources() : [current]
  const plans = sources.flatMap((s) => { const db = e.dbOf(s.id); return db ? [{ sourceId: s.id, plan: db.athlete.name, db }] : [] })
  const hits = useMemo(() => (open ? searchSessions(plans, q) : []), [open, q, all, e.version]) // eslint-disable-line react-hooks/exhaustive-deps
  const multi = e.role === 'coach' && e.sources().length > 1
  return (
    <Sheet open={open} onClose={onClose} title={t('Cerca negli allenamenti')}>
      <div className="space-y-3 px-5 pb-4">
        <label className="relative block">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" type="search" autoFocus value={q} placeholder={t('es. spider, servizio, squat')} aria-label={t('Cerca')} onChange={(ev) => setQ(ev.target.value)} />
        </label>
        {multi && (
          <div className="flex gap-2 text-xs">
            <button className={`chip ${!all ? 'chip-on' : ''}`} onClick={() => setAll(false)}>{t('Questo piano')}</button>
            <button className={`chip ${all ? 'chip-on' : ''}`} onClick={() => setAll(true)}>{t('Tutti i piani')}</button>
          </div>
        )}
        {q.trim().length >= 2 && hits.length === 0 && <p className="text-sm text-muted">{t('Nessun allenamento trovato.')}</p>}
        <ul className="space-y-2">
          {hits.map((h) => {
            const d = DISCIPLINES[h.s.discipline] ?? DISCIPLINES.other
            const Icon = d.icon
            return (
              <li key={h.sourceId + h.s.id}>
                <button data-testid="search-hit" className="flex w-full items-start gap-3 rounded-2xl border border-line bg-surface p-3 text-left active:bg-line/30" onClick={() => onPick(h)}>
                  <Icon size={18} className={`mt-0.5 shrink-0 ${d.text}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{h.s.title || t('Senza titolo')}</span>
                    <span className="block truncate text-xs text-muted capitalize">{fmtDay(h.s.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}{all ? ` · ${h.plan}` : ''}</span>
                    {h.snippet && <span className="mt-0.5 block text-xs">{h.snippet}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Sheet>
  )
}
