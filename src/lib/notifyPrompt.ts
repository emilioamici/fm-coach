import { permission, pushSupported } from '../services/pushService'
import { workerUrl } from '../services/workerService'

/** Richiesta del permesso per le notifiche, la prima cosa dopo l'accesso: una volta sola, solo se serve e solo con un tocco dell'utente. */
const ASKED = 'trainer:notify_asked'
export const notifyAsked = (): boolean => { try { return localStorage.getItem(ASKED) === '1' } catch { return false } }
export const markNotifyAsked = (): void => { try { localStorage.setItem(ASKED, '1') } catch { /* storage non disponibile */ } }

/** Va chiesto? (puro, testato) Su iPhone `supported` è vero solo nell'app aggiunta alla Home (iOS 16.4+): fuori, il permesso non esiste. */
export const shouldAskNotifications = (o: { supported: boolean; serverPush: boolean; permission: NotificationPermission | 'denied'; asked: boolean }): boolean =>
  o.supported && o.serverPush && o.permission === 'default' && !o.asked

export const notifyEligible = (serverPushOff: boolean): boolean =>
  shouldAskNotifications({ supported: pushSupported(), serverPush: !!workerUrl() && !serverPushOff, permission: permission(), asked: notifyAsked() })
