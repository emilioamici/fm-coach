import { m } from 'framer-motion'
import { CalendarDays, ChartNoAxesColumn, ClipboardList, Flame, User, Users } from 'lucide-react'
import { t } from '../i18n'
import type { UserRole } from '../types'

/** 'team' = Progressi dell'atleta; 'groups' e 'athletes' = le due schede del coach */
export type Tab = 'today' | 'plan' | 'team' | 'groups' | 'athletes' | 'sheets'

export function BottomNav({ tab, onChange, role }: { tab: Tab; onChange: (t: Tab) => void; role: UserRole }) {
  const items: { id: Tab; label: string; icon: typeof Flame }[] = [
    { id: 'today', label: t('Oggi'), icon: Flame },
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
      {/* Scroll edge inferiore (senza backdrop-filter): attenua il contenuto che scorre dietro la barra flottante su mobile e iPad portrait */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 lg:hidden"
        style={{ background: 'linear-gradient(to top, rgb(var(--bg) / 0.88) 0%, rgb(var(--bg) / 0.45) 45%, transparent 100%)' }}
      />
      <nav
        data-tour="nav"
        aria-label={t('Navigazione')}
        className={`glass fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center gap-1 !rounded-full p-1.5 lg:inset-x-auto lg:bottom-auto lg:left-6 lg:top-6 lg:mx-0 lg:w-56 lg:max-w-none lg:grid lg:grid-cols-1 lg:!rounded-panel lg:p-2`}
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
            className={`relative flex min-w-0 items-center justify-center gap-0.5 rounded-full px-2 py-3 transition-[flex-grow,transform,color] duration-200 ease-glass active:scale-[0.94] lg:flex-none lg:justify-start lg:gap-3 lg:px-4 lg:py-3 ${
              on ? 'flex-[1.7] text-brand lg:flex-none' : 'flex-1 text-muted'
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
            {/* su telefono e iPad portrait solo icone; il nome resta per i lettori di schermo e nella sidebar su desktop/iPad landscape */}
            <span className="sr-only relative text-sm font-semibold lg:not-sr-only">{it.label}</span>
          </button>
        )
      })}
      </nav>
    </>
  )
}
