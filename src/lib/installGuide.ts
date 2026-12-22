import { t } from '../i18n'
import type { Platform } from './walkthrough'

/**
 * Guida iniziale «Aggiungi l'app alla Home» (PWA), mostrata prima dell'accesso solo su iPhone/iPad e Android,
 * se l'app non è già installata. Una volta chiusa (o completata) non torna più; si rivede da Impostazioni → «Aggiungi alla schermata Home».
 */
export type GuideIcon = 'browser' | 'share' | 'add-square' | 'menu' | 'page-menu' | 'install' | 'check' | 'home'
/** `hint`: piccola illustrazione che mostra dove toccare (barra di Safari in basso, barra di Chrome in alto). */
export type GuideHint = 'safari-menu' | 'chrome-share'
export interface GuideStep { icon: GuideIcon; title: string; body: string; hint?: GuideHint }
export type GuidePlatform = Exclude<Platform, 'other'>
export type GuideBrowser = 'safari' | 'chrome' | 'other'

/** Browser da cui è aperta la pagina. Su iPhone/iPad tutti i browser usano WebKit: Chrome = CriOS; Firefox, Edge, Opera, Google app e le app (Facebook, Instagram…) = «other». */
export const detectBrowser = (ua = typeof navigator === 'undefined' ? '' : navigator.userAgent, platform: Platform = 'ios'): GuideBrowser => {
  if (platform === 'ios') {
    if (/CriOS/i.test(ua)) return 'chrome'
    if (/FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|TikTok/i.test(ua)) return 'other'
    return 'safari'
  }
  if (/SamsungBrowser|Firefox|EdgA|OPR\/|DuckDuckGo|FBAN|FBAV|Instagram|; wv\)/i.test(ua)) return 'other'
  return 'chrome'
}

/** Ultimo passo, uguale per tutti: chiudere la guida e continuare dall'icona sulla Home. */
const goHome = (): GuideStep => ({ icon: 'home', title: t('Chiudi questa guida e vai nella tua Schermata Home'), body: t('Apri FM Coach dalla sua icona sulla Home: da lì accedi e, se vuoi, attivi le notifiche.') })

const addHome = (): GuideStep[] => [
  { icon: 'add-square', title: t('Aggiungi alla schermata Home'), body: t('Scorri l’elenco verso il basso e scegli «Aggiungi alla schermata Home». Se non la vedi, in fondo tocca «Modifica azioni» e aggiungila.') },
  { icon: 'check', title: t('Tocca «Aggiungi»'), body: t('Lascia attivo «Apri come app web», poi tocca «Aggiungi» in alto a destra: l’icona di FM Coach compare nella Home.') },
]

/** Passi per dispositivo e browser (le stringhe seguono la lingua scelta). */
export const guideSteps = (p: GuidePlatform, browser: GuideBrowser = p === 'ios' ? 'safari' : 'chrome'): GuideStep[] => [...stepsOf(p, browser), goHome()]
const stepsOf = (p: GuidePlatform, browser: GuideBrowser): GuideStep[] => {
  if (p === 'android') return [
    ...(browser === 'chrome' ? [] : [{ icon: 'browser' as const, title: t('Apri in Chrome'), body: t('Apri questa pagina in Chrome: da altri browser i passi possono cambiare.') }]),
    { icon: 'menu', title: t('Tocca il menu ⋮'), body: t('Sono i tre puntini in alto a destra.') },
    { icon: 'install', title: t('Scegli «Installa app»'), body: t('Su alcuni telefoni la voce si chiama «Aggiungi a schermata Home».') },
    { icon: 'check', title: t('Conferma con «Installa»'), body: t('L’icona di FM Coach compare nella Home.') },
  ]
  if (browser === 'chrome') return [
    { icon: 'share', title: t('Tocca Condividi'), body: t('In Chrome è l’icona quadrata con la freccia, in alto a sinistra accanto all’indirizzo (in alcune versioni è a destra).'), hint: 'chrome-share' },
    ...addHome(),
  ]
  return [
    ...(browser === 'other' ? [{ icon: 'browser' as const, title: t('Apri in Safari'), body: t('Da questo browser la voce per aggiungere l’app potrebbe non comparire: apri questa pagina in Safari.') }] : []),
    { icon: 'page-menu', title: t('Apri il menu della pagina'), body: t('In Safari non c’è un tasto Condividi in vista: tocca l’icona a righe ≡ a sinistra dell’indirizzo (o i tre puntini ⋯ se li vedi).'), hint: 'safari-menu' },
    { icon: 'share', title: t('Scegli «Condividi»'), body: t('Nel menu che si apre tocca «Condividi» (il quadrato con la freccia verso l’alto).') },
    ...addHome(),
  ]
}

const DONE = 'trainer:install_guide_done'
const read = (): string | null => { try { return localStorage.getItem(DONE) } catch { return null } }
export const installGuideDone = (): boolean => read() === '1'
export const markInstallGuideDone = (): void => { try { localStorage.setItem(DONE, '1') } catch { /* storage non disponibile */ } }

/** Va mostrata la guida? Solo su telefono/tablet (iOS o Android), se l'app non è già sulla Home e non è già stata vista. (puro, testato) */
export const shouldShowInstallGuide = (o: { platform: Platform; standalone: boolean; done: boolean }): boolean =>
  !o.standalone && !o.done && (o.platform === 'ios' || o.platform === 'android')
