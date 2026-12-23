import { useState } from 'react'
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CircleAlert,
  Cloud,
  Dumbbell,
  RefreshCw,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { t } from '../i18n'
import { timeAgo } from '../lib/dates'
import { useNotifications, type AppNotification } from '../lib/notifications'
import { useActive } from './common'
import { Sheet } from './ui'

export function SyncPill() {
  const { e, src } = useActive()
  const st = src ? e.statusOf(src.id) : null
  const [spinning, setSpinning] = useState(false)

  const isSyncing = st?.status === 'syncing' || spinning
  const isAuthErr = st?.status === 'auth' || e.authState === 'expired'
  const isOffline = st?.status === 'offline'
  const anyDirty = e.sources().some((s) => e.statusOf(s.id).dirty)

  const handleClick = async () => {
    if (isAuthErr) {
      e.connect()
      return
    }
    setSpinning(true)
    try {
      await e.syncAll()
    } finally {
      setTimeout(() => setSpinning(false), 600)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      data-tour="sync"
      aria-label={anyDirty ? `${t('Sincronizza')} · ${t('Modifiche locali da sincronizzare')}` : t('Sincronizza')}
      title={anyDirty ? t('Modifiche locali da sincronizzare') : undefined}
      className={`hdr-circle`}
    >
      <span className="relative inline-flex shrink-0">
        {isSyncing ? (
          <RefreshCw size={19} strokeWidth={2} className="animate-spin text-warn" />
        ) : isAuthErr || isOffline ? (
          <CircleAlert size={19} strokeWidth={2} className="text-exp" />
        ) : (
          <span className="relative inline-flex text-inc">
            <Cloud size={21} strokeWidth={1.75} />
            <Check size={10} strokeWidth={3.5} className="absolute left-[6.5px] top-[6.5px]" />
          </span>
        )}
        {anyDirty && !isSyncing && !isAuthErr && (
          <span aria-hidden="true" data-testid="sync-dirty-dot" className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-warn ring-1 ring-surface" />
        )}
      </span>
    </button>
  )
}

export function NotificationBell({ onClick }: { onClick: () => void }) {
  const { unread } = useNotifications()

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={onClick}
        data-tour="notifications"
        aria-label={unread ? t('Notifiche ({n} non lette)', { n: unread }) : t('Notifiche')}
        className="hdr-circle"
      >
        <Bell size={19} strokeWidth={1.5} />
      </button>
      {unread > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C8143C] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-surface"
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </span>
  )
}

export function SettingsButton({ onClick }: { onClick: () => void }) {
  // icona a ingranaggio: l'avatar del coach sta già nel logo a sinistra, qui serve un simbolo chiaro per «Impostazioni»
  return (
    <button
      type="button"
      onClick={onClick}
      data-tour="settings"
      aria-label={t('Impostazioni')}
      className="hdr-circle"
    >
      <Settings size={19} strokeWidth={1.5} aria-hidden />
    </button>
  )
}

export function AiButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} data-tour="ai" aria-label={t('Assistente')} className="hdr-circle">
      <Sparkles size={19} strokeWidth={1.5} aria-hidden />
    </button>
  )
}

export function TopHeader({
  onOpenNotifications,
  onOpenSettings,
  onOpenAi,
}: {
  onOpenNotifications: () => void
  onOpenSettings: () => void
  /** presente solo se la chat IA è disponibile (coach, Worker con Workers AI) */
  onOpenAi?: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <SyncPill />
      {onOpenAi && <AiButton onClick={onOpenAi} />}
      <NotificationBell onClick={onOpenNotifications} />
      <SettingsButton onClick={onOpenSettings} />
    </div>
  )
}

function NotifIcon({ kind }: { kind: AppNotification['kind'] }) {
  switch (kind) {
    case 'feedback':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-inc/15 text-inc">
          <CheckCheck size={18} />
        </span>
      )
    case 'attendance':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warn/15 text-warn">
          <Users size={18} />
        </span>
      )
    case 'workout':
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand">
          <Dumbbell size={18} />
        </span>
      )
    default:
      return (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-line text-ink/80">
          <BellRing size={18} />
        </span>
      )
  }
}

export function NotificationCenter({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { notifications, unread, markRead, markAllRead, clearNotifications } = useNotifications()

  return (
    <Sheet open={open} onClose={onClose} title={t('Centro Notifiche')}>
      {notifications.length === 0 ? (
        <div className="py-10 text-center text-sm text-muted">
          <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-line/50 text-muted">
            <Bell size={24} />
          </span>
          <p className="font-semibold text-ink">{t('Nessuna notifica')}</p>
          <p className="mx-auto mt-1 max-w-xs text-xs">
            {t(
              'Qui riceverai gli aggiornamenti su feedback degli atleti, presenze dei gruppi e sincronizzazione.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3 pb-2">
          <ul className="-mx-2 divide-y divide-line/50">
            {notifications.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-line/30"
                  onClick={() => markRead(n.id)}
                >
                  <NotifIcon kind={n.kind} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.read ? 'font-medium text-ink' : 'font-bold text-ink'}`}>
                      {n.title}
                    </span>
                    <span className="block text-xs text-muted">{n.body}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">{timeAgo(n.at)}</span>
                  </span>
                  {!n.read && (
                    <span
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand"
                      aria-label={t('Non letta')}
                    />
                  )}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2 pt-2">
            <button
              type="button"
              className="btn btn-soft flex-1 !text-xs"
              disabled={unread === 0}
              onClick={markAllRead}
            >
              <Check size={14} />
              {t('Segna tutte come lette')}
            </button>
            <button
              type="button"
              className="btn btn-soft !text-xs text-muted"
              onClick={clearNotifications}
            >
              {t('Svuota')}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
