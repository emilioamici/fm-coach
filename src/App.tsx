import { lazy, Suspense, useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { BottomNav, type Tab } from './components/BottomNav'
import { Background, Logo, ToastHost } from './components/ui'
import { InviteWall } from './components/InviteWall'
import { NotificationCenter, TopHeader } from './components/HeaderControls'
import { AiChat } from './components/AiChat'
import { SettingsSheet } from './pages/Profile'
import { isLangChosen, setLangPref, useLangPref } from './i18n'
import { Gate } from './components/Gate'
import { LanguageGate } from './components/LanguageGate'
import { GiftScreen } from './components/GiftScreen'
import { DemoBanner } from './components/DemoBanner'
import { ImpersonationBanner } from './components/DelegationSettings'
import { InstallBanner, startVisitCount } from './components/InstallBanner'
import { InstallSheet } from './components/InstallSheet'
import { InstallGuide } from './components/InstallGuide'
import { NotifyPrompt } from './components/NotifyPrompt'
import { notifyEligible } from './lib/notifyPrompt'
import { installGuideDone, markInstallGuideDone, shouldShowInstallGuide } from './lib/installGuide'
import { captureGiftFromUrl, giftPending, markGiftSeen } from './lib/gift'
import { UpdatePrompt } from './components/UpdatePrompt'
import { forgetLegacyInvite } from './lib/invite'
import { Walkthrough } from './components/Walkthrough'
import { detectPlatform, isStandalone, shouldAutoStartTour, type TourTab } from './lib/walkthrough'
const Plan = lazy(() => import('./pages/Plan'))
const Team = lazy(() => import('./pages/Team'))
const Strength = lazy(() => import('./pages/Strength'))
import Today from './pages/Today'
import { useEngine } from './state/store'
import { setNostalgiaCoach, useNostalgia } from './lib/nostalgia'
import { applyTheme, getTheme } from './lib/theme'
import { scroller, useScrollChrome } from './lib/scrollChrome'
import { WhatsNew } from './components/WhatsNew'
import { CHANGELOG, type ChangelogEntry } from './lib/changelog'
import { markVersionSeen, pendingWhatsNew } from './lib/version'

export default function App() {
  const e = useEngine()
  const lang = useLangPref()
  useScrollChrome()
  const [tab, setTab] = useState<Tab>('today')
  const [planDate, setPlanDate] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  useEffect(() => { forgetLegacyInvite() }, [])
  const [notifOpen, setNotifOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  // Il tour guidato è la guida iniziale: parte da solo alla prima apertura e si rivede da Impostazioni
  // La dedica di Natale (solo dal QR «?regalo», ogni volta che lo si apre) imposta la lingua su italiano se non è già stata scelta e salta la scelta della lingua
  const [giftOpen, setGiftOpen] = useState(() => {
    captureGiftFromUrl()
    const pending = giftPending()
    if (pending && !isLangChosen()) setLangPref('it')
    return pending
  })
  const [fromGift] = useState(() => giftOpen)
  // La lingua si sceglie per prima, prima dell'accesso e prima di tutto il resto (una volta sola, tranne quando si entra da «?regalo»)
  const [langOpen, setLangOpen] = useState(() => !giftOpen && !isLangChosen())
  const [installOpen, setInstallOpen] = useState(false)
  const [notifyDone, setNotifyDone] = useState(false)
  // Guida «salva l'app sulla Home»: dopo lingua e dedica, prima dell'accesso, solo su telefono/tablet e una volta sola
  const [guideOpen, setGuideOpen] = useState(() => shouldShowInstallGuide({ platform: detectPlatform(), standalone: isStandalone(), done: installGuideDone() }))
  useState(() => { startVisitCount() }) // conta questa apertura (serve a proporre l'installazione dalla seconda)
  const [tourOpen, setTourOpen] = useState(() => shouldAutoStartTour())
  // «Novità»: una volta dopo ogni aggiornamento (mai alla prima apertura, c'è il tutorial); riapribile da Impostazioni
  const [news, setNews] = useState<ChangelogEntry[]>(pendingWhatsNew)
  const closeNews = () => { markVersionSeen(); setNews([]) }
  // Modalità Nostalgia: vale solo per il coach e rende il tema scuro
  const nostalgia = useNostalgia()
  useEffect(() => { setNostalgiaCoach(e.role === 'coach' && e.canBeCoach()) }, [e.role, e])
  useEffect(() => { applyTheme(getTheme()) }, [nostalgia])
  const startTour = () => { setSettingsOpen(false); setPlanDate(null); setTab('today'); setTourOpen(true) }

  useEffect(() => {
    scroller()?.scrollTo(0, 0) // ogni scheda si apre dall'inizio
  }, [tab])

  const gate = e.gateMode()
  // Ordine delle schermate a tutto campo: lingua → dedica → accesso → tour → Novità. Gli avvisi (aggiornamento, installazione) solo quando nessuna è aperta.
  const showGift = !langOpen && giftOpen
  const showGuide = !langOpen && !giftOpen && guideOpen
  const showGate = !langOpen && !giftOpen && !guideOpen && !!gate
  const waitingInvite = e.needsInvite() // atleta senza invito: solo la schermata d'attesa
  // dopo l'accesso, prima di tutto il resto: chiede le notifiche (se non sono già attive né rifiutate)
  const notifyOpen = !langOpen && !giftOpen && !guideOpen && !gate && e.ready && !waitingInvite && !notifyDone && e.authState === 'in' && notifyEligible(e.workerHealth?.push !== true)
  const showTour = !langOpen && !giftOpen && !guideOpen && !gate && !notifyOpen && e.ready && tourOpen && !waitingInvite
  const showNews = !langOpen && !giftOpen && !guideOpen && !gate && !notifyOpen && !tourOpen && e.ready && news.length > 0 && !waitingInvite
  const calm = !(langOpen || giftOpen || guideOpen || gate || notifyOpen || tourOpen || showNews || settingsOpen || installOpen)
  // il ruolo decide quali schede esistono: coach = Gruppi + Atleti, atleta = Progressi (cambiando ruolo la scheda si adegua)
  const tabNow: Tab = e.role === 'coach' ? (tab === 'team' ? 'groups' : tab) : tab === 'groups' || tab === 'athletes' ? 'team' : tab
  const goPlan = (date?: string) => {
    setPlanDate(date ?? null)
    setTab('plan')
  }

  return (
    <>
      <Background />
      <ToastHost />
      {langOpen && <LanguageGate onDone={() => setLangOpen(false)} />}
      {showGift && <GiftScreen onDone={() => { markGiftSeen(); setGiftOpen(false) }} />}
      {showGuide && <InstallGuide onDone={() => { markInstallGuideDone(); setGuideOpen(false) }} />}
      {notifyOpen && <NotifyPrompt onDone={() => setNotifyDone(true)} />}
      {showGate && gate && <Gate mode={gate} initialRole={fromGift ? 'coach' : undefined} onLoggedIn={() => undefined} />}
      {!e.ready ? (
        <div className="flex h-full flex-col items-center justify-center gap-3" role="status" aria-label="FM Coach">
          <div className="animate-pulse motion-reduce:animate-none">
            <Logo />
          </div>
        </div>
      ) : (
        <div key={lang} className="mx-auto min-h-full max-w-md px-4 pb-32 md:max-w-2xl lg:ml-72 lg:pb-12 lg:pl-0 xl:mx-auto xl:pl-0">
          <div className="top-bar -mx-4 mb-1 flex items-center justify-between gap-3 px-4 pb-1.5" style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top))' }}>
            <Logo />
            <TopHeader
              onOpenNotifications={() => setNotifOpen(true)}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenAi={e.aiAvailable() ? () => setAiOpen(true) : undefined}
            />
          </div>
          {!waitingInvite && <ImpersonationBanner />}
          {!waitingInvite && <DemoBanner />}
          {waitingInvite && <InviteWall />}
          {!waitingInvite && tab === 'today' && <InstallBanner calm={calm} onHowTo={() => setInstallOpen(true)} />}
          {!waitingInvite && <AnimatePresence mode="wait" initial={false}>
            <m.main
              key={tabNow}
              initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, filter: 'blur(6px)' }}
              transition={{ duration: 0.18 }}
            >
              {tab === 'today' && <Today onGoPlan={goPlan} />}
              {/* le altre schede si scaricano solo quando servono: l'app si apre più in fretta su rete mobile */}
              <Suspense fallback={<div className="py-16 text-center text-sm text-muted" role="status">…</div>}>
                {tab === 'plan' && <Plan initialDate={planDate} />}
                {tab === 'sheets' && <Strength />}
                {(tabNow === 'team' || tabNow === 'groups' || tabNow === 'athletes') && <Team kind={tabNow === 'athletes' ? 'athletes' : 'groups'} onOpenPlan={goPlan} />}
              </Suspense>
            </m.main>
          </AnimatePresence>}
        </div>
      )}
      {!waitingInvite && <BottomNav tab={tabNow} onChange={(t) => { setPlanDate(null); setTab(t) }} role={e.role} />}
      {e.aiAvailable() && <AiChat open={aiOpen} onClose={() => setAiOpen(false)} />}
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenTour={startTour}
        onOpenNews={() => setNews(CHANGELOG.slice(0, 3))} // si apre sopra le Impostazioni, che restano dietro
        onOpenInstall={() => setInstallOpen(true)}
      />
      <InstallSheet open={installOpen} onClose={() => setInstallOpen(false)} />
      <WhatsNew open={showNews} entries={news} onClose={closeNews} />
      <UpdatePrompt />
      <Walkthrough open={showTour} role={e.role} tab={tabNow as TourTab} onTab={(x) => { setPlanDate(null); setTab(x) }} onClose={() => setTourOpen(false)} />
    </>
  )
}
