import { useState } from 'react'
import { ArrowDownToLine, ArrowRight, Copy } from 'lucide-react'
import { t } from '../i18n'
import { addDays, fmtWeekRange } from '../lib/dates'
import type { Source } from '../types'
import { Field, Sheet } from './ui'

export type CopyWeekAction = { kind: 'prev' } | { kind: 'next' } | { kind: 'other'; targetId: string; offsetWeeks: 0 | 1 }

/** «Copia settimana»: dalla settimana prima a questa, da questa alla prossima, o da questa a un altro atleta o gruppo. */
export function CopyWeekSheet({ open, week, targets, onCopy, onClose }: { open: boolean; week: string; targets: Source[]; onCopy: (a: CopyWeekAction) => void; onClose: () => void }) {
  const [target, setTarget] = useState('')
  const [offset, setOffset] = useState<0 | 1>(0)
  const item = 'flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left active:bg-line/30'
  const go = (a: CopyWeekAction) => { onCopy(a); onClose() }
  return (
    <Sheet open={open} onClose={onClose} title={t('Copia settimana')}>
      <div className="space-y-2 px-5 pb-4">
        <button className={item} onClick={() => go({ kind: 'prev' })}>
          <ArrowDownToLine size={18} className="shrink-0 text-brand" />
          <span><span className="block font-bold">{t('Copia qui la settimana precedente')}</span><span className="text-xs text-muted">{fmtWeekRange(addDays(week, -7))} → {fmtWeekRange(week)}</span></span>
        </button>
        <button className={item} onClick={() => go({ kind: 'next' })}>
          <ArrowRight size={18} className="shrink-0 text-brand" />
          <span><span className="block font-bold">{t('Copia questa settimana nella prossima')}</span><span className="text-xs text-muted">{fmtWeekRange(week)} → {fmtWeekRange(addDays(week, 7))}</span></span>
        </button>
        {targets.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-line bg-surface p-3">
            <p className="font-bold">{t('Copia questa settimana in un altro piano')}</p>
            <Field label={t('Atleta o gruppo')}>
              <select className="input" value={target} aria-label={t('Atleta o gruppo')} onChange={(e) => setTarget(e.target.value)}>
                <option value="">—</option>
                {targets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label={t('Settimana di arrivo')}>
              <select className="input" value={offset} aria-label={t('Settimana di arrivo')} onChange={(e) => setOffset(e.target.value === '1' ? 1 : 0)}>
                <option value={0}>{t('La stessa')} ({fmtWeekRange(week)})</option>
                <option value={1}>{t('La prossima')} ({fmtWeekRange(addDays(week, 7))})</option>
              </select>
            </Field>
            <button className="btn btn-primary w-full" disabled={!target} onClick={() => go({ kind: 'other', targetId: target, offsetWeeks: offset })}><Copy size={16} />{t('Copia')}</button>
          </div>
        )}
        <p className="text-xs text-muted">{t('Si copiano gli allenamenti con i blocchi e le note; stato, feedback e presenze ripartono da zero.')}</p>
      </div>
    </Sheet>
  )
}
