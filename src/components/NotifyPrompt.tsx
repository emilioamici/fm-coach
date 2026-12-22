import { useState } from 'react'
import { Bell } from 'lucide-react'
import { t } from '../i18n'
import { markNotifyAsked } from '../lib/notifyPrompt'
import { useEngine } from '../state/store'
import { Background } from './ui'

/** Subito dopo l'accesso: chiede di attivare le notifiche. Il permesso del browser parte solo dal tocco su «Attiva notifiche» (su iPhone è obbligatorio). */
export function NotifyPrompt({ onDone }: { onDone: () => void }) {
  const e = useEngine()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const finish = () => { markNotifyAsked(); onDone() }
  const enable = async () => {
    setBusy(true); setErr('')
    const r = await e.setPush(true)
    setBusy(false)
    if (r) setErr(r); else finish()
  }
  return (
    <div className="fixed inset-0 z-[75] overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label={t('Attiva le notifiche')}>
      <Background />
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        <div className="glass-strong space-y-4 rounded-panel p-5 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand/15 text-brand"><Bell size={32} /></span>
          <h1 className="text-2xl font-extrabold tracking-tight">{t('Attiva le notifiche')}</h1>
          <p className="text-sm text-muted">{t('Il coach ti avvisa dei cambi di piano; l’atleta avvisa il coach dei completamenti.')}</p>
          {err && <p className="rounded-xl bg-bg p-3 text-xs text-muted" role="alert">{err}</p>}
          <div className="space-y-2">
            <button type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => void enable()}>{t('Attiva notifiche')}</button>
            <button type="button" className="w-full py-1.5 text-sm font-semibold text-muted" onClick={finish}>{t('Non ora')}</button>
          </div>
          <p className="text-xs text-muted">{t('Puoi cambiare idea in Impostazioni → Notifiche.')}</p>
        </div>
      </div>
    </div>
  )
}
