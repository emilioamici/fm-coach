import { FlaskConical } from 'lucide-react'
import { t } from '../i18n'
import { useEngine } from '../state/store'

/** Avviso in alto quando si stanno guardando i dati demo, con il tasto per toglierli. */
export function DemoBanner() {
  const e = useEngine()
  if (e.active()?.kind !== 'demo') return null
  return (
    <div className="card mb-3 flex items-center gap-3 p-3" role="status">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand"><FlaskConical size={18} /></span>
      <p className="min-w-0 flex-1 text-sm font-bold leading-tight">{t('Stai vedendo dati demo')}</p>
      <button type="button" className="btn btn-soft !px-3 !py-1.5 !text-xs font-bold" onClick={() => e.setDemo(false)}>{t('Togli i dati demo')}</button>
    </div>
  )
}
