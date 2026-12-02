import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { BottomNav, type Tab } from './components/BottomNav'
import { Background, Logo, ToastHost } from './components/ui'
import { NotificationCenter, TopHeader } from './components/HeaderControls'
import { SettingsSheet } from './pages/Profile'
import { isLangChosen, useLangPref } from './i18n'
import { Gate } from './components/Gate'
import { LanguageGate } from './components/LanguageGate'
import { UpdatePrompt } from './components/UpdatePrompt'
import { captureJoinFromUrl, pendingJoin } from './lib/invite'
import { Walkthrough } from './components/Walkthrough'
import { shouldAutoStartTour, type TourTab } from './lib/walkthrough'
import Plan from './pages/Plan'
import Team from './pages/Team'
import Today from './pages/Today'
import { useEngine } from './state/store'
import { setNostalgiaCoach, useNostalgia } from './lib/nostalgia'
import { applyTheme, getTheme } from './lib/theme'
import { WhatsNew } from './components/WhatsNew'
import { CHANGELOG, type ChangelogEntry } from './lib/changelog'
import { markVersionSeen, pendingWhatsNew } from './lib/version'

export default function App() {
  const e = useEngine()
  const lang = useLangPref()
  const [tab, setTab] = useState<Tab>('today')
  const [planDate, setPlanDate] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(() => !!captureJoinFromUrl())
  const [notifOpen, setNotifOpen] = useState(false)
  // Il tour guidato è la guida iniziale: parte da solo alla prima apertura e si rivede da Impostazioni
  // La lingua si sceglie per prima, prima dell'accesso e prima di tutto il resto (una volta sola)
  const [langOpen, setLangOpen] = useState(() => !isLangChosen())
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
    window.scrollTo(0, 0)
  }, [tab])

  const gate = e.gateMode()
  const newsOpen = news.length > 0 && !langOpen && !gate && !tourOpen && e.ready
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
      {gate && !langOpen && <Gate mode={gate} onLoggedIn={() => { if (pendingJoin()) setSettingsOpen(true) }} />}
      {!e.ready ? (
        <div className="flex h-full items-center justify-center text-sm text-muted">…</div>
      ) : (
        <div key={lang} className="mx-auto min-h-full max-w-md px-4 pb-32 md:ml-72 md:max-w-2xl md:pb-12 md:pl-0 lg:mx-auto lg:pl-0">
          <div className="flex items-center justify-between gap-3 pb-1 pt-4">
            <Logo />
            <TopHeader
              onOpenNotifications={() => setNotifOpen(true)}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <m.main
              key={tabNow}
              initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -6, filter: 'blur(6px)' }}
              transition={{ duration: 0.18 }}
            >
              {tab === 'today' && <Today onGoPlan={goPlan} />}
              {tab === 'plan' && <Plan initialDate={planDate} />}
              {(tabNow === 'team' || tabNow === 'groups' || tabNow === 'athletes') && <Team kind={tabNow === 'athletes' ? 'athletes' : 'groups'} onOpenPlan={goPlan} />}
            </m.main>
          </AnimatePresence>
        </div>
      )}
      <BottomNav tab={tabNow} onChange={(t) => { setPlanDate(null); setTab(t) }} role={e.role} />
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenTour={startTour}
        onOpenNews={() => setNews(CHANGELOG.slice(0, 3))} // si apre sopra le Impostazioni, che restano dietro
      />
      <WhatsNew open={newsOpen} entries={news} onClose={closeNews} />
      <UpdatePrompt calm={!langOpen && !gate && !tourOpen && !newsOpen && !settingsOpen} />
      <Walkthrough open={tourOpen && !langOpen && !gate && e.ready} role={e.role} tab={tabNow as TourTab} onTab={(x) => { setPlanDate(null); setTab(x) }} onClose={() => setTourOpen(false)} />
    </>
  )
}
