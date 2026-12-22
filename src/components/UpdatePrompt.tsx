import { useEffect, useRef } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { canReloadNow } from '../lib/updateGuard'

const HOUR = 60 * 60 * 1000
/** Entro questi ms dall'apertura, se l'utente non ha ancora toccato nulla, l'aggiornamento si applica subito. */
const STARTUP_WINDOW = 10_000

/**
 * Aggiornamento automatico (nessun avviso, nessun tasto): cerca una nuova versione all'apertura, ogni ora e quando l'app
 * torna in primo piano. La nuova versione si applica da sola nei momenti sicuri: appena aperta l'app (prima che l'utente
 * tocchi qualcosa) oppure quando l'app va in background. Mai mentre c'è un timer aperto o una bozza di testo (vedi updateGuard).
 */
export function UpdatePrompt() {
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) { registration.current = reg },
  })
  const pending = useRef(false)
  const touched = useRef(false)
  const openedAt = useRef(Date.now())
  pending.current = needRefresh
  const apply = useRef(updateServiceWorker)
  apply.current = updateServiceWorker

  // nuova versione appena rilevata: se siamo all'avvio e l'utente non ha toccato nulla, aggiorna subito
  useEffect(() => {
    if (needRefresh && !touched.current && Date.now() - openedAt.current < STARTUP_WINDOW && canReloadNow()) void apply.current(true)
  }, [needRefresh])

  useEffect(() => {
    const markTouched = () => { touched.current = true }
    const check = () => { void registration.current?.update().catch(() => undefined) }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (pending.current && canReloadNow()) void apply.current(true)
      } else check()
    }
    const timer = setInterval(check, HOUR)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pointerdown', markTouched, { once: true, passive: true })
    window.addEventListener('keydown', markTouched, { once: true })
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointerdown', markTouched)
      window.removeEventListener('keydown', markTouched)
    }
  }, [])
  return null
}
