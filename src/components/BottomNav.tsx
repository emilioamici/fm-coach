import { m } from 'framer-motion'
import { CalendarCheck, CalendarDays, ChartNoAxesColumn, ClipboardList, User, Users } from 'lucide-react'
import { t } from '../i18n'
import type { UserRole } from '../types'

/** 'team' = Progressi dell'atleta; 'groups' e 'athletes' = le due schede del coach */
export type Tab = 'today' | 'plan' | 'team' | 'groups' | 'athletes' | 'sheets'

export function BottomNav({ tab, onChange, role }: { tab: Tab; onChange: (t: Tab) => void; role: UserRole }) {
  const items: { id: Tab; label: string; icon: typeof CalendarCheck }[] = [
    { id: 'today', label: t('Oggi'), icon: CalendarCheck },
    { id: 'plan', label: t('Piano'), icon: CalendarDays },
    ...(role === 'coach'
      ? [
          { id: 'groups' as Tab, label: t('Gruppi'), icon: Users },
          { id: 'athletes' as Tab, label: t('Atleti'), icon: User },
        ]
      : [{ id: 'team' as Tab, label: t('Progressi'), icon: ChartNoAxesColumn }]),
    { id: 'sheets', label: t('Schede'), icon: ClipboardList },
  ]
  return (
    <>
      {/* Scroll edge inferiore (senza backdrop-filter): attenua il contenuto che scorre dietro la barra flottante su mobile */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 md:hidden"
        style={{ background: 'linear-gradient(to top, rgb(var(--bg) / 0.88) 0%, rgb(var(--bg) / 0.45) 45%, transparent 100%)' }}
      />
      <nav
        data-tour="nav"
        aria-label={t('Navigazione')}
        className={`glass fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-1 !rounded-full p-1.5 md:inset-x-auto md:bottom-auto md:left-6 md:top-6 md:mx-0 md:w-56 md:max-w-none md:grid md:grid-cols-1 md:!rounded-panel md:p-2`}
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
      {items.map((it) => {
        const on = tab === it.id
        const Icon = it.icon
        return (
          <button
            key={it.id}
            onClick={() => onChange(it.id)}
            aria-current={on ? 'page' : undefined}
            aria-label={it.label}
            className={`relative flex min-w-0 items-center justify-center gap-0.5 rounded-full px-2 py-3 transition-[flex-grow,transform,color] duration-200 ease-glass active:scale-[0.94] md:flex-none md:justify-start md:gap-3 md:px-4 md:py-3 ${
              on ? 'flex-[1.7] text-brand md:flex-none' : 'flex-1 text-muted'
            }`}
          >
            {on && (
              <m.span
                layoutId="nav-drop"
                className="glass-active absolute inset-0 rounded-full"
                transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.9 }}
              />
            )}
            <Icon size={24} strokeWidth={on ? 2.5 : 2} className="relative" />
            {/* su telefono solo icone (come le app di sistema); il nome resta per i lettori di schermo e nella barra laterale del computer */}
            <span className="sr-only relative text-sm font-semibold md:not-sr-only">{it.label}</span>
          </button>
        )
      })}
      </nav>
    </>
  )
}
