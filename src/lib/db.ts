import type {
  AthleteProfile, CoachRegistry, DbMeta, RegistryEntry, ScheduleSlot, SessionStatus, SheetSlot, StrengthSheet, TargetKind, TrainingPlanDatabase,
  UserRole, WorkoutBlock, WorkoutFeedback, WorkoutSession, AthleteMascotId, WorkoutTemplate, Measurement, Goal, GoalResult, Surface, Makeup } from '../types'
import { CUSTOM_METRIC, isIsoDate, MAX_MEASUREMENTS, METRICS } from './measurements'
import { parseMascot } from './mascots'
import { T } from '../i18n'
import { uid } from './ids'
import { addDays, diffDays, nowISO } from './dates'

export const SCHEMA_VERSION = 1
export const REGISTRY_VERSION = 1

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d)
/** Margine di tolleranza tra gli orologi dei dispositivi: oltre questo, una data «nel futuro» non è credibile. */
const SKEW_MS = 5 * 60_000
/**
 * Marca temporale letta da un file. Chi ha accesso in scrittura al file può scrivere qualsiasi stringa: una data lontana nel
 * futuro vincerebbe per sempre l'unione «vince l'ultimo» e le modifiche del coach perderebbero sempre. Per questo una marca
 * mancante, non valida o più avanti di qualche minuto rispetto a ora vale «ora».
 */
export const stamp = (v: unknown, fallback = nowISO()): string => {
  if (typeof v !== 'string' || !v) return fallback
  const ms = Date.parse(v)
  if (Number.isNaN(ms)) return fallback
  return ms > Date.now() + SKEW_MS ? nowISO() : v
}
const opt = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

export const PHASES_LIST = ['warmup', 'main', 'cooldown'] as const
export const DISCIPLINES_LIST = [
  'strength', 'power_plyo', 'agility_footwork', 'tennis_conditioning', 'mobility_prehab', 'ergo', 'recovery', 'other',
  'run_quality', 'run_long', 'hyrox',
] as const
const STATUSES: SessionStatus[] = ['planned', 'done', 'partial', 'skipped']
const FEELS = ['great', 'good', 'ok', 'tired', 'bad']

// ---------- creazione ----------
export const newAthlete = (
  name: string,
  focus = '',
  email: string | null = null,
  coachName: string | null = null,
  targetKind: TargetKind = 'individual',
  members: string[] = [],
  schedule = '',
  color?: string,
  icon?: string,
  scheduleSlots?: ScheduleSlot[],
  mascot?: AthleteMascotId
): AthleteProfile => ({
  id: uid('a-'),
  name,
  focus,
  email,
  athleteCanEdit: false,
  coachName,
  updatedAt: nowISO(),
  targetKind,
  members: members.length ? members : undefined,
  schedule: schedule.trim() || undefined,
  color: color?.trim() || undefined,
  icon: icon?.trim() || undefined,
  scheduleSlots: scheduleSlots && scheduleSlots.length ? scheduleSlots : undefined,
  mascot: parseMascot(mascot),
})

export const newDb = (athlete: AthleteProfile, by = ''): TrainingPlanDatabase => {
  const now = nowISO()
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { dbId: uid('db-'), createdAt: now, updatedAt: now, updatedBy: by, revision: 0 },
    athlete,
    sessions: [],
    deleted: {},
  }
}

/**
 * Copia vuota di un piano che esiste già altrove (altro dispositivo, file su Drive): datata al 2000, così nel merge
 * vince sempre il contenuto remoto e non lo si sovrascrive con un profilo vuoto (colore, icona, orari, allievi…).
 */
export const EPOCH = '2000-01-01T00:00:00.000Z'
export const placeholderDb = (athlete: AthleteProfile, by = ''): TrainingPlanDatabase => {
  const db = newDb({ ...athlete, updatedAt: EPOCH }, by)
  return { ...db, meta: { ...db.meta, createdAt: EPOCH, updatedAt: EPOCH } }
}

// ---------- normalizzazione ----------
export const parseBlock = (raw: unknown): WorkoutBlock | null => {
  if (!isObj(raw)) return null
  const phase = (PHASES_LIST as readonly string[]).includes(raw.phase as string) ? (raw.phase as WorkoutBlock['phase']) : 'main'
  return {
    id: str(raw.id) || uid('b-'),
    phase,
    title: str(raw.title),
    sets: opt(raw.sets), reps: opt(raw.reps), distance: opt(raw.distance), duration: opt(raw.duration),
    pace: opt(raw.pace), zone: opt(raw.zone), load: opt(raw.load), rest: opt(raw.rest), notes: opt(raw.notes),
    equipment: opt(raw.equipment), supersetId: opt(raw.supersetId),
  }
}

/** Una misurazione letta da un file: data valida, valore numerico, misura nota o personalizzata con nome; altrimenti si scarta. */
export const parseMeasurement = (raw: unknown): Measurement | null => {
  if (!isObj(raw) || !str(raw.id) || !isIsoDate(raw.date)) return null
  const value = num(raw.value)
  if (value === undefined || !Number.isFinite(value) || Math.abs(value) > 1e6) return null
  const metric = str(raw.metric).trim().slice(0, 30)
  const label = str(raw.label).trim().slice(0, 40), unit = str(raw.unit).trim().slice(0, 12)
  const preset = METRICS.some((x) => x.id === metric)
  if (!preset && metric !== CUSTOM_METRIC) return null
  if (metric === CUSTOM_METRIC && !label) return null
  const note = str(raw.note).trim().slice(0, 200)
  return {
    id: str(raw.id), date: raw.date, metric, value,
    ...(metric === CUSTOM_METRIC ? { label, ...(unit ? { unit } : {}) } : {}),
    ...(note ? { note } : {}), updatedAt: stamp(raw.updatedAt),
  }
}
/** Tiene al massimo MAX_MEASUREMENTS misurazioni (le più recenti). */
const capMeasurements = (ms: Measurement[]): Measurement[] => (ms.length > MAX_MEASUREMENTS ? [...ms].sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_MEASUREMENTS) : ms)

export const SHEET_SLOTS: SheetSlot[] = [1, 2, 3, 4, 5]
export const parseSlot = (v: unknown): SheetSlot | undefined => SHEET_SLOTS.find((n) => n === v)

export const parseFeedback = (raw: unknown): WorkoutFeedback | null => {
  if (!isObj(raw)) return null
  const rpe = num(raw.rpe)
  return {
    ...(parseSlot(raw.sheet) ? { sheet: parseSlot(raw.sheet) } : {}),
    durationMin: num(raw.durationMin), distanceKm: num(raw.distanceKm), avgPace: opt(raw.avgPace),
    rpe: rpe === undefined ? undefined : Math.min(10, Math.max(1, Math.round(rpe))),
    feel: FEELS.includes(raw.feel as string) ? (raw.feel as WorkoutFeedback['feel']) : undefined,
    comment: opt(raw.comment),
    loggedAt: str(raw.loggedAt) || nowISO(),
  }
}

export const parseSheet = (raw: unknown): StrengthSheet | null => {
  if (!isObj(raw)) return null
  const slot = parseSlot(raw.slot)
  if (!slot) return null
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.slice(0, MAX_TEMPLATE_BLOCKS).map(parseBlock).filter((b): b is WorkoutBlock => !!b) : []
  return { id: `sheet-${slot}`, slot, name: str(raw.name).trim().slice(0, 80) || `Scheda ${slot}`, notes: str(raw.notes), blocks, updatedAt: stamp(raw.updatedAt) }
}

export const SURFACES: Surface[] = ['clay', 'hard', 'grass', 'carpet', 'indoor']
export const GOAL_RESULTS: GoalResult[] = ['quali', 'r1', 'r2', 'r3', 'r16', 'qf', 'sf', 'f', 'w']
/** Un torneo dura al massimo 60 giorni: oltre è quasi certamente un errore di data. */
export const MAX_GOAL_DAYS = 60

export const parseGoal = (raw: unknown): Goal | null => {
  if (!isObj(raw) || !isIsoDate(raw.startDate)) return null
  let start = raw.startDate as string
  let end = isIsoDate(raw.endDate) ? (raw.endDate as string) : start
  if (end < start) [start, end] = [end, start]
  if (diffDays(end, start) > MAX_GOAL_DAYS) end = addDays(start, MAX_GOAL_DAYS)
  const surface = SURFACES.includes(raw.surface as Surface) ? (raw.surface as Surface) : undefined
  const result = GOAL_RESULTS.includes(raw.result as GoalResult) ? (raw.result as GoalResult) : undefined
  return {
    id: str(raw.id) || uid('g-'), kind: 'tournament', title: str(raw.title).trim().slice(0, 100) || 'Torneo',
    startDate: start, endDate: end,
    ...(opt(raw.category) ? { category: str(raw.category).slice(0, 60) } : {}),
    ...(surface ? { surface } : {}),
    ...(opt(raw.place) ? { place: str(raw.place).slice(0, 80) } : {}),
    ...(result ? { result } : {}),
    ...(raw.taper === true ? { taper: true } : {}),
    notes: str(raw.notes), createdBy: raw.createdBy === 'athlete' ? 'athlete' : 'coach', updatedAt: stamp(raw.updatedAt),
  }
}

export const parseSession = (raw: unknown): WorkoutSession | null => {
  if (!isObj(raw) || !/^\d{4}-\d{2}-\d{2}$/.test(str(raw.date))) return null
  const base = stamp(raw.updatedAt)
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.map(parseBlock).filter((b): b is WorkoutBlock => !!b) : []
  const sheet = parseSlot(raw.sheet)
  const chosenSheet = parseSlot(raw.chosenSheet)
  const attendance = Array.isArray(raw.attendance) ? raw.attendance.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : undefined
  const makeups = Array.isArray(raw.makeups) ? raw.makeups.flatMap((m): Makeup[] => (isObj(m) && opt(m.name) && opt(m.from) ? [{ name: str(m.name).trim(), from: str(m.from) }] : [])) : []
  return {
    id: str(raw.id) || uid('s-'),
    date: str(raw.date),
    title: str(raw.title, 'Allenamento'),
    discipline: (DISCIPLINES_LIST as readonly string[]).includes(raw.discipline as string) ? (raw.discipline as WorkoutSession['discipline']) : 'strength',
    blocks,
    coachNotes: str(raw.coachNotes),
    createdBy: raw.createdBy === 'athlete' ? 'athlete' : 'coach',
    planUpdatedAt: stamp(raw.planUpdatedAt, base),
    status: STATUSES.includes(raw.status as SessionStatus) ? (raw.status as SessionStatus) : 'planned',
    feedback: parseFeedback(raw.feedback),
    logUpdatedAt: stamp(raw.logUpdatedAt, base),
    updatedAt: base,
    ...(attendance && attendance.length > 0 ? { attendance } : {}),
    ...(makeups.length ? { makeups } : {}),
    ...(sheet ? { sheet } : {}),
    ...(chosenSheet ? { chosenSheet } : {}),
  }
}

const parseDeleted = (raw: unknown): Record<string, string> => {
  const out: Record<string, string> = {}
  if (isObj(raw)) for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') out[k] = stamp(v)
  return out
}

export const parseScheduleSlot = (raw: unknown): ScheduleSlot | null => {
  if (!isObj(raw)) return null
  const day = str(raw.day)
  if (!day) return null
  return {
    id: str(raw.id) || uid('slot-'),
    day,
    startTime: str(raw.startTime),
    endTime: str(raw.endTime),
  }
}

export const parseAthlete = (raw: unknown): AthleteProfile => {
  const r = isObj(raw) ? raw : {}
  const members = Array.isArray(r.members) ? r.members.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : undefined
  const rawSlots = Array.isArray(r.scheduleSlots)
    ? r.scheduleSlots.map(parseScheduleSlot).filter((s): s is ScheduleSlot => !!s)
    : undefined
  return {
    id: str(r.id) || uid('a-'),
    name: str(r.name, 'Atleta'),
    focus: str(r.focus),
    email: typeof r.email === 'string' && r.email ? r.email.toLowerCase() : null,
    athleteCanEdit: r.athleteCanEdit === true,
    coachName: typeof r.coachName === 'string' && r.coachName ? r.coachName : null,
    updatedAt: stamp(r.updatedAt),
    targetKind: r.targetKind === 'group' ? 'group' : 'individual',
    ...(members && members.length > 0 ? { members } : {}),
    schedule: opt(r.schedule),
    color: opt(r.color),
    icon: opt(r.icon),
    mascot: parseMascot(r.mascot),
    ...(rawSlots && rawSlots.length > 0 ? { scheduleSlots: rawSlots } : {}),
  }
}

/** Legge un file JSON di Drive: valori mancanti → predefiniti; file più recenti dell'app → errore. */
export const parseDb = (raw: unknown): TrainingPlanDatabase => {
  if (!isObj(raw)) throw new Error(T('File non valido'))
  const v = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1
  if (v > SCHEMA_VERSION) throw new Error(T('Il file è stato creato da una versione più recente dell’app: aggiorna l’app.'))
  const m = isObj(raw.meta) ? raw.meta : {}
  const now = nowISO()
  const meta: DbMeta = {
    dbId: str(m.dbId) || uid('db-'), createdAt: stamp(m.createdAt, now), updatedAt: stamp(m.updatedAt, now),
    updatedBy: str(m.updatedBy), revision: num(m.revision) ?? 0,
  }
  const sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map(parseSession).filter((s): s is WorkoutSession => !!s)
  const measurements = (Array.isArray(raw.measurements) ? raw.measurements : []).map(parseMeasurement).filter((x): x is Measurement => !!x)
  const strengthSheets = (Array.isArray(raw.strengthSheets) ? raw.strengthSheets : []).map(parseSheet).filter((x): x is StrengthSheet => !!x)
  const goals = sortGoals((Array.isArray(raw.goals) ? raw.goals : []).map(parseGoal).filter((x): x is Goal => !!x))
  return { schemaVersion: SCHEMA_VERSION, meta, athlete: parseAthlete(raw.athlete), sessions, ...(measurements.length ? { measurements: capMeasurements(measurements) } : {}), ...(strengthSheets.length ? { strengthSheets } : {}), ...(goals.length ? { goals } : {}), deleted: parseDeleted(raw.deleted) }
}

const rateOf = (v: unknown): number | undefined => { const n = num(v); return n !== undefined && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : undefined }

export const parseRegistry = (raw: unknown): CoachRegistry => {
  const r = isObj(raw) ? raw : {}
  const athletes: RegistryEntry[] = (Array.isArray(r.athletes) ? r.athletes : []).flatMap((a): RegistryEntry[] => {
    if (!isObj(a) || !str(a.athleteId)) return []
    const members = Array.isArray(a.members) ? a.members.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : undefined
    const rawSlots = Array.isArray(a.scheduleSlots)
      ? a.scheduleSlots.map(parseScheduleSlot).filter((s): s is ScheduleSlot => !!s)
      : undefined
    return [{
      athleteId: str(a.athleteId), name: str(a.name, 'Atleta'), focus: str(a.focus),
      email: typeof a.email === 'string' && a.email ? a.email.toLowerCase() : null,
      fileId: typeof a.fileId === 'string' && a.fileId ? a.fileId : null,
      addedAt: str(a.addedAt) || nowISO(), invitedAt: typeof a.invitedAt === 'string' ? a.invitedAt : null,
      updatedAt: stamp(a.updatedAt),
      targetKind: a.targetKind === 'group' ? 'group' : 'individual',
      ...(a.shareClosed === true ? { shareClosed: true } : {}),
      ...(members && members.length > 0 ? { members } : {}),
      schedule: opt(a.schedule),
      color: opt(a.color),
      icon: opt(a.icon),
      mascot: parseMascot(a.mascot),
      ...(rateOf(a.rate) !== undefined ? { rate: rateOf(a.rate) } : {}),
      ...(rawSlots && rawSlots.length > 0 ? { scheduleSlots: rawSlots } : {}),
    }]
  })
  const templates = (Array.isArray(r.templates) ? r.templates : []).map(parseTemplate).filter((x): x is WorkoutTemplate => !!x).slice(0, MAX_TEMPLATES)
  return { schemaVersion: REGISTRY_VERSION, coachName: str(r.coachName), athletes, templates, deleted: parseDeleted(r.deleted), ...(str(r.calendarId) ? { calendarId: str(r.calendarId) } : {}), updatedAt: stamp(r.updatedAt) }
}

// ---------- unione (merge) ----------
const newerOrEqual = (a: string, b: string) => a >= b

export const mergeSession = (a: WorkoutSession, b: WorkoutSession): WorkoutSession => {
  const plan = newerOrEqual(a.planUpdatedAt, b.planUpdatedAt) ? a : b
  const log = newerOrEqual(a.logUpdatedAt, b.logUpdatedAt) ? a : b
  const { chosenSheet: _c, ...planRest } = plan
  return {
    ...planRest,
    status: log.status, feedback: log.feedback, logUpdatedAt: log.logUpdatedAt,
    ...(log.chosenSheet ? { chosenSheet: log.chosenSheet } : {}),
    attendance: newerOrEqual(a.planUpdatedAt, b.planUpdatedAt) ? (a.attendance ?? b.attendance) : (b.attendance ?? a.attendance),
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
  }
}

function mergeById<T extends { updatedAt: string }>(a: T[], b: T[], key: (x: T) => string, merge: (x: T, y: T) => T): T[] {
  const map = new Map<string, T>()
  for (const x of a) map.set(key(x), x)
  for (const y of b) {
    const x = map.get(key(y))
    map.set(key(y), x ? merge(x, y) : y)
  }
  return [...map.values()]
}

const mergeDeleted = (a: Record<string, string>, b: Record<string, string>) => {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) if (!out[k] || v > out[k]) out[k] = v
  return out
}

/** Unisce due copie dello stesso piano: per record, "vince il più recente"; le cancellazioni sono lapidi. Non cancella mai per assenza. */
export const mergeDb = (local: TrainingPlanDatabase, remote: TrainingPlanDatabase): TrainingPlanDatabase => {
  const deleted = mergeDeleted(local.deleted, remote.deleted)
  const sessions = mergeById(local.sessions, remote.sessions, (s) => s.id, mergeSession).filter((s) => !deleted[s.id] || s.updatedAt > deleted[s.id])
  for (const s of sessions) if (deleted[s.id] && s.updatedAt > deleted[s.id]) delete deleted[s.id]
  // misurazioni: unione per id (vince l'ultima modifica) e lapidi, come gli allenamenti: un client vecchio che riscrive il file senza il campo non le cancella
  const measurements = capMeasurements(
    mergeById(local.measurements ?? [], remote.measurements ?? [], (x) => x.id, (x, y) => (x.updatedAt >= y.updatedAt ? x : y)).filter((x) => !deleted[x.id] || x.updatedAt > deleted[x.id]),
  ).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  // schede di forza: unione per id (= posto 1-5), vince l'ultima modifica; le lapidi valgono come sopra
  const strengthSheets = mergeById(local.strengthSheets ?? [], remote.strengthSheets ?? [], (x) => x.id, (x, y) => (x.updatedAt >= y.updatedAt ? x : y))
    .filter((x) => !deleted[x.id] || x.updatedAt > deleted[x.id])
    .sort((a, b) => a.slot - b.slot)
  for (const x of strengthSheets) if (deleted[x.id] && x.updatedAt > deleted[x.id]) delete deleted[x.id]
  // obiettivi/tornei: come le schede
  const goals = sortGoals(mergeById(local.goals ?? [], remote.goals ?? [], (x) => x.id, (x, y) => (x.updatedAt >= y.updatedAt ? x : y))
    .filter((x) => !deleted[x.id] || x.updatedAt > deleted[x.id]))
  for (const x of goals) if (deleted[x.id] && x.updatedAt > deleted[x.id]) delete deleted[x.id]
  const metaNew = local.meta.updatedAt >= remote.meta.updatedAt ? local.meta : remote.meta
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: { ...metaNew, revision: Math.max(local.meta.revision, remote.meta.revision) },
    athlete: local.athlete.updatedAt >= remote.athlete.updatedAt ? local.athlete : remote.athlete,
    sessions: sessions.sort((x, y) => x.date.localeCompare(y.date) || x.id.localeCompare(y.id)),
    ...(measurements.length ? { measurements } : {}),
    ...(strengthSheets.length ? { strengthSheets } : {}),
    ...(goals.length ? { goals } : {}),
    deleted,
  }
}

export const mergeRegistry = (local: CoachRegistry, remote: CoachRegistry): CoachRegistry => {
  const deleted = mergeDeleted(local.deleted, remote.deleted)
  const athletes = mergeById(local.athletes, remote.athletes, (x) => x.athleteId, (x, y) => (x.updatedAt >= y.updatedAt ? x : y))
    .filter((x) => !deleted[x.athleteId] || x.updatedAt > deleted[x.athleteId])
  // unione per id (vince l'ultima modifica); le cancellazioni valgono per tutti i dispositivi tramite «lapidi»
  const templates = mergeById(local.templates ?? [], remote.templates ?? [], (x) => x.id, (x, y) => (x.updatedAt >= y.updatedAt ? x : y))
    .filter((x) => !deleted[x.id] || x.updatedAt > deleted[x.id])
    .slice(-MAX_TEMPLATES)
  return {
    schemaVersion: REGISTRY_VERSION,
    coachName: local.updatedAt >= remote.updatedAt ? local.coachName : remote.coachName,
    athletes, templates, deleted, updatedAt: local.updatedAt > remote.updatedAt ? local.updatedAt : remote.updatedAt,
    // due dispositivi che hanno creato ciascuno il proprio calendario: vale sempre lo stesso (il minore), così non si rincorrono
    ...((local.calendarId || remote.calendarId) ? { calendarId: [local.calendarId, remote.calendarId].filter((x): x is string => !!x).sort()[0] } : {}),
  }
}

/** Due copie equivalenti (dopo il merge) → non serve inviare. */
export const sameContent = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// ---------- mutazioni pure Db → Db ----------
const touch = (db: TrainingPlanDatabase, by: string): TrainingPlanDatabase['meta'] => ({ ...db.meta, updatedAt: nowISO(), updatedBy: by, revision: db.meta.revision + 1 })

export const upsertSession = (db: TrainingPlanDatabase, s: WorkoutSession, by: string): TrainingPlanDatabase => {
  const now = nowISO()
  const next = { ...s, planUpdatedAt: now, updatedAt: now }
  const deleted = { ...db.deleted }
  delete deleted[s.id]
  const exists = db.sessions.some((x) => x.id === s.id)
  const sessions = exists ? db.sessions.map((x) => (x.id === s.id ? next : x)) : [...db.sessions, next]
  return { ...db, meta: touch(db, by), sessions, deleted }
}

export const removeSession = (db: TrainingPlanDatabase, id: string, by: string): TrainingPlanDatabase => ({
  ...db, meta: touch(db, by), sessions: db.sessions.filter((s) => s.id !== id), deleted: { ...db.deleted, [id]: nowISO() },
})

export const setLog = (db: TrainingPlanDatabase, id: string, status: SessionStatus, feedback: WorkoutFeedback | null, by: string): TrainingPlanDatabase => {
  const now = nowISO()
  return {
    ...db, meta: touch(db, by),
    sessions: db.sessions.map((s) => (s.id === id ? { ...s, status, feedback: feedback ? { ...feedback, loggedAt: now } : null, logUpdatedAt: now, updatedAt: now } : s)),
  }
}

/** Recuperi della sessione (parte «piano», come le presenze). */
export const setMakeups = (db: TrainingPlanDatabase, id: string, makeups: Makeup[], by: string): TrainingPlanDatabase => {
  const now = nowISO()
  return {
    ...db, meta: touch(db, by),
    sessions: db.sessions.map((s) => (s.id === id ? { ...s, makeups: makeups.length ? makeups : undefined, planUpdatedAt: now, updatedAt: now } : s)),
  }
}
export const setAttendance = (db: TrainingPlanDatabase, id: string, attendance: string[], by: string): TrainingPlanDatabase => {
  const now = nowISO()
  return {
    ...db, meta: touch(db, by),
    sessions: db.sessions.map((s) => (s.id === id ? { ...s, attendance, planUpdatedAt: now, updatedAt: now } : s)),
  }
}

// ---------- test e misurazioni ----------
export const newMeasurement = (input: { date: string; metric: string; value: number; label?: string; unit?: string; note?: string }): Measurement => ({
  id: uid('m-'), date: input.date, metric: input.metric, value: input.value,
  ...(input.metric === CUSTOM_METRIC ? { label: (input.label ?? '').trim().slice(0, 40), ...(input.unit?.trim() ? { unit: input.unit.trim().slice(0, 12) } : {}) } : {}),
  ...(input.note?.trim() ? { note: input.note.trim().slice(0, 200) } : {}), updatedAt: nowISO(),
})
export const upsertMeasurement = (db: TrainingPlanDatabase, m: Measurement, by: string): TrainingPlanDatabase => {
  const cur = db.measurements ?? []
  const next = { ...m, updatedAt: nowISO() }
  const deleted = { ...db.deleted }; delete deleted[m.id]
  return { ...db, meta: touch(db, by), measurements: capMeasurements(cur.some((x) => x.id === m.id) ? cur.map((x) => (x.id === m.id ? next : x)) : [...cur, next]), deleted }
}
export const removeMeasurement = (db: TrainingPlanDatabase, id: string, by: string): TrainingPlanDatabase => {
  const rest = (db.measurements ?? []).filter((x) => x.id !== id)
  const { measurements: _drop, ...others } = db
  void _drop
  return { ...others, ...(rest.length ? { measurements: rest } : {}), meta: touch(db, by), deleted: { ...db.deleted, [id]: nowISO() } }
}

export const updateAthlete = (db: TrainingPlanDatabase, patch: Partial<AthleteProfile>, by: string): TrainingPlanDatabase => ({
  ...db, meta: touch(db, by), athlete: { ...db.athlete, ...patch, updatedAt: nowISO() },
})

export const addSessions = (db: TrainingPlanDatabase, list: WorkoutSession[], by: string): TrainingPlanDatabase => {
  let out = db
  for (const s of list) out = upsertSession(out, s, by)
  return out
}

/** Importazione che sovrascrive: toglie gli allenamenti già presenti nelle date coperte dal file (così una reimportazione non li duplica), poi aggiunge i nuovi. */
export const replaceSessions = (db: TrainingPlanDatabase, list: WorkoutSession[], by: string): TrainingPlanDatabase => {
  const dates = new Set(list.map((s) => s.date))
  let out = db
  for (const s of db.sessions) if (dates.has(s.date)) out = removeSession(out, s.id, by)
  return addSessions(out, list, by)
}

export const blankSession = (date: string, createdBy: UserRole): WorkoutSession => {
  const now = nowISO()
  return {
    id: uid('s-'), date, title: '', discipline: 'strength', blocks: [], coachNotes: '', createdBy,
    planUpdatedAt: now, status: 'planned', feedback: null, logUpdatedAt: now, updatedAt: now,
  }
}

export const duplicateSession = (s: WorkoutSession, date: string): WorkoutSession => {
  const now = nowISO()
  const ss = new Map<string, string>()
  const remap = (id?: string) => (id ? (ss.get(id) ?? (ss.set(id, uid('ss-')), ss.get(id)!)) : undefined)
  return {
    ...s, id: uid('s-'), date, status: 'planned', feedback: null, chosenSheet: undefined, attendance: undefined, makeups: undefined,
    blocks: s.blocks.map((b) => ({ ...b, id: uid('b-'), ...(b.supersetId ? { supersetId: remap(b.supersetId) } : {}) })), planUpdatedAt: now, logUpdatedAt: now, updatedAt: now,
  }
}

/** Copia degli allenamenti spostati di `days` giorni; verso un altro piano senza la «Scheda N», che lì indicherebbe un'altra scheda. */
export const copySessions = (list: WorkoutSession[], days: number, samePlan: boolean): WorkoutSession[] =>
  list.map((s) => { const c = duplicateSession(s, addDays(s.date, days)); return samePlan ? c : { ...c, sheet: undefined } })

// ---------- registro del coach ----------
export const upsertEntry = (r: CoachRegistry, e: RegistryEntry): CoachRegistry => {
  const entry = { ...e, updatedAt: nowISO() }
  const deleted = { ...r.deleted }
  delete deleted[e.athleteId]
  const exists = r.athletes.some((x) => x.athleteId === e.athleteId)
  return { ...r, athletes: exists ? r.athletes.map((x) => (x.athleteId === e.athleteId ? entry : x)) : [...r.athletes, entry], deleted, updatedAt: nowISO() }
}
export const removeEntry = (r: CoachRegistry, id: string): CoachRegistry => ({
  ...r, athletes: r.athletes.filter((x) => x.athleteId !== id), deleted: { ...r.deleted, [id]: nowISO() }, updatedAt: nowISO(),
})
export const emptyRegistry = (): CoachRegistry => ({ schemaVersion: REGISTRY_VERSION, coachName: '', athletes: [], templates: [], deleted: {}, updatedAt: nowISO() })

// ---------- modelli di allenamento ----------
export const MAX_TEMPLATES = 100
const MAX_TEMPLATE_BLOCKS = 80

export const parseTemplate = (raw: unknown): WorkoutTemplate | null => {
  if (!isObj(raw) || !str(raw.id)) return null
  const name = str(raw.name).trim().slice(0, 80)
  if (!name) return null
  const blocks = Array.isArray(raw.blocks) ? raw.blocks.slice(0, MAX_TEMPLATE_BLOCKS).map(parseBlock).filter((b): b is WorkoutBlock => !!b) : []
  return {
    id: str(raw.id), name,
    discipline: (DISCIPLINES_LIST as readonly string[]).includes(raw.discipline as string) ? (raw.discipline as WorkoutTemplate['discipline']) : 'strength',
    coachNotes: str(raw.coachNotes), blocks, updatedAt: stamp(raw.updatedAt),
  }
}

/** Copia dei blocchi con id nuovi (e i superset rimappati), per inserirli in un altro allenamento senza collisioni. */
export const cloneBlocks = (blocks: WorkoutBlock[]): WorkoutBlock[] => {
  const ss = new Map<string, string>()
  const remap = (id: string) => { if (!ss.has(id)) ss.set(id, uid('ss-')); return ss.get(id)! }
  return blocks.map((b) => ({ ...b, id: uid('b-'), ...(b.supersetId ? { supersetId: remap(b.supersetId) } : {}) }))
}

/** Un allenamento diventa un modello (senza data, stato, feedback, presenze). */
export const templateFromSession = (s: WorkoutSession, name: string): WorkoutTemplate => ({
  id: uid('tpl-'), name: name.trim().slice(0, 80) || s.title.trim() || 'Modello', discipline: s.discipline, coachNotes: s.coachNotes, blocks: cloneBlocks(s.blocks), updatedAt: nowISO(),
})

/** Applica un modello a un allenamento nuovo: titolo, disciplina, note e blocchi (con id nuovi); data e autore restano. */
export const applyTemplate = (s: WorkoutSession, tpl: WorkoutTemplate): WorkoutSession => ({
  ...s, title: tpl.name, discipline: tpl.discipline, coachNotes: tpl.coachNotes, blocks: cloneBlocks(tpl.blocks),
})

/** L'atleta sceglie quale scheda fare (parte «log»: non tocca il piano del coach). */
export const setChosenSheet = (db: TrainingPlanDatabase, id: string, slot: SheetSlot | undefined, by: string): TrainingPlanDatabase => {
  const now = nowISO()
  return { ...db, meta: touch(db, by), sessions: db.sessions.map((s) => (s.id === id ? { ...s, chosenSheet: slot, logUpdatedAt: now, updatedAt: now } : s)) }
}

/** Scheda condivisa (posto 1-5) a partire da un modello del coach: blocchi copiati con id nuovi, poi il coach la può affinare. */
export const sheetFromTemplate = (tpl: WorkoutTemplate, slot: SheetSlot): StrengthSheet => ({
  id: `sheet-${slot}`, slot, name: tpl.name, notes: tpl.coachNotes, blocks: cloneBlocks(tpl.blocks), updatedAt: nowISO(),
})
/** Inserisce/sostituisce la scheda nel posto indicato (una lapide precedente non conta più). */
export const putSheet = (db: TrainingPlanDatabase, sheet: StrengthSheet, by: string): TrainingPlanDatabase => {
  const entry = { ...sheet, id: `sheet-${sheet.slot}`, updatedAt: nowISO() }
  const deleted = { ...db.deleted }; delete deleted[entry.id]
  const rest = (db.strengthSheets ?? []).filter((x) => x.id !== entry.id)
  return { ...db, strengthSheets: [...rest, entry].sort((a, b) => a.slot - b.slot), deleted, meta: touch(db, by) }
}
export const dropSheet = (db: TrainingPlanDatabase, slot: SheetSlot, by: string): TrainingPlanDatabase => {
  const { strengthSheets: cur, ...others } = db
  const rest = (cur ?? []).filter((x) => x.slot !== slot)
  return { ...others, ...(rest.length ? { strengthSheets: rest } : {}), deleted: { ...db.deleted, [`sheet-${slot}`]: nowISO() }, meta: touch(db, by) }
}

export const upsertTemplate = (r: CoachRegistry, tpl: WorkoutTemplate): CoachRegistry => {
  const entry = { ...tpl, updatedAt: nowISO() }
  const deleted = { ...r.deleted }; delete deleted[tpl.id]
  const exists = r.templates.some((x) => x.id === tpl.id)
  const templates = exists ? r.templates.map((x) => (x.id === tpl.id ? entry : x)) : [...r.templates, entry]
  return { ...r, templates: templates.slice(-MAX_TEMPLATES), deleted, updatedAt: nowISO() }
}
export const removeTemplate = (r: CoachRegistry, id: string): CoachRegistry => ({
  ...r, templates: r.templates.filter((x) => x.id !== id), deleted: { ...r.deleted, [id]: nowISO() }, updatedAt: nowISO(),
})

// ---------- statistiche ----------
export const sessionsOn = (db: TrainingPlanDatabase, date: string) => db.sessions.filter((s) => s.date === date)
export const inRange = (db: TrainingPlanDatabase, from: string, to: string) => db.sessions.filter((s) => s.date >= from && s.date <= to)

export interface PeriodStats { planned: number; done: number; partial: number; skipped: number; minutes: number; km: number; avgRpe: number | null }

export const periodStats = (sessions: WorkoutSession[]): PeriodStats => {
  const st: PeriodStats = { planned: sessions.length, done: 0, partial: 0, skipped: 0, minutes: 0, km: 0, avgRpe: null }
  let rpeSum = 0, rpeN = 0
  for (const s of sessions) {
    if (s.status === 'done') st.done++
    else if (s.status === 'partial') st.partial++
    else if (s.status === 'skipped') st.skipped++
    if (s.status === 'done' || s.status === 'partial') {
      st.minutes += s.feedback?.durationMin ?? 0
      st.km += s.feedback?.distanceKm ?? 0
      if (s.feedback?.rpe) { rpeSum += s.feedback.rpe; rpeN++ }
    }
  }
  st.avgRpe = rpeN ? rpeSum / rpeN : null
  return st
}

export const lastCompleted = (db: TrainingPlanDatabase): WorkoutSession | null =>
  db.sessions.filter((s) => s.status === 'done' || s.status === 'partial').sort((a, b) => b.date.localeCompare(a.date))[0] ?? null

// ---------- obiettivi / tornei ----------
const sortGoals = (g: Goal[]) => g.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id))
export const blankGoal = (date: string, createdBy: UserRole): Goal => ({ id: uid('g-'), kind: 'tournament', title: '', startDate: date, endDate: date, taper: true, notes: '', createdBy, updatedAt: nowISO() })
export const putGoal = (db: TrainingPlanDatabase, g: Goal, by: string): TrainingPlanDatabase => {
  const entry = parseGoal({ ...g, updatedAt: nowISO() })
  if (!entry) return db
  const deleted = { ...db.deleted }
  delete deleted[entry.id]
  const rest = (db.goals ?? []).filter((x) => x.id !== entry.id)
  return { ...db, goals: sortGoals([...rest, entry]), deleted, meta: touch(db, by) }
}
export const dropGoal = (db: TrainingPlanDatabase, id: string, by: string): TrainingPlanDatabase => {
  const { goals: cur, ...others } = db
  const rest = (cur ?? []).filter((x) => x.id !== id)
  return { ...others, ...(rest.length ? { goals: rest } : {}), deleted: { ...db.deleted, [id]: nowISO() }, meta: touch(db, by) }
}
/** Obiettivi che toccano l'intervallo [from, to] (estremi compresi). */
export const goalsIn = (db: TrainingPlanDatabase, from: string, to: string = from): Goal[] => (db.goals ?? []).filter((g) => g.startDate <= to && g.endDate >= from)
/** Torneo che inizia nei prossimi 7 giorni (dopo `date`) e chiede lo scarico: la settimana prima si suggerisce di alleggerire. */
export const taperFor = (db: TrainingPlanDatabase, date: string): { goal: Goal; days: number } | null => {
  for (const g of db.goals ?? []) {
    if (!g.taper) continue
    const n = diffDays(g.startDate, date)
    if (n >= 1 && n <= 7) return { goal: g, days: n }
  }
  return null
}
/** Obiettivo in corso oggi, oppure il prossimo entro `within` giorni. */
export const nextGoal = (db: TrainingPlanDatabase, today: string, within = 30): { goal: Goal; days: number } | null => {
  const now = goalsIn(db, today)[0]
  if (now) return { goal: now, days: 0 }
  const next = (db.goals ?? []).find((g) => g.startDate > today && diffDays(g.startDate, today) <= within)
  return next ? { goal: next, days: diffDays(next.startDate, today) } : null
}
