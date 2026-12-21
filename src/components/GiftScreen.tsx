import { Gift } from 'lucide-react'
import { lang } from '../i18n'
import { GIFT } from '../lib/gift'
import { Background } from './ui'

const SNOWFLAKES = [
  { left: '4%', size: 5, dur: '8.5s', delay: '-1.2s', op: 0.75 },
  { left: '10%', size: 3, dur: '11s', delay: '-5.4s', op: 0.55 },
  { left: '16%', size: 6, dur: '9.2s', delay: '-3.1s', op: 0.8 },
  { left: '22%', size: 4, dur: '12.5s', delay: '-7.0s', op: 0.6 },
  { left: '29%', size: 5, dur: '10.2s', delay: '-2.3s', op: 0.7 },
  { left: '36%', size: 3, dur: '13.2s', delay: '-8.6s', op: 0.5 },
  { left: '43%', size: 7, dur: '9.8s', delay: '-4.2s', op: 0.82 },
  { left: '51%', size: 4, dur: '11.8s', delay: '-0.8s', op: 0.65 },
  { left: '58%', size: 5, dur: '8.9s', delay: '-6.5s', op: 0.75 },
  { left: '65%', size: 3, dur: '12.2s', delay: '-2.9s', op: 0.55 },
  { left: '72%', size: 6, dur: '10.6s', delay: '-5.0s', op: 0.8 },
  { left: '79%', size: 4, dur: '9.4s', delay: '-1.7s', op: 0.65 },
  { left: '85%', size: 5, dur: '11.4s', delay: '-7.8s', op: 0.7 },
  { left: '91%', size: 6, dur: '10.0s', delay: '-3.9s', op: 0.78 },
  { left: '96%', size: 3, dur: '12.8s', delay: '-6.1s', op: 0.5 },
  { left: '13%', size: 4, dur: '10.8s', delay: '-9.1s', op: 0.62 },
  { left: '47%', size: 5, dur: '9.0s', delay: '-6.9s', op: 0.72 },
  { left: '75%', size: 3, dur: '13.6s', delay: '-4.7s', op: 0.52 },
]

const bustMask = {
  WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent)',
  maskImage: 'linear-gradient(to bottom, #000 72%, transparent)',
}

function HolidayBust({ file, className = '' }: { file: string; className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}brand/${file}`}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={`select-none object-contain ${className}`}
      style={bustMask}
    />
  )
}

function ChristmasTree({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 80" fill="none" aria-hidden="true" className={className}>
      <rect x="27" y="64" width="10" height="12" rx="2" fill="#7c4a2d" stroke="#2d1a0f" strokeWidth="1.5" />
      <path d="M8 65 L32 34 L56 65 Z" fill="#1b7a43" stroke="#104928" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13 48 L32 22 L51 48 Z" fill="#218d4e" stroke="#104928" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M19 32 L32 12 L45 32 Z" fill="#29a35b" stroke="#104928" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M32 3 L34.2 8.2 L39.8 8.6 L35.5 12.2 L36.9 17.7 L32 14.7 L27.1 17.7 L28.5 12.2 L24.2 8.6 L29.8 8.2 Z" fill="#facc15" stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="24" cy="40" r="2.7" fill="#e11d48" />
      <circle cx="38" cy="36" r="2.5" fill="#facc15" />
      <circle cx="30" cy="27" r="2.3" fill="#60a5fa" />
      <circle cx="21" cy="57" r="2.8" fill="#facc15" />
      <circle cx="35" cy="52" r="2.8" fill="#e11d48" />
      <circle cx="44" cy="58" r="2.6" fill="#60a5fa" />
      <circle cx="29" cy="61" r="2.2" fill="#ffffff" />
    </svg>
  )
}

function Nutcracker({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 96" fill="none" aria-hidden="true" className={className}>
      {/* cappello */}
      <rect x="20" y="6" width="24" height="19" rx="3" fill="#1e2430" stroke="#111827" strokeWidth="1.5" />
      <rect x="19" y="20" width="26" height="4" rx="1.5" fill="#facc15" stroke="#a16207" strokeWidth="1" />
      <rect x="17" y="24" width="30" height="3.5" rx="1.5" fill="#111827" />
      <circle cx="32" cy="13" r="2.4" fill="#facc15" />
      {/* volto */}
      <rect x="22" y="27" width="20" height="16" rx="4" fill="#f7c8a4" stroke="#2d1a0f" strokeWidth="1.5" />
      <circle cx="27.5" cy="33" r="1.6" fill="#111827" />
      <circle cx="36.5" cy="33" r="1.6" fill="#111827" />
      <circle cx="24.5" cy="36.5" r="1.6" fill="#f43f5e" opacity="0.45" />
      <circle cx="39.5" cy="36.5" r="1.6" fill="#f43f5e" opacity="0.45" />
      {/* baffi e barba */}
      <path d="M23 37.5 Q27.5 34.5 32 37.5 Q36.5 34.5 41 37.5" stroke="#111827" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M27 40 H37 L35 46 H29 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
      {/* braccia */}
      <rect x="12" y="45" width="7" height="20" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
      <rect x="45" y="45" width="7" height="20" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
      <circle cx="15.5" cy="66" r="3" fill="#f7c8a4" stroke="#2d1a0f" strokeWidth="1.2" />
      <circle cx="48.5" cy="66" r="3" fill="#f7c8a4" stroke="#2d1a0f" strokeWidth="1.2" />
      {/* giacca */}
      <rect x="19" y="43" width="26" height="24" rx="3" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
      <path d="M25 46 H39 M25 51 H39 M25 56 H39" stroke="#facc15" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="32" cy="46" r="1.5" fill="#facc15" />
      <circle cx="32" cy="51" r="1.5" fill="#facc15" />
      <circle cx="32" cy="56" r="1.5" fill="#facc15" />
      <rect x="19" y="60" width="26" height="4.5" fill="#1e2430" />
      <rect x="29" y="59.5" width="6" height="5.5" rx="1" fill="#facc15" stroke="#a16207" strokeWidth="1" />
      {/* spalline */}
      <rect x="15" y="42.5" width="7" height="4" rx="2" fill="#facc15" stroke="#a16207" strokeWidth="1" />
      <rect x="42" y="42.5" width="7" height="4" rx="2" fill="#facc15" stroke="#a16207" strokeWidth="1" />
      {/* gambe e stivali */}
      <rect x="22" y="67" width="8" height="16" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.3" />
      <rect x="34" y="67" width="8" height="16" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.3" />
      <rect x="20" y="81" width="11" height="8" rx="2" fill="#111827" />
      <rect x="33" y="81" width="11" height="8" rx="2" fill="#111827" />
      {/* base */}
      <rect x="15" y="88.5" width="34" height="5" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
    </svg>
  )
}

/** La dedica di Natale (vedi lib/gift.ts): una volta, dopo la scelta della lingua e prima dell'accesso. */
export function GiftScreen({ onDone }: { onDone: () => void }) {
  const l = lang()
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto overflow-x-hidden bg-bg" role="dialog" aria-modal="true" aria-label={GIFT.title[l]}>
      <Background />
      {/* Nevicata leggera in primo piano senza bloccare i tocchi */}
      <div className="pointer-events-none fixed inset-0 z-[2] overflow-hidden" aria-hidden="true" data-gift-snow="1">
        {SNOWFLAKES.map((f, i) => (
          <span
            key={i}
            className="gift-snowflake"
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              opacity: f.op,
              animationDuration: f.dur,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>
      {/* Decorazioni natalizie ai lati (visibili su desktop senza coprire il contenuto) */}
      <div className="pointer-events-none fixed inset-0 z-[1] hidden overflow-hidden sm:block" aria-hidden="true" data-gift-decor="1">
        <ChristmasTree className="absolute bottom-6 left-6 h-32 w-auto drop-shadow-lg" />
        <Nutcracker className="absolute bottom-6 left-28 h-28 w-auto drop-shadow-lg" />
        <Nutcracker className="absolute bottom-6 right-28 h-28 w-auto drop-shadow-lg" />
        <ChristmasTree className="absolute bottom-6 right-6 h-32 w-auto drop-shadow-lg" />
      </div>

      <div className="relative z-[3] mx-auto flex min-h-full max-w-md flex-col justify-center px-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))]">
        <div className="relative mx-auto mb-5 flex items-end justify-center">
          <ChristmasTree className="mr-1 h-16 w-auto shrink-0 drop-shadow-md sm:hidden" />
          <HolidayBust file="mascot-atleta-natale-bust.webp" className="h-32 drop-shadow-lg" />
          <HolidayBust file="mascot-coach-natale-bust.webp" className="-mx-3 h-40 drop-shadow-lg" />
          <HolidayBust file="mascot-atleta-f-natale-bust.webp" className="h-32 drop-shadow-lg" />
          <Nutcracker className="ml-1 h-16 w-auto shrink-0 drop-shadow-md sm:hidden" />
        </div>
        <div className="glass-strong relative space-y-4 rounded-panel p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-exp/15 text-exp"><Gift size={26} /></span>
          <h1 className="text-3xl font-black leading-tight tracking-tight">{GIFT.title[l]}</h1>
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-muted">{GIFT.message[l]}</p>
          <p className="text-sm font-bold text-ink">{GIFT.from[l]}</p>
          <button type="button" className="btn btn-primary w-full !py-3" onClick={onDone}>{GIFT.button[l]}</button>
          {/* Piccoli accenti natalizi alla base della card su mobile */}
          <div className="pointer-events-none flex items-end justify-between px-1 pt-1 sm:hidden" aria-hidden="true">
            <Nutcracker className="h-12 w-auto drop-shadow" />
            <ChristmasTree className="h-12 w-auto drop-shadow" />
            <Nutcracker className="h-12 w-auto drop-shadow" />
            <ChristmasTree className="h-12 w-auto drop-shadow" />
          </div>
        </div>
      </div>
    </div>
  )
}
