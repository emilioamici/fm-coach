import { t } from '../i18n'
import type { Platform } from './walkthrough'

/**
 * Guida iniziale «Aggiungi l'app alla Home» (PWA), mostrata prima dell'accesso solo su iPhone/iPad e Android,
 * se l'app non è già installata. Una volta chiusa (o completata) non torna più; si rivede da Impostazioni → «Aggiungi alla schermata Home».
 */
export type GuideIcon = 'browser' | 'share' | 'add-square' | 'menu' | 'install' | 'check'
export interface GuideStep { icon: GuideIcon; title: string; body: string }
export type GuidePlatform = Exclude<Platform, 'other'>

/** Passi per il dispositivo (le stringhe seguono la lingua scelta). */
export const guideSteps = (p: GuidePlatform): GuideStep[] => p === 'ios' ? [
  { icon: 'browser', title: t('Apri in Safari'), body: t('Da altri browser la voce per aggiungere l’app potrebbe non comparire: apri questa pagina in Safari.') },
  { icon: 'share', title: t('Tocca Condividi'), body: t('È il quadrato con la freccia verso l’alto, nella barra in basso (o in alto su iPad).') },
  { icon: 'add-square', title: t('Aggiungi alla schermata Home'), body: t('Scorri l’elenco verso il basso e scegli «Aggiungi alla schermata Home».') },
  { icon: 'check', title: t('Tocca «Aggiungi»'), body: t('L’icona di FM Coach compare nella Home: aprila da lì, a schermo intero.') },
] : [
  { icon: 'browser', title: t('Apri in Chrome'), body: t('Apri questa pagina in Chrome: da altri browser i passi possono cambiare.') },
  { icon: 'menu', title: t('Tocca il menu ⋮'), body: t('Sono i tre puntini in alto a destra.') },
  { icon: 'install', title: t('Scegli «Installa app»'), body: t('Su alcuni telefoni la voce si chiama «Aggiungi a schermata Home».') },
  { icon: 'check', title: t('Conferma con «Installa»'), body: t('L’icona di FM Coach compare nella Home: aprila da lì, a schermo intero.') },
]

const DONE = 'trainer:install_guide_done'
const read = (): string | null => { try { return localStorage.getItem(DONE) } catch { return null } }
export const installGuideDone = (): boolean => read() === '1'
export const markInstallGuideDone = (): void => { try { localStorage.setItem(DONE, '1') } catch { /* storage non disponibile */ } }

/** Va mostrata la guida? Solo su telefono/tablet (iOS o Android), se l'app non è già sulla Home e non è già stata vista. (puro, testato) */
export const shouldShowInstallGuide = (o: { platform: Platform; standalone: boolean; done: boolean }): boolean =>
  !o.standalone && !o.done && (o.platform === 'ios' || o.platform === 'android')
