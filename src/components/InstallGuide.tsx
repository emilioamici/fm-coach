import { useState } from 'react'
import { AlignJustify, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronLeft, Check, Copy, Download, Globe, MoreVertical, PlusSquare, Share, Smartphone } from 'lucide-react'
import { t } from '../i18n'
import { detectBrowser, guideSteps, type GuideHint, type GuideIcon, type GuidePlatform } from '../lib/installGuide'
import { promptInstall, useInstallState } from '../lib/install'
import { Mascot } from './Mascot'
import { Background, Segmented } from './ui'

const ICONS: Record<GuideIcon, typeof Share> = { browser: Globe, share: Share, 'add-square': PlusSquare, menu: MoreVertical, 'page-menu': AlignJustify, install: Download, check: Check, home: Smartphone }

/** Mini illustrazione della barra del browser con una freccia sul punto da toccare. */
function BarHint({ hint }: { hint: GuideHint }) {
  const arrow = 'animate-bounce text-brand'
  if (hint === 'chrome-share') return (
    <div className="rounded-2xl bg-bg p-3" role="img" aria-label={t('Barra di Chrome: Condividi è in alto a sinistra')}>
      <div className="flex items-center gap-2 rounded-xl bg-black/10 px-2 py-1.5 dark:bg-white/10">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/20 text-brand ring-2 ring-brand"><Share size={16} /></span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-black/10 px-2 py-1.5 text-center text-xs text-muted dark:bg-white/10">francescomarziali-coach.it</span>
        <span className="px-1 text-muted">•••</span>
      </div>
      <div className="mt-0.5 flex pl-3"><ArrowUp size={22} className={arrow} /></div>
    </div>
  )
  return (
    <div className="rounded-2xl bg-bg p-3" role="img" aria-label={t('Barra di Safari: il menu è a sinistra dell’indirizzo')}>
      <div className="flex pl-[4.5rem]"><ArrowDown size={22} className={arrow} /></div>
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/10 text-muted dark:bg-white/10"><ChevronLeft size={16} /></span>
        <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-black/10 px-3 py-1.5 text-xs text-muted dark:bg-white/10">
          <span className="rounded-md bg-brand/20 p-1 text-brand ring-2 ring-brand"><AlignJustify size={14} /></span>
          <span className="min-w-0 flex-1 truncate text-center">francescomarziali-coach.it</span>
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/10 text-muted dark:bg-white/10"><Copy size={14} /></span>
      </div>
    </div>
  )
}

/**
 * Guida a tutto campo, tra la dedica e l'accesso: come salvare l'app sulla Home (PWA).
 * Parte dal dispositivo rilevato (iPhone/iPad o Android); si può cambiare con l'interruttore. Su Android, se il browser
 * ha già pronto l'invito, c'è anche «Installa ora» con un tocco.
 */
export function InstallGuide({ onDone }: { onDone: () => void }) {
  const st = useInstallState()
  const [platform, setPlatform] = useState<GuidePlatform>(st.platform === 'android' ? 'android' : 'ios')
  const [i, setI] = useState(-1) // -1 = introduzione
  const steps = guideSteps(platform, platform === st.platform ? detectBrowser(undefined, platform) : undefined)
  const last = i === steps.length - 1
  const cur = i >= 0 ? steps[i] : null
  const Icon = cur ? ICONS[cur.icon] : null
  const install = async () => { if ((await promptInstall()) === 'accepted') onDone() }
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label={t('Aggiungi alla schermata Home')}>
      <Background />
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        <div className="glass-strong space-y-4 rounded-panel p-5">
          {!cur ? (
            <div className="space-y-3 text-center">
              <Mascot who="atleta" pose="saluto" kind="bust" fade className="mx-auto h-36 drop-shadow-lg" />
              <h1 className="text-2xl font-extrabold tracking-tight">{t('Tieni FM Coach sulla Home')}</h1>
              <p className="text-sm text-muted">{t('Si apre con un tocco, a schermo intero e anche senza connessione. Su iPhone serve anche per ricevere le notifiche.')}</p>
              <p className="text-xs font-semibold text-muted">{t('Ti mostriamo come fare sul tuo dispositivo:')}</p>
              <Segmented value={platform} onChange={setPlatform} options={[{ value: 'ios', label: t('iPhone e iPad') }, { value: 'android', label: t('Android') }]} />
            </div>
          ) : (
            <div className="space-y-3" aria-live="polite">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">{t('Passo {n} di {tot}', { n: i + 1, tot: steps.length })}</p>
              <div className="flex items-start gap-3.5">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-brand/15 text-brand">{Icon && <Icon size={28} />}</span>
                <div className="min-w-0">
                  <h2 className="text-xl font-extrabold leading-tight tracking-tight">{cur.title}</h2>
                  <p className="mt-1 text-sm text-muted">{cur.body}</p>
                </div>
              </div>
              {cur.hint && <BarHint hint={cur.hint} />}
              <div className="flex justify-center gap-1.5 pt-1" aria-hidden="true">
                {steps.map((s, k) => <span key={s.title} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-brand' : 'w-1.5 bg-brand/25'}`} />)}
              </div>
              {last && platform === 'ios' && <p className="rounded-xl bg-bg p-3 text-xs text-muted">{t('Su iPhone l’app aggiunta alla Home parte da zero: dovrai scegliere di nuovo la lingua e accedere a Google. È normale, perché Safari e l’app sulla Home non condividono i dati.')}</p>}
            </div>
          )}
          <div className="space-y-2">
            {!cur && platform === 'android' && st.canPrompt && <button type="button" className="btn btn-primary w-full" onClick={() => void install()}>{t('Installa ora')}</button>}
            <div className="flex gap-2">
              {cur && <button type="button" className="btn btn-soft !px-4" aria-label={t('Indietro')} onClick={() => setI(i - 1)}><ArrowLeft size={18} /></button>}
              <button type="button" className={`btn flex-1 ${!cur && platform === 'android' && st.canPrompt ? 'btn-soft' : 'btn-primary'}`} onClick={() => (last ? onDone() : setI(i + 1))}>
                {last ? t('Chiudi la guida') : !cur ? t('Mostrami come') : t('Avanti')}{!last && <ArrowRight size={18} />}
              </button>
            </div>
            <button type="button" className="w-full py-1.5 text-sm font-semibold text-muted" onClick={onDone}>{t('Salta, lo faccio dopo')}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
