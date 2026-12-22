import type { AthleteMascotId } from '../types'

/** Pose delle mascotte, una per schermata (file public/brand/mascot-<chi>-<posa>.webp e -bust.webp). `base` = posa storica. */
export type MascotPose = 'base' | 'saluto' | 'indica' | 'pronto' | 'esulta' | 'recupero' | 'confuso' | 'vuoto' | 'novita'
/** Combinazioni ancora senza immagine: si ripiega sulla posa base. */
const MISSING_POSES = ['coach-confuso', 'nostalgia-indica', 'nostalgia-novita']
export const poseFile = (who: string, pose: MascotPose = 'base', kind: 'full' | 'bust' = 'full'): string =>
  `mascot-${who}${pose !== 'base' && !MISSING_POSES.includes(`${who}-${pose}`) ? `-${pose}` : ''}${kind === 'bust' ? '-bust' : ''}.webp`

/** Mascotte tra cui il coach sceglie, per ogni atleta (il file immagine è public/brand/mascot-<id>.webp e -bust.webp). */
export const ATHLETE_MASCOTS: AthleteMascotId[] = ['atleta', 'atleta-f']
export const DEFAULT_ATHLETE_MASCOT: AthleteMascotId = 'atleta'

/** Valore letto da un file: solo id noti, altrimenti nessuna scelta (= mascotte predefinita). */
export const parseMascot = (v: unknown): AthleteMascotId | undefined => (ATHLETE_MASCOTS as unknown[]).includes(v) ? (v as AthleteMascotId) : undefined
export const athleteMascotOf = (v: unknown): AthleteMascotId => parseMascot(v) ?? DEFAULT_ATHLETE_MASCOT
