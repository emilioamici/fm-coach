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
        className="bottom-edge pointer-events-none fixed inset-x-0 bottom-0 z-[29] h-28 lg:hidden"
      />
      <nav
        data-tour="nav"
        aria-label={t('Navigazione')}
        className={`nav-bar glass fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md items-center !rounded-full p-1 lg:inset-x-auto lg:gap-1 lg:bottom-auto lg:left-6 lg:top-6 lg:mx-0 lg:w-56 lg:max-w-none lg:grid lg:grid-cols-1 lg:!rounded-panel lg:p-2`}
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
            className="nav-item relative flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-full px-1 py-2 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:py-3"
          >
            {on && (
              <m.span
                layoutId="nav-drop"
                className="glass-active absolute inset-0 rounded-full"
                transition={{ type: 'spring', stiffness: 420, damping: 30, mass: 0.9 }}
              />
            )}
            <Icon size={23} strokeWidth={on ? 2.4 : 1.9} className="relative shrink-0" />
            {/* nome sotto l'icona (accanto nella barra laterale); scorrendo verso il basso la barra si stringe e resta l'icona */}
            <span className="nav-label relative mt-0.5 max-w-full truncate text-[11px] font-semibold leading-4 lg:mt-0 lg:!max-h-none lg:text-sm lg:leading-5">{it.label}</span>
          </button>
        )
      })}
      </nav>
    </>
  )
}
