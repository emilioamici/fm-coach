import { useState } from 'react'
import { Cloud, CloudOff, FlaskConical, Link2, Loader2, TriangleAlert, User, Users, CircleAlert, Check, ChevronDown, Search } from 'lucide-react'
import { t, T } from '../i18n'
import { useEngine } from '../state/store'
import type { Source, SyncStatus, TrainingPlanDatabase } from '../types'
import { Badge, Sheet } from './ui'

const STATUS: Record<SyncStatus, { label: string; cls: string; icon: typeof Cloud }> = {
  local: { label: T('Solo su questo dispositivo'), cls: 'bg-line/60 text-ink/80', icon: CloudOff },
  syncing: { label: T('Sincronizzo…'), cls: 'bg-trf/15 text-trf', icon: Loader2 },
  synced: { label: T('Sincronizzato'), cls: 'bg-inc/15 text-inc', icon: Check },
  pending: { label: T('Modifiche da inviare'), cls: 'bg-warn/15 text-warn', icon: Cloud },
  offline: { label: T('Offline'), cls: 'bg-line/60 text-ink/80', icon: CloudOff },
  auth: { label: T('Accedi di nuovo'), cls: 'bg-warn/15 text-warn', icon: TriangleAlert },
  error: { label: T('Errore di sincronizzazione'), cls: 'bg-exp/15 text-exp', icon: CircleAlert },
}

export function SyncBadge({ status }: { status: SyncStatus }) {
  const s = STATUS[status]
  const Icon = s.icon
  return <Badge className={s.cls}><Icon size={12} className={status === 'syncing' ? 'animate-spin' : ''} />{t(s.label)}</Badge>
}

export const kindIcon = (s: Source) => (s.kind === 'demo' ? FlaskConical : s.kind === 'linked' ? Link2 : s.kind === 'coach-athlete' ? Users : User)

const RECENT_KEY = 'trainer:recent_sources'
const readRecent = (): string[] => { try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [] } catch { return [] } }
const pushRecent = (id: string) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 5))) } catch { /* ignora */ } }
/** Oltre questo numero di piani le «chip» in fila diventano scomode: si passa al selettore con ricerca. */
export const COMPACT_PICKER_FROM = 7
const sourceLabel = (s: Source) => (s.kind === 'demo' ? `${s.name} · ${t('demo')}` : s.name)

/** Selettore rapido del piano attivo (profilo dell'atleta nel ruolo coach; piano personale/del coach nel ruolo atleta). */
export function SourcePicker() {
  const e = useEngine()
  const list = e.sources()
  const active = e.active()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  if (list.length < 2) return null
  const pick = (id: string) => { pushRecent(id); e.setActive(id) }
  if (list.length < COMPACT_PICKER_FROM) {
    return (
      <div data-tour="source-picker" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label={t('Piano attivo')}>
        {list.map((s) => {
          const Icon = kindIcon(s)
          return (
            <button key={s.id} role="tab" aria-selected={active?.id === s.id} onClick={() => pick(s.id)} className={`chip ${active?.id === s.id ? 'chip-on' : ''}`}>
              <Icon size={14} />{sourceLabel(s)}
            </button>
          )
        })}
      </div>
    )
  }
  const recent = readRecent().map((id) => list.find((s) => s.id === id)).filter((s): s is Source => !!s && s.id !== active?.id).slice(0, 3)
  const needle = q.trim().toLowerCase()
  const shown = needle ? list.filter((s) => s.name.toLowerCase().includes(needle)) : list
  const ActiveIcon = active ? kindIcon(active) : Users
  const row = (s: Source) => {
    const Icon = kindIcon(s)
    return (
      <button key={s.id} className={`flex w-full items-center gap-3 rounded-inset glass-inset p-3 text-left active:bg-line/30 ${active?.id === s.id ? 'ring-1 ring-brand' : ''}`} onClick={() => { pick(s.id); setOpen(false); setQ('') }}>
        <Icon size={16} className="shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate font-semibold">{sourceLabel(s)}</span>{active?.id === s.id && <Check size={16} className="text-brand" />}
      </button>
    )
  }
  return (
    <div data-tour="source-picker" className="mb-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className="chip chip-on shrink-0" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`${t('Piano attivo')}: ${active ? sourceLabel(active) : ''}. ${t('Cambia piano')}`}>
          <ActiveIcon size={14} /><span className="max-w-[10rem] truncate">{active ? sourceLabel(active) : t('Piano attivo')}</span><ChevronDown size={14} />
        </button>
        {recent.map((s) => <button key={s.id} className="chip shrink-0" onClick={() => pick(s.id)}>{sourceLabel(s)}</button>)}
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Cambia piano')}>
        <div className="space-y-2 px-5 pb-4">
          <label className="relative block">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-9" type="search" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder={t('Cerca atleta o gruppo')} aria-label={t('Cerca atleta o gruppo')} />
          </label>
          {shown.map(row)}
          {shown.length === 0 && <p className="text-sm text-muted">{t('Nessun risultato')}</p>}
        </div>
      </Sheet>
    </div>
  )
}

/**
 * Componenti del gruppo da mostrare (presenti/assenti, conteggi). Chi è ATLETA di un gruppo del coach (piano collegato) non
 * deve vedere presenze e appartenenti: solo gli allenamenti. Il coach e il piano personale li vedono come prima.
 */
export const visibleMembers = (src: Source | null, db: TrainingPlanDatabase | null): string[] => (src?.kind === 'linked' ? [] : db?.athlete.members ?? [])

/** Piano attivo + permessi, per le pagine che lavorano su un solo piano. */
export function useActive() {
  const e = useEngine()
  const src = e.active()
  const db = src ? e.dbOf(src.id) : null
  return { e, src, db, canEdit: e.canEditPlan(src), canLog: e.canLog(src), role: e.role, members: visibleMembers(src, db) }
}
