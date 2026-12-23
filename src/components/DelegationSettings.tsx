import { useState } from 'react'
import { LogOut, ShieldCheck, UserCog, X } from 'lucide-react'
import { t } from '../i18n'
import { useEngine } from '../state/store'
import { Accordion, Notice } from './ui'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Impostazioni → Delega (coach): chi può agire come te. */
export function DelegateSettings() {
  const e = useEngine()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  if (e.role !== 'coach' || e.impersonating) return null
  const save = async (list: string[]) => {
    setBusy(true); setErr('')
    try { await e.saveDelegates(list); setEmail('') } catch (x) { setErr(x instanceof Error ? x.message : String(x)) }
    setBusy(false)
  }
  const add = () => {
    const v = email.trim().toLowerCase()
    if (!EMAIL.test(v)) { setErr(t('Scrivi un’email Google valida.')); return }
    if (v === e.account?.email) { setErr(t('Non puoi delegare te stesso.')); return }
    if (e.delegates.includes(v)) { setEmail(''); return }
    void save([...e.delegates, v])
  }
  return (
    <Accordion id="delegate" icon={<UserCog size={22} />} title={t('Delega')} summary={e.delegates.length ? t('{n} delegati', { n: e.delegates.length }) : t('Nessun delegato')}>
      <p className="text-xs text-muted">{t('Un account delegato può agire come te: dalle sue impostazioni tocca «Impersona Coach» e vede e modifica i tuoi atleti, i piani e le schede. Puoi toglierlo quando vuoi.')}</p>
      {!e.delegationReady() && <Notice kind="warn">{t('La delega richiede il server (Worker) e l’accesso persistente a Google.')}</Notice>}
      {e.delegates.map((d) => (
        <div key={d} className="flex items-center justify-between gap-2 rounded-2xl bg-bg p-3">
          <span className="min-w-0 truncate text-sm font-semibold">{d}</span>
          <button type="button" className="btn btn-soft !px-2 !py-1.5" disabled={busy} aria-label={t('Togli {email}', { email: d })} onClick={() => void save(e.delegates.filter((x) => x !== d))}><X size={16} /></button>
        </div>
      ))}
      <div className="flex gap-2">
        <input className="input min-w-0 flex-1" type="email" inputMode="email" autoCapitalize="none" placeholder={t('Email Google del delegato')} value={email} onChange={(ev) => setEmail(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') add() }} />
        <button type="button" className="btn btn-primary" disabled={busy || !email.trim() || !e.delegationReady()} onClick={add}>{t('Aggiungi')}</button>
      </div>
      {err && <Notice kind="warn">{err}</Notice>}
    </Accordion>
  )
}

/** Impostazioni → Impersona Coach (delegato) e, durante la delega, il tasto per uscire. */
export function ImpersonateSettings() {
  const e = useEngine()
  const [busy, setBusy] = useState(false)
  if (e.impersonating) {
    return (
      <Accordion id="impersonate" icon={<ShieldCheck size={22} />} title={t('Stai agendo come il coach')} summary={e.impersonating} defaultOpen>
        <p className="text-xs text-muted">{t('Stai usando l’app come {coach}: vedi e modifichi i suoi atleti. Le tue impostazioni e i tuoi piani restano al sicuro.', { coach: e.impersonating })}</p>
        <button type="button" className="btn btn-soft w-full" disabled={busy} onClick={() => { setBusy(true); void e.leaveImpersonation() }}><LogOut size={16} /> {t('Esci da Impersona Coach')}</button>
      </Accordion>
    )
  }
  if (!e.coachesDelegating.length) return null
  return (
    <Accordion id="impersonate" icon={<ShieldCheck size={22} />} title={t('Delega ricevuta')} summary={e.coachesDelegating.join(', ')} defaultOpen>
      <p className="text-xs text-muted">{t('Il coach ti ha delegato: puoi agire al suo posto, con i suoi atleti e i suoi piani.')}</p>
      {e.coachesDelegating.map((c) => (
        <button key={c} type="button" className="btn btn-primary w-full" disabled={busy} onClick={() => { setBusy(true); void e.impersonate(c).finally(() => setBusy(false)) }}>
          <UserCog size={16} /> {t('Impersona Coach')}{e.coachesDelegating.length > 1 ? ` · ${c}` : ''}
        </button>
      ))}
    </Accordion>
  )
}

/** Avviso in alto mentre si agisce come il coach. */
export function ImpersonationBanner() {
  const e = useEngine()
  if (!e.impersonating) return null
  return (
    <div className="card mb-3 flex items-center gap-3 p-3" role="status">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand"><ShieldCheck size={18} /></span>
      <p className="min-w-0 flex-1 truncate text-sm font-bold leading-tight">{t('Stai agendo come {coach}', { coach: e.impersonating })}</p>
      <button type="button" className="btn btn-soft !px-3 !py-1.5 !text-xs font-bold" onClick={() => void e.leaveImpersonation()}>{t('Esci')}</button>
    </div>
  )
}
