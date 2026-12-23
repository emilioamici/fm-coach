import type { AthleteMascotId } from '../types'

/** Pose delle mascotte, una per schermata (file public/brand/mascot-<chi>-<posa>.webp e -bust.webp). `base` = posa storica. */
export type MascotPose = 'base' | 'saluto' | 'indica' | 'pronto' | 'esulta' | 'recupero' | 'confuso' | 'vuoto' | 'novita'
/** Combinazioni ancora senza immagine: si ripiega sulla posa base. */
const MISSING_POSES = ['coach-confuso', 'nostalgia-indica']
export const poseFile = (who: string, pose: MascotPose = 'base', kind: 'full' | 'bust' = 'full'): string =>
  `mascot-${who}${pose !== 'base' && !who.startsWith('gruppo') && !MISSING_POSES.includes(`${who}-${pose}`) ? `-${pose}` : ''}${kind === 'bust' ? '-bust' : ''}.webp`

/** Mascotte tra cui il coach sceglie, per ogni atleta (il file immagine è public/brand/mascot-<id>.webp e -bust.webp). */
export const ATHLETE_MASCOTS: AthleteMascotId[] = ['atleta', 'atleta-f']
/** Mascotte dei gruppi (coppie, solo mezzobusto: file public/brand/mascot-<id>-bust.webp). */
export const GROUP_MASCOTS: AthleteMascotId[] = ['gruppo-m', 'gruppo-f', 'gruppo-misto']
export const DEFAULT_GROUP_MASCOT: AthleteMascotId = 'gruppo-misto'
export const DEFAULT_ATHLETE_MASCOT: AthleteMascotId = 'atleta'

/** Valore letto da un file: solo id noti, altrimenti nessuna scelta (= mascotte predefinita). */
export const parseMascot = (v: unknown): AthleteMascotId | undefined => ([...ATHLETE_MASCOTS, ...GROUP_MASCOTS] as unknown[]).includes(v) ? (v as AthleteMascotId) : undefined
/** Mascotte da atleta singolo: le coppie dei gruppi non hanno pose, quindi per chi apre il piano di un gruppo vale la predefinita. */
export const athleteMascotOf = (v: unknown): AthleteMascotId => { const m = parseMascot(v); return m && ATHLETE_MASCOTS.includes(m) ? m : DEFAULT_ATHLETE_MASCOT }

/** Mascotte di un gruppo: quella scelta dal coach, altrimenti la coppia mista (un valore da atleta singolo non vale per i gruppi). */
export const groupMascotOf = (v: unknown): AthleteMascotId => (GROUP_MASCOTS as unknown[]).includes(v) ? (v as AthleteMascotId) : DEFAULT_GROUP_MASCOT
