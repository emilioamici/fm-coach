export type UserRole = 'athlete' | 'coach'

export type TargetKind = 'individual' | 'group'

export type Discipline =
  | 'strength'
  | 'power_plyo'
  | 'agility_footwork'
  | 'tennis_conditioning'
  | 'mobility_prehab'
  | 'ergo'
  | 'recovery'
  | 'other'
  | 'run_quality'
  | 'run_long'
  | 'hyrox'

export type Phase = 'warmup' | 'main' | 'cooldown'
export type SessionStatus = 'planned' | 'done' | 'partial' | 'skipped'
export type Feel = 'great' | 'good' | 'ok' | 'tired' | 'bad'

/** Un blocco dell'allenamento: tutti i campi di dettaglio sono facoltativi e testuali (flessibili). */
export interface WorkoutBlock {
  id: string
  phase: Phase
  title: string
  sets?: string // serie
  reps?: string // ripetizioni
  distance?: string // es. "1 km", "400 m"
  duration?: string // es. "20'"
  pace?: string // es. "4:50 /km"
  zone?: string // es. "Z2"
  load?: string // es. "Manubri 12 kg", "Bilanciere 40 kg", "Trap Bar 65 kg"
  rest?: string // es. "90''"
  notes?: string
  equipment?: string // attrezzo principale consigliato
  supersetId?: string // blocchi consecutivi con lo stesso id formano un superset
}

export interface WorkoutFeedback {
  sheet?: SheetSlot // forza: scheda eseguita dall'atleta (se il coach non ne ha assegnata una)
  durationMin?: number
  distanceKm?: number
  avgPace?: string
  rpe?: number // 1-10
  feel?: Feel
  comment?: string
  /** carichi effettivamente usati (kg), per esercizio (chiave = titolo normalizzato): lo storico usa questi, non quelli della scheda */
  loads?: Record<string, number>
  loggedAt: string
}

export type SheetSlot = 1 | 2 | 3 | 4 | 5

/** Scheda di forza condivisa dal coach con un atleta o gruppo: 5 posti (scheda 1-5), nel file del piano. */
export interface StrengthSheet {
  id: string // "sheet-1" … "sheet-5"
  slot: SheetSlot
  name: string
  notes: string
  blocks: WorkoutBlock[]
  updatedAt: string
}

export interface WorkoutSession {
  id: string
  date: string // YYYY-MM-DD (data locale)
  title: string
  discipline: Discipline
  blocks: WorkoutBlock[]
  /** forza: quale scheda (1-5) condivisa con l'atleta */
  sheet?: SheetSlot
  /** forza senza scheda del coach: la scheda che l'atleta sceglie di fare (parte «log», la scrive l'atleta) */
  chosenSheet?: SheetSlot
  coachNotes: string
  createdBy: UserRole
  // parte "piano" (coach/autore) e parte "log" (atleta) hanno marche temporali separate:
  // se coach e atleta lavorano insieme sulla stessa sessione non si perdono a vicenda.
  planUpdatedAt: string
  status: SessionStatus
  feedback: WorkoutFeedback | null
  logUpdatedAt: string
  updatedAt: string
  // Registro presenze per gruppi scuola tennis:
  attendance?: string[]
  /** recuperi: allievi di altri gruppi che recuperano qui una lezione persa (from = id del piano del loro gruppo) */
  makeups?: Makeup[]
}

export interface Makeup { name: string; from: string }

export interface ScheduleSlot {
  id: string
  day: string // es. "Lunedì", "Martedì", oppure data "YYYY-MM-DD"
  startTime: string // "15:30"
  endTime: string // "17:00"
}

/** Mascotte dell'atleta scelta dal coach (vedi lib/mascots.ts). */
export type AthleteMascotId = 'atleta' | 'atleta-f' | 'gruppo-m' | 'gruppo-f' | 'gruppo-misto'

export interface AthleteProfile {
  id: string
  name: string
  focus: string // disciplina/obiettivo, es. "Agonistica U16" o "Pro ATP"
  email: string | null
  athleteCanEdit: boolean // l'atleta può creare/modificare allenamenti nel file del coach
  coachName: string | null
  updatedAt: string
  targetKind?: TargetKind // 'individual' (professionista) o 'group' (gruppo scuola tennis)
  members?: string[] // componenti del gruppo scuola tennis
  schedule?: string // giorni e orari in palestra (es. "Lun - Mer - Ven 15:30 - 17:00")
  color?: string // id colore tema (es. 'blue', 'yellow', 'emerald', ecc.)
  icon?: string // id icona (es. 'users', 'trophy', 'flame', ecc.)
  scheduleSlots?: ScheduleSlot[] // slot strutturati giorno/orario
  mascot?: AthleteMascotId // mascotte che l'atleta vede nell'app, scelta dal coach
}

export interface DbMeta {
  dbId: string
  createdAt: string
  updatedAt: string
  updatedBy: string
  revision: number
}

/** Una misurazione/test fisico (salto, sprint, massimale…): un valore a una data, per costruire lo storico e il grafico. */
export interface Measurement {
  id: string
  date: string // AAAA-MM-GG
  /** id di una misura predefinita (cmj, squat…) oppure «custom» con `label` e `unit` scelti dal coach */
  metric: string
  label?: string
  unit?: string
  value: number
  note?: string
  updatedAt: string
}

/** Superficie del campo di un torneo. */
export type Surface = 'clay' | 'hard' | 'grass' | 'carpet' | 'indoor'
/** Turno raggiunto in un torneo. */
export type GoalResult = 'quali' | 'r1' | 'r2' | 'r3' | 'r16' | 'qf' | 'sf' | 'f' | 'w'

/** Obiettivo dell'atleta (per ora solo il torneo): un intervallo di date da–a, fuori dagli allenamenti (non si conta né si fattura). */
export interface Goal {
  id: string
  kind: 'tournament'
  title: string
  startDate: string // AAAA-MM-GG
  endDate: string // AAAA-MM-GG, uguale o dopo startDate
  category?: string // es. «Under 14», «3ª categoria»
  surface?: Surface
  place?: string
  result?: GoalResult
  /** mostra il suggerimento di scarico nei 7 giorni prima */
  taper?: boolean
  notes: string
  createdBy: UserRole
  updatedAt: string
}

export interface TrainingPlanDatabase {
  schemaVersion: number
  meta: DbMeta
  athlete: AthleteProfile
  sessions: WorkoutSession[]
  /** test e misurazioni (campo facoltativo: i file e i client più vecchi non lo conoscono e lo ignorano) */
  measurements?: Measurement[]
  /** schede di forza condivise dal coach (facoltativo: i client più vecchi lo ignorano) */
  strengthSheets?: StrengthSheet[]
  /** obiettivi/tornei (facoltativo: i client più vecchi lo ignorano) */
  goals?: Goal[]
  deleted: Record<string, string> // lapidi: id → data di eliminazione
}

export interface RegistryEntry {
  /** condivisione annullata dal coach (atleta singolo): il codice non è attivo finché non si invita di nuovo */
  shareClosed?: boolean
  athleteId: string
  name: string
  focus: string
  email: string | null
  fileId: string | null // null = solo locale (Google non collegato)
  addedAt: string
  invitedAt: string | null
  updatedAt: string
  targetKind?: TargetKind
  members?: string[]
  schedule?: string
  color?: string
  icon?: string
  scheduleSlots?: ScheduleSlot[]
  mascot?: AthleteMascotId
  /** tariffa per lezione in euro: resta nel registro privato del coach, non nel file dell'atleta */
  rate?: number
}

/** Modello di allenamento riutilizzabile (sta nel registro del coach, quindi si ritrova su ogni suo dispositivo): una sessione senza data né registro. */
export interface WorkoutTemplate {
  id: string
  name: string
  discipline: Discipline
  coachNotes: string
  blocks: WorkoutBlock[]
  updatedAt: string
}

export interface CoachRegistry {
  schemaVersion: number
  coachName: string
  athletes: RegistryEntry[]
  templates: WorkoutTemplate[]
  deleted: Record<string, string>
  /** id del calendario Google «FM Coach» creato dall'app (facoltativo: i client più vecchi lo ignorano) */
  calendarId?: string
  updatedAt: string
}

export type SourceKind = 'personal' | 'coach-athlete' | 'linked' | 'demo'

/** Un "piano" attivo: un file JSON (su Drive o solo locale). */
export interface Source {
  id: string // chiave della cache locale
  kind: SourceKind
  fileId: string | null
  name: string
}

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'pending' | 'offline' | 'auth' | 'error'
