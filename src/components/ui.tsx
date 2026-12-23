import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PALETTES, usePalette } from '../lib/palette'
import { useNostalgia } from '../lib/nostalgia'
import { Mascot } from './Mascot'
import { AnimatePresence, animate, m, useMotionValue } from 'framer-motion'
import { Check, ChevronDown, X, type LucideIcon } from 'lucide-react'
import { t } from '../i18n'
import { useEngine } from '../state/store'

// ---------- sfondo vivo ----------
export function Background() {
  return (
    <>
    {/* striscia piena sotto la barra di stato (iPhone, app installata): il contenuto che scorre non ci passa sotto, quindi non viene sfocato */}
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[45] bg-bg" style={{ height: 'env(safe-area-inset-top)' }} />
    {/* sfumatura morbida sotto la striscia: niente stacco netto tra barra di stato e sfondo */}
    <div aria-hidden className="pointer-events-none fixed inset-x-0 z-[45] h-6 bg-gradient-to-b from-bg to-transparent" style={{ top: 'env(safe-area-inset-top)' }} />
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 top-0 -z-10 overflow-hidden">
      {/* mesh statico: gradienti radiali morbidi che danno profondità sotto i pannelli di vetro */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 45% at 12% 8%, rgb(var(--blob-a)) 0%, transparent 70%), radial-gradient(55% 40% at 92% 30%, rgb(var(--blob-b)) 0%, transparent 72%), radial-gradient(70% 50% at 40% 100%, rgb(var(--blob-c)) 0%, transparent 70%)',
        }}
      />
      {/* macchie in deriva lentissima (ferme con «Riduci movimento») */}
      <div className="absolute -left-24 top-8 h-96 w-96 animate-float1 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-a))' }} />
      <div className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] animate-float2 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-b))' }} />
      <div className="absolute -bottom-32 left-1/4 h-[30rem] w-[30rem] animate-float3 rounded-full blur-3xl" style={{ background: 'rgb(var(--blob-c))' }} />
    </div>
    </>
  )
}

// ---------- logo ----------
export function Logo({ className = '' }: { className?: string }) {
  const pal = usePalette()
  const nostalgia = useNostalgia()
  if (nostalgia) {
    return <img src={`${import.meta.env.BASE_URL}brand/luce-gold.png`} alt="LUCE" className={`h-12 w-12 shrink-0 object-contain ${className}`} />
  }
  const custom = PALETTES.find((p) => p.id === pal && p.logo)
  if (custom?.logo) {
    return <img src={`${import.meta.env.BASE_URL}${custom.logo}`} alt={custom.it} className={`h-12 w-12 shrink-0 object-contain ${className}`} />
  }
  return (
    <div className={`flex min-w-0 items-center gap-2 ${className}`} role="img" aria-label="FM Coach">
      <Mascot who="coach" kind="bust" fade className="h-10 w-auto shrink-0" />
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Coach</span>
        <span className="block truncate text-[13px] font-extrabold tracking-tight text-ink">Francesco Marziali</span>
      </span>
    </div>
  )
}

export function EmptyState({ title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-5 py-8 text-center">
      <Mascot pose="vuoto" kind="bust" fade className="mb-2 h-28" />
      <p className="font-bold">{title}</p>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// ---------- foglio (bottom sheet) ----------
let activeSheetsCount = 0
let savedBodyOverflow = ''

function lockBody() {
  if (activeSheetsCount === 0) {
    savedBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  activeSheetsCount++
}

function unlockBody() {
  activeSheetsCount = Math.max(0, activeSheetsCount - 1)
  if (activeSheetsCount === 0) {
    document.body.style.overflow = savedBodyOverflow
  }
}

/** Posto in testata (a destra) dove i moduli con stato proprio mettono il check «Salva». */
const SaveSlotCtx = createContext<HTMLElement | null>(null)

/** Check tondo in alto a destra del foglio: sostituisce il tasto «Salva» in fondo al modulo. */
export function SheetSave({ onClick, disabled, label }: { onClick: () => void; disabled?: boolean; label?: string }) {
  const slot = useContext(SaveSlotCtx)
  if (!slot) return null
  return createPortal(
    <button type="button" className="icon-check" onClick={onClick} disabled={disabled} aria-label={label ?? t('Salva')} title={label ?? t('Salva')}><Check size={20} strokeWidth={2.4} /></button>,
    slot,
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  headerExtra,
  headerAction,
  onSave,
  saveDisabled,
  saveLabel,
  footer,
  zIndex = 50,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  headerExtra?: ReactNode
  /** tasto tondo accanto alla X, all'altezza del titolo */
  headerAction?: ReactNode
  /** modulo semplice: mostra il check «Salva» in alto a destra (chi ha stato proprio usa <SheetSave> dentro il foglio) */
  onSave?: () => void
  saveDisabled?: boolean
  saveLabel?: string
  footer?: ReactNode
  zIndex?: number
}) {
  const dragY = useMotionValue(0)
  const [saveSlot, setSaveSlot] = useState<HTMLElement | null>(null)
  const [vpHeight, setVpHeight] = useState<number | null>(null)
  const [vpOffsetTop, setVpOffsetTop] = useState(0)

  useEffect(() => {
    if (!open) return
    lockBody()
    return () => {
      unlockBody()
    }
  }, [open])

  useEffect(() => {
    if (!open) {
      setVpHeight(null)
      setVpOffsetTop(0)
      return
    }
    const vp = window.visualViewport
    if (!vp) return

    const handleViewport = () => {
      setVpHeight(vp.height)
      setVpOffsetTop(vp.offsetTop)
    }

    handleViewport()
    vp.addEventListener('resize', handleViewport)
    vp.addEventListener('scroll', handleViewport)
    return () => {
      vp.removeEventListener('resize', handleViewport)
      vp.removeEventListener('scroll', handleViewport)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const drag = { startY: 0, startT: 0, active: false }
  const down = (e: React.PointerEvent) => { drag.active = true; drag.startY = e.clientY; drag.startT = e.timeStamp; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) }
  const move = (e: React.PointerEvent) => { if (drag.active) dragY.set(Math.max(0, e.clientY - drag.startY)) }
  const up = (e: React.PointerEvent) => {
    if (!drag.active) return
    drag.active = false
    const dy = e.clientY - drag.startY
    const v = dy / Math.max(1, e.timeStamp - drag.startT)
    if (dy > 120 || v > 0.6) onClose()
    else animate(dragY, 0, { type: 'spring', stiffness: 380, damping: 38 })
  }
  useEffect(() => { if (open) dragY.set(0) }, [open, dragY])

  // in un portal: il filtro dell'animazione di pagina creerebbe un contesto per gli elementi fixed
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-x-0 flex items-end justify-center md:items-center ${!vpHeight ? 'inset-y-0' : ''}`}
          style={{
            zIndex,
            top: vpOffsetTop > 0 ? `${vpOffsetTop}px` : 0,
            height: vpHeight ? `${vpHeight}px` : undefined,
          }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <m.div className="scrim-glass absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} onClick={onClose} />
          {/* entrata elastica (molla poco smorzata), uscita rapida */}
          <m.div className="relative w-full max-w-lg overflow-x-hidden md:px-0" initial={{ y: 72, scale: 0.98, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: '100%', opacity: 0, transition: { duration: 0.24, ease: [0.22, 1, 0.36, 1] } }} transition={{ type: 'spring', stiffness: 300, damping: 26, mass: 0.9 }}>
            <m.div
              style={{
                y: dragY,
                maxHeight: vpHeight ? `${Math.min(vpHeight * 0.94, window.innerHeight * 0.92)}px` : undefined,
              }}
              className="glass-strong flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-panel md:rounded-panel"
            >
              <div className="flex touch-none justify-center pb-1 pt-2.5" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                <div className="h-1.5 w-10 rounded-full bg-muted/40" />
              </div>
              <div className="flex items-center gap-3 px-5 pb-2 pt-1">
                <button className="icon-btn shrink-0" onClick={onClose} aria-label={t('Chiudi')}><X size={18} /></button>
                <h2 className="min-w-0 flex-1 text-xl font-bold tracking-tight">{title}</h2>
                <div className="flex shrink-0 items-center gap-2">
                  {headerAction}
                  {onSave && <button type="button" className="icon-check" onClick={onSave} disabled={saveDisabled} aria-label={saveLabel ?? t('Salva')} title={saveLabel ?? t('Salva')}><Check size={20} strokeWidth={2.4} /></button>}
                  <span ref={setSaveSlot} className="contents" />
                </div>
              </div>
              {headerExtra && <div className="border-b border-line/40 px-5 pb-3">{headerExtra}</div>}
              <div
                className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pb-4"
                onFocusCapture={(e) => {
                  const target = e.target as HTMLElement
                  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
                    setTimeout(() => {
                      target.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
                    }, 250)
                  }
                }}
              >
                <SaveSlotCtx.Provider value={saveSlot}>{children}</SaveSlotCtx.Provider>
              </div>
              {footer && <div className="pb-safe border-t border-line/40 px-5 pb-4 pt-3">{footer}</div>}
            </m.div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function Confirm({ open, title, text, confirmLabel, onConfirm, onClose, zIndex }: { open: boolean; title: string; text?: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; /** sopra un altro foglio (es. un elenco a z-index 60) */ zIndex?: number }) {
  return (
    <Sheet open={open} onClose={onClose} title={title} zIndex={zIndex}
      footer={<div className="flex gap-2"><button className="btn btn-soft flex-1" onClick={onClose}>{t('Annulla')}</button><button className="btn btn-danger flex-1" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button></div>}>
      {text && <p className="text-sm text-muted">{text}</p>}
    </Sheet>
  )
}

// ---------- accordion ----------
const accKey = (id: string) => `trainer:acc:${id}`
export function Accordion({ id, icon, title, summary, children, defaultOpen = false }: { id: string; icon: ReactNode; title: string; summary?: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(() => { try { const v = localStorage.getItem(accKey(id)); return v === null ? defaultOpen : v === '1' } catch { return defaultOpen } })
  const toggle = () => { setOpen(!open); try { localStorage.setItem(accKey(id), open ? '0' : '1') } catch { /* ignora */ } }
  const cid = useId()
  return (
    <section className="card overflow-hidden">
      <button className="flex w-full items-center gap-3 p-4 text-left transition-colors duration-150 ease-glass active:bg-ink/5" onClick={toggle} aria-expanded={open} aria-controls={cid}>
        <span className="text-brand">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{title}</span>
          {!open && summary && <span className="block truncate text-xs text-muted">{summary}</span>}
        </span>
        <ChevronDown size={20} className={`text-muted transition-transform duration-200 ease-glass ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id={cid} className="space-y-3 border-t border-line/40 p-4">{children}</div>}
    </section>
  )
}

/** Sezione collassabile compatta (dentro fogli e schede). Lo stato aperto/chiuso si ricorda sul dispositivo. */
export function Fold({ id, icon, title, summary, children, defaultOpen = false }: { id: string; icon: ReactNode; title: string; summary?: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(() => { try { const v = localStorage.getItem(accKey(id)); return v === null ? defaultOpen : v === '1' } catch { return defaultOpen } })
  const toggle = () => { setOpen(!open); try { localStorage.setItem(accKey(id), open ? '0' : '1') } catch { /* ignora */ } }
  const cid = useId()
  return (
    <section className="glass-inset overflow-hidden">
      <button type="button" className="flex min-h-12 w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors duration-150 ease-glass active:bg-ink/5" onClick={toggle} aria-expanded={open} aria-controls={cid}>
        <span className="shrink-0 text-brand">{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          {!open && summary && <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-xs text-muted">{summary}</span>}
        </span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform duration-200 ease-glass ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div id={cid} className="space-y-3 border-t border-line/40 p-3.5">{children}</div>}
    </section>
  )
}

// ---------- controlli ----------
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`relative h-[26px] w-[46px] shrink-0 rounded-full transition-colors duration-200 ease-glass ${checked ? 'bg-brand' : 'bg-ink/15'}`}
      style={{ boxShadow: 'inset 0 1px 2px rgb(0 0 0 / 0.12)' }}>
      <span className={`seg-thumb absolute left-[3px] top-[3px] h-5 w-5 rounded-full !bg-white ${checked ? 'translate-x-5' : ''}`} />
    </button>
  )
}

export function Segmented<V extends string>({ value, options, onChange }: { id?: string; value: V; options: { value: V; label: string }[]; onChange: (v: V) => void }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value))
  // indicatore con sola transizione CSS: un layoutId dentro una pagina che esce (AnimatePresence) ne bloccava l'uscita
  return (
    <div className="seg-track rounded-full p-1" role="tablist">
      <div className="relative flex">
        <span aria-hidden className="seg-thumb absolute inset-y-0 left-0 rounded-full" style={{ width: `${100 / options.length}%`, transform: `translateX(${idx * 100}%)` }} />
        {options.map((o) => (
          <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)} className={`relative z-10 flex-1 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors duration-200 ease-glass ${value === o.value ? 'text-ink' : 'text-muted'}`}>{o.label}</button>
        ))}
      </div>
    </div>
  )
}

export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block"><span className="label">{label}</span>{children}</label>
)

export const Badge = ({ className, children }: { className: string; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${className}`}>{children}</span>
)

export const Notice = ({ kind, children }: { kind: 'exp' | 'inc' | 'warn' | 'trf'; children: ReactNode }) => {
  const c = { exp: 'bg-exp/15 text-exp', inc: 'bg-inc/15 text-inc', warn: 'bg-warn/15 text-warn', trf: 'bg-trf/15 text-trf' }[kind]
  return <p className={`rounded-inset p-3 text-sm ${c}`}>{children}</p>
}

export const OptionRow = ({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) => (
  <button onClick={onClick} className={`glass-inset flex w-full items-center gap-3 p-3 text-left transition-[transform,background-color,border-color] duration-150 ease-glass active:scale-[0.98] ${selected ? '!border-brand/70 !bg-brand/10' : ''}`}>
    <div className="min-w-0 flex-1">{children}</div>
    {selected && <Check size={18} className="text-brand" />}
  </button>
)

// ---------- avvisi (toast) ----------
export function ToastHost() {
  const e = useEngine()
  const [shown, setShown] = useState<typeof e.toast>(null)
  useEffect(() => {
    if (!e.toast) return
    setShown(e.toast)
    const id = setTimeout(() => setShown(null), e.toast.action ? 5500 : 4000)
    return () => clearTimeout(id)
  }, [e.toast])
  const color = shown?.kind === 'err' ? 'text-exp' : shown?.kind === 'info' ? 'text-trf' : 'text-inc'
  return (
    <div className="pointer-events-none fixed inset-x-4 top-0 z-[70] flex justify-center pt-safe">
      <AnimatePresence>
        {shown && (
          <m.div key={shown.id} role="status" initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 12, scale: 1 }} exit={{ opacity: 0, y: -20 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className={`glass pointer-events-auto flex max-w-md items-center gap-3 rounded-card px-4 py-3 text-sm font-semibold ${color}`}>
            <span className="min-w-0 flex-1">{shown.msg}</span>
            {shown.action && (
              <button
                type="button"
                className="shrink-0 rounded-full bg-brand/15 px-3 py-1 text-xs font-bold text-brand transition active:scale-95"
                onClick={() => { shown.action?.onClick(); setShown(null) }}
              >
                {shown.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Elemento fisso rispetto alla finestra (es. il FAB), fuori dalla pagina animata. */
export const Fixed = ({ children }: { children: ReactNode }) => createPortal(children, document.body)

export const PageHeader = ({
  title,
  sub,
  action,
  showLogo = false,
}: {
  title: string
  sub?: string
  action?: ReactNode
  showLogo?: boolean
}) => (
  <header className="pb-3 pt-2">
    {showLogo && (
      <div className="flex items-center justify-between gap-3 pb-2 pt-1">
        <Logo />
      </div>
    )}
    <div className="flex items-center justify-between gap-3">
      <h1 className="title-xl min-w-0 flex-1">{title}</h1>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {sub && <p className="mt-0.5 truncate text-sm text-muted">{sub}</p>}
  </header>
)

