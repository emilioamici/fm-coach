import { athleteMascotOf, poseFile, type MascotPose } from '../lib/mascots'
import { useNostalgia } from '../lib/nostalgia'
import { useEngine } from '../state/store'

export type MascotWho = 'atleta' | 'atleta-f' | 'gruppo-m' | 'gruppo-f' | 'gruppo-misto' | 'coach' | 'nostalgia'

/** Le mascotte di FM Coach. `auto` sceglie in base al ruolo: coach = cappellino e occhiali; atleta = quella che il coach ha scelto per lui nel piano attivo (predefinita: Ragazzo). */
export function Mascot({
  who = 'auto',
  pose = 'base',
  kind = 'full',
  className = '',
  fade = false,
  alt = '',
}: {
  who?: MascotWho | 'auto'
  /** posa: ogni schermata ha la sua (saluto, indica, pronto, esulta, recupero, confuso, vuoto, novita) */
  pose?: MascotPose
  kind?: 'full' | 'bust'
  className?: string
  /** solo mezzobusto: sfuma il taglio in basso */
  fade?: boolean
  alt?: string
}) {
  const e = useEngine()
  const nostalgia = useNostalgia()
  let w: MascotWho = who === 'auto' ? (e.role === 'coach' ? 'coach' : athleteMascotOf(e.activeDb()?.athlete.mascot)) : who
  const nost = nostalgia && w === 'coach'
  if (nost) w = 'nostalgia' // Modalità Nostalgia: la mascotte del coach cambia (stesse pose delle altre)
  return (
    <img
      src={`${import.meta.env.BASE_URL}brand/${poseFile(w, pose, kind)}`}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      draggable={false}
      loading="lazy"
      decoding="async"
      className={`select-none object-contain ${className}`}
      style={fade && kind === 'bust' ? { WebkitMaskImage: 'linear-gradient(to bottom, #000 72%, transparent)', maskImage: 'linear-gradient(to bottom, #000 72%, transparent)' } : undefined}
    />
  )
}
