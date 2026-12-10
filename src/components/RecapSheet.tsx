import { useState } from 'react'
import { ChevronLeft, ChevronRight, Copy, MessageCircle } from 'lucide-react'
import { t } from '../i18n'
import { addMonths, fmtMonth, todayISO, monthStart } from '../lib/dates'
import { copyText } from '../lib/files'
import { countLabel, fmtMoney, monthRecap, recapText } from '../lib/recap'
import { monthPresences } from '../lib/makeups'
import { whatsappUrl } from '../lib/sessionText'
import { useEngine } from '../state/store'
import type { Source } from '../types'
import { Sheet } from './ui'

/** Coach: sessioni private (o di gruppo) svolte per atleta nel mese, tariffa, totale e messaggio di riepilogo da mandare. */
export function RecapSheet({ open, sources, onClose }: { open: boolean; sources: Source[]; onClose: () => void }) {
  const e = useEngine()
  const [month, setMonth] = useState(() => monthStart(todayISO()))
  const rows = sources.flatMap((s) => {
    const db = e.dbOf(s.id)
    if (!db) return []
    return [{ s, db, r: monthRecap(db, month, e.rateOf(s.id)) }]
  })
  const allGroups = rows.length > 0 && rows.every((x) => x.db.athlete.targetKind === 'group')
  const total = rows.reduce((a, x) => a + (x.r.total ?? 0), 0)
  const lessons = rows.reduce((a, x) => a + x.r.lessons, 0)
  const coachName = e.registry.coachName || e.profileName
  const groups = e.groupPlans()
  /** gruppi: presenze di ogni allievo nel mese (nel suo gruppo + recuperi altrove) */
  const presencesOf = (id: string) => {
    const home = groups.find((g) => g.id === id)
    return home ? (home.db.athlete.members ?? []).map((name) => ({ name, ...monthPresences(groups, home, name, month) })) : []
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('Riepilogo mensile')}>
      <div className="space-y-3 pb-3" data-testid="recap">
        <div className="flex items-center justify-between">
          <button className="icon-btn" aria-label={t('Mese precedente')} onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={18} /></button>
          <p className="font-bold capitalize" data-testid="recap-month">{fmtMonth(month)}</p>
          <button className="icon-btn" aria-label={t('Mese successivo')} onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={18} /></button>
        </div>
        {rows.length === 0 && <p className="text-sm text-muted">{t('Nessun atleta.')}</p>}
        {rows.map(({ s, db, r }) => {
          const pres = presencesOf(s.id)
          const presLine = (p: (typeof pres)[number]) => `${p.name} ${p.total}${p.makeups ? ` (${t('di cui {n} recuperi', { n: p.makeups })})` : ''}`
          const group = db.athlete.targetKind === 'group'
          const msg = recapText(db.athlete.name, r, coachName, group) + (pres.length ? `\n\n${t('Presenze')}:\n${pres.map(presLine).join('\n')}` : '')
          return (
            <article key={s.id} className="card space-y-2 p-3" data-testid="recap-row">
              <div className="flex items-center justify-between gap-2">
                <h3 className="min-w-0 truncate font-bold">{db.athlete.name}</h3>
                <span className="shrink-0 text-sm font-semibold">{countLabel(r.lessons, group)}</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
                  <span className="shrink-0">{t('Tariffa a sessione (€)')}</span>
                  <input key={s.id + (r.rate ?? '')} className="input !py-2 min-w-0 text-ink" inputMode="decimal" aria-label={`${t('Tariffa a sessione (€)')}: ${db.athlete.name}`} defaultValue={r.rate ?? ''} placeholder="30"
                    onBlur={(ev) => { const v = parseFloat(ev.target.value.replace(',', '.')); e.setRate(s.id, Number.isFinite(v) && v >= 0 ? v : undefined) }} />
                </label>
                <p className="shrink-0 text-lg font-extrabold" data-testid="recap-total">{r.total !== undefined ? fmtMoney(r.total) : '—'}</p>
              </div>
              {pres.length > 0 && (
                <details className="rounded-xl bg-bg/60 px-2.5 py-1.5 text-sm" data-testid="recap-presences">
                  <summary className="cursor-pointer text-xs font-semibold text-muted">{t('Presenze degli allievi')}</summary>
                  <ul className="mt-1 space-y-0.5">
                    {pres.map((p) => <li key={p.name} className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span className="shrink-0 font-semibold">{p.total}{p.makeups ? <span className="font-normal text-muted"> ({t('di cui {n} recuperi', { n: p.makeups })})</span> : null}</span></li>)}
                  </ul>
                </details>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button className="btn btn-soft !py-2 !text-xs" onClick={() => window.open(whatsappUrl(msg), '_blank', 'noopener')}><MessageCircle size={14} />WhatsApp</button>
                <button className="btn btn-soft !py-2 !text-xs" onClick={async () => e.notify((await copyText(msg)) ? t('Testo copiato') : t('Copia non riuscita'))}><Copy size={14} />{t('Copia testo')}</button>
              </div>
            </article>
          )
        })}
        {rows.length > 0 && (
          <p className="flex items-center justify-between rounded-2xl bg-brand/10 px-3 py-2.5 font-bold" data-testid="recap-sum">
            <span>{t('Totale del mese')} · {countLabel(lessons, allGroups)}</span>
            <span>{fmtMoney(total)}</span>
          </p>
        )}
        <p className="text-xs text-muted">{t('Contano le sessioni completate o parziali. Le tariffe restano solo nel tuo registro, l’atleta non le vede.')}</p>
      </div>
    </Sheet>
  )
}
