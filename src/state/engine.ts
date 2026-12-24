import { t } from '../i18n'
import { idbDel, idbGet, idbKeys, idbSet } from '../lib/idb'
import {
  emptyRegistry, mergeDb, placeholderDb, mergeRegistry, newAthlete, newDb, parseDb, parseRegistry, removeEntry, sameContent, updateAthlete, upsertEntry, removeTemplate, templateFromSession, upsertTemplate } from '../lib/db'
import { parseFileId } from '../lib/invite'
import { slug, uid } from '../lib/ids'
import { addDays, nowISO, todayISO } from '../lib/dates'
import { addNotification } from '../lib/notifications'
import { diffNotifications } from '../lib/notifyDiff'
import type { GroupPlan } from '../lib/makeups'
import { sampleDb } from '../lib/sample'
import { moveInOrder, orderSources, withMainFirst } from '../lib/planOrder'
import * as drive from '../services/googleDriveService'
import * as push from '../services/pushService'
import * as cal from '../services/calendarService'
import { desiredEvents, eventHash, PAST_DAYS } from '../lib/calendarSync'
import * as bridge from '../services/bridgeService'
import * as deleg from '../services/delegateService'
import { coachRestricted, isCoachEmail } from '../lib/coachAccess'
import { captureSession, getSession, health, logoutSession, workerUrl, WorkerError, type Health } from '../services/workerService'
import type { AthleteMascotId, CoachRegistry, RegistryEntry, ScheduleSlot, SessionStatus, Source, SyncStatus, TargetKind, TrainingPlanDatabase, UserRole, WorkoutSession, WorkoutTemplate } from '../types'

export const SYNC_EVERY_MS = 120_000
export const DEBOUNCE_MS = 2_000

interface RT {
  db: TrainingPlanDatabase | null
  status: SyncStatus
  lastSync: string | null
  error: string | null
  rev: string | null // versione di Drive a cui corrisponde la copia locale
  dirty: boolean
  reconciled: boolean // false = prima di inviare si rilegge Drive (una copia persa non sovrascrive mai Drive)
  seq: number
  canEdit: boolean
}
interface Linked { id: string; fileId: string; name: string }
export interface Toast { id: number; msg: string; kind: 'ok' | 'err' | 'info'; action?: { label: string; onClick: () => void } }
export type AuthState = 'out' | 'in' | 'expired'
/** Notifica in coda: parte dopo che i dati sono stati inviati a Drive. */
interface Notice { tag: string; source: string; title: string; body: string; at: number }
export type PlanEvent = { type: 'plan'; title?: string } | { type: 'log'; session: WorkoutSession; status: SessionStatus }

const LS = {
  get: (k: string) => { try { return localStorage.getItem('trainer:' + k) } catch { return null } },
  set: (k: string, v: string | null) => { try { v === null ? localStorage.removeItem('trainer:' + k) : localStorage.setItem('trainer:' + k, v) } catch { /* ignora */ } },
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

export class Engine {
  version = 0
  private listeners = new Set<() => void>()
  private rt = new Map<string, RT>()
  private timers = new Map<string, ReturnType<typeof setTimeout>>()
  private locks = new Map<string, Promise<void>>()
  private started = false
  private interval: ReturnType<typeof setInterval> | null = null

  /** Coach che stiamo impersonando (delega): l'app usa il suo accesso e mostra i suoi atleti. */
  impersonating: string | null = deleg.impersonatedCoach()
  role: UserRole = this.impersonating || (LS.get('role') as UserRole) === 'coach' ? 'coach' : 'athlete'
  // all'avvio si apre il piano PRINCIPALE (il primo nell'ordine scelto), non l'ultimo usato
  private storedActive: string | null = null
  private planOrder: string[] = (() => { try { const v = JSON.parse(LS.get('planOrder') || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [] } catch { return [] } })()
  demoEnabled = LS.get('demo') !== '0'
  profileName = LS.get('profileName') || ''
  private personalFileId: string | null = LS.get('personalFileId')
  private personalSearched = false
  private registryFileId: string | null = LS.get('registryFileId')
  private linked: Linked[] = (() => { try { return JSON.parse(LS.get('linked') || '[]') as Linked[] } catch { return [] } })()
  registry: CoachRegistry = emptyRegistry()
  private registryDirty = false
  private registryRev: string | null = null
  private registryReconciled = false
  account: drive.About | null = null
  authState: AuthState = drive.getToken() ? 'in' : drive.rememberedAccount() || getSession() ? 'expired' : 'out'
  /** Esito del ritorno dalla pagina di consenso del Worker (letto prima che l'indirizzo venga ripulito). */
  private sessionReturn = typeof location !== 'undefined' ? captureSession() : null
  workerHealth: Health | null = null
  private pushQ: Notice[] = []
  private tokenP: Promise<boolean> | null = null
  ready = false
  /** false finché non si sa se c'è già un accesso valido (evita il lampo della schermata di accesso). */
  authChecked = false
  private gateDismissed = false
  online = typeof navigator === 'undefined' ? true : navigator.onLine
  toast: Toast | null = null
  cacheOk = true

  // ---------- osservabilità ----------
  subscribe = (cb: () => void) => { this.listeners.add(cb); return () => { this.listeners.delete(cb) } }
  getVersion = () => this.version
  private emit() { this.version++; this.listeners.forEach((l) => l()) }
  notify(msg: string, kind: Toast['kind'] = 'ok', action?: Toast['action']) { this.toast = { id: Date.now() + Math.random(), msg, kind, action }; this.emit() }

  // ---------- avvio ----------
  async start() {
    if (this.started) return
    this.started = true
    const reg = await idbGet<CoachRegistry>('registry')
    if (reg) this.registry = parseRegistry(reg)
    if (this.registryFileId) { const r = await idbGet<{ rev: string }>('registry-meta'); this.registryRev = r?.rev ?? null }
    await Promise.all(this.allSources().map((s) => this.ensureLoaded(s)))
    this.pushQ = (await idbGet<Notice[]>('pushq')) ?? []
    this.ready = true
    this.emit()
    void health().then((h) => { this.workerHealth = h; this.emit() })
    window.addEventListener('online', () => { this.online = true; this.emit(); void this.syncAll() })
    window.addEventListener('offline', () => { this.online = false; this.emit() })
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void this.syncAll() })
    this.interval = setInterval(() => void this.syncAll(), SYNC_EVERY_MS)
    this.renewTimer = setInterval(() => void this.renewIfNeeded(), 60_000)
    if (this.sessionReturn === 'error') this.notify(t('Accesso a Google non riuscito.'), 'err')
    if (await this.ensureToken()) {
      await this.loadAccount()
      if (this.sessionReturn === 'ok' && this.account) this.notify(t('Collegato a Google come {email}', { email: this.account.email }))
      this.finishOnboarding()
    }
    this.authChecked = true
    this.emit()
    void this.syncAll()
  }
  private renewTimer: ReturnType<typeof setInterval> | null = null
  /** Con la sessione persistente il token si rinnova da solo, anche in background, prima che scada. */
  private async renewIfNeeded() {
    if (getSession() && drive.tokenSecondsLeft() < 600 && navigator.onLine) await this.ensureToken(true)
  }
  stop() { if (this.interval) clearInterval(this.interval); if (this.renewTimer) clearInterval(this.renewTimer); this.timers.forEach(clearTimeout) }

  // ---------- elenco dei piani ----------
  private personal = (): Source => ({ id: 'personal', kind: 'personal', fileId: this.personalFileId, name: t('Il mio piano') })
  private demos = (): Source[] => this.demoEnabled
    ? ([1, 2] as const).map((n) => ({ id: `demo:${n}`, kind: 'demo' as const, fileId: null, name: this.rt.get(`demo:${n}`)?.db?.athlete.name ?? `Demo ${n}` }))
    : []
  private athletes = (): Source[] => this.registry.athletes.map((e) => ({ id: 'athlete:' + e.athleteId, kind: 'coach-athlete' as const, fileId: e.fileId, name: e.name }))
  private linkedSources = (): Source[] => this.linked.map((l) => ({ id: l.id, kind: 'linked' as const, fileId: l.fileId, name: this.rt.get(l.id)?.db?.athlete.name || l.name }))
  allSources = (): Source[] => this.impersonating ? this.athletes() : [this.personal(), ...this.athletes(), ...this.linkedSources(), ...this.demos()]
  /** App privata del coach (VITE_COACH_EMAILS impostata): l'atleta entra solo su invito del coach, vede solo il piano che il coach gli ha dato
   *  (nome e disciplina li decide il coach) e non ha un piano suo né la demo. Senza la variabile l'app resta aperta come prima. */
  inviteOnly = () => coachRestricted()
  /** Atleta con accesso fatto ma senza nessun invito collegato: vede la schermata «aspetta l'invito». */
  needsInvite = () => this.inviteOnly() && this.role === 'athlete' && this.authState !== 'out' && this.linked.length === 0
  /** Nome e disciplina dell'atleta, decisi dal coach nel piano collegato. */
  athleteProfile = () => {
    const l = this.linked[0]
    const a = l ? this.rt.get(l.id)?.db?.athlete : null
    return { name: a?.name || l?.name || '', focus: a?.focus || '' }
  }
  /** Piani visibili con il ruolo corrente. */
  /** Piani visibili con il ruolo corrente, nell'ordine scelto (predefinito: i piani dei coach prima del proprio). */
  sources = (): Source[] =>
    orderSources(
      this.impersonating
        ? this.athletes()
        : this.role === 'coach'
        ? [...this.athletes(), ...this.demos().slice(0, 2), this.personal()]
        : this.inviteOnly() ? this.linkedSources() : [...this.linkedSources(), this.personal(), ...this.demos().slice(0, 1)],
      this.planOrder,
    )
  /** Il piano principale è il primo: si apre all'avvio e dopo il collegamento a un coach. */
  active = (): Source | null => {
    const list = this.sources()
    const demoFirst = this.demoEnabled && this.role === 'athlete' && !this.linked.length && !this.inviteOnly() // prima dell'accesso: si parte dalla demo
    return list.find((s) => s.id === this.storedActive) ?? (demoFirst ? list.find((s) => s.kind === 'demo') : undefined) ?? list[0] ?? null
  }
  private persistOrder() { LS.set('planOrder', JSON.stringify(this.planOrder)) }
  /** Imposta l'ordine dei piani (primo = principale); mantiene la posizione degli altri ruoli. */
  setPlanOrder(ids: string[]) { this.planOrder = [...ids, ...this.planOrder.filter((x) => !ids.includes(x))]; this.persistOrder(); this.emit() }
  movePlan(id: string, dir: -1 | 1) { this.setPlanOrder(moveInOrder(this.sources().map((s) => s.id), id, dir)) }
  /** Gruppi del coach (con allievi) e i loro piani: servono per i recuperi tra gruppi. */
  groupPlans = (): GroupPlan[] => this.role !== 'coach' ? [] : this.sources().filter((x) => x.kind === 'coach-athlete' || x.kind === 'demo').flatMap((x) => {
    const db = this.dbOf(x.id)
    return db && db.athlete.targetKind === 'group' && (db.athlete.members?.length ?? 0) > 0 ? [{ id: x.id, name: db.athlete.name, db }] : []
  })
  activeDb = () => { const a = this.active(); return a ? this.dbOf(a.id) : null }
  dbOf = (id: string) => this.rt.get(id)?.db ?? null
  statusOf = (id: string) => {
    const r = this.rt.get(id)
    return { status: (r?.status ?? 'local') as SyncStatus, lastSync: r?.lastSync ?? null, error: r?.error ?? null, dirty: !!r?.dirty }
  }
  canEditPlan = (s: Source | null) => {
    if (!s) return false
    if (s.kind !== 'linked') return true
    const r = this.rt.get(s.id)
    return !!r?.db?.athlete.athleteCanEdit && r.canEdit
  }
  canLog = (s: Source | null) => !!s && (s.kind !== 'linked' || this.rt.get(s.id)?.canEdit !== false)
  isAuthed = () => this.authState === 'in'
  by = () => this.account?.email || this.role

  setActive(id: string) { this.storedActive = id; LS.set('active', id); this.emit() }
  setRole(r: UserRole) {
    if (this.impersonating) return // con la delega il ruolo è sempre Coach
    if (r === 'coach' && !this.canBeCoach()) { this.notify(t('Solo l’account del coach può usare il ruolo Coach.'), 'err'); return }
    this.role = r; LS.set('role', r); this.emit(); void this.syncAll()
  }
  /** Account abilitato al ruolo Coach? Con la restrizione attiva serve un account Google verificato: chi non ha fatto l'accesso (o è un atleta)
   *  non può passare a Coach. L'esito si ricorda sul dispositivo, così il coach lo ritrova anche offline. */
  private coachOk: boolean | null = LS.get('coach_ok') === '1' ? true : null
  canBeCoach = () => !coachRestricted() || this.coachOk === true || !!this.impersonating
  /** Dopo aver saputo l'account: chi non è il coach torna atleta. */
  private async checkCoach() {
    this.coachOk = !coachRestricted() || (!!this.account && (await isCoachEmail(this.account.email)))
    LS.set('coach_ok', this.coachOk ? '1' : '0')
    if (!this.coachOk && this.role === 'coach') {
      this.role = 'athlete'; LS.set('role', 'athlete')
      this.storedActive = 'personal'; LS.set('active', 'personal')
      this.notify(t('Solo l’account del coach può usare il ruolo Coach: entri come atleta.'), 'err')
      this.emit(); void this.syncAll()
    } else this.emit()
  }
  setDemo(on: boolean) {
    this.demoEnabled = on; LS.set('demo', on ? '1' : '0')
    if (!on) { void idbDel('db:demo:1'); void idbDel('db:demo:2'); this.rt.delete('demo:1'); this.rt.delete('demo:2') }
    else void Promise.all(this.demos().map((s) => this.ensureLoaded(s)).concat()).then(() => this.emit())
    this.emit()
  }
  setProfileName(name: string) {
    if (this.impersonating) return // il nome del coach non lo cambia il delegato
    this.profileName = name; LS.set('profileName', name)
    this.mutate('personal', (db) => updateAthlete(db, { name: name || t('Io') }, this.by()))
    if (this.registry.coachName !== name) { this.registry = { ...this.registry, coachName: name, updatedAt: nowISO() }; this.touchRegistry() }
  }

  // ---------- caricamento / persistenza locale ----------
  private ensureRT(id: string): RT {
    let r = this.rt.get(id)
    if (!r) { r = { db: null, status: 'local', lastSync: null, error: null, rev: null, dirty: false, reconciled: false, seq: 0, canEdit: true }; this.rt.set(id, r) }
    return r
  }
  private async ensureLoaded(s: Source) {
    const r = this.ensureRT(s.id)
    if (r.db) return
    const cached = await idbGet<{ db: TrainingPlanDatabase; rev: string | null; dirty: boolean }>('db:' + s.id)
    if (cached) {
      try { r.db = parseDb(cached.db); r.rev = cached.rev; r.dirty = !!cached.dirty; r.reconciled = false; r.status = s.fileId ? (r.dirty ? 'pending' : 'synced') : 'local'; return } catch { /* copia danneggiata: si ricrea */ }
    }
    if (s.kind === 'demo') r.db = sampleDb(s.id === 'demo:2' ? 2 : 1)
    else if (s.kind === 'personal') r.db = placeholderDb(newAthlete(this.profileName || t('Io')), this.by())
    else if (s.kind === 'coach-athlete') {
      const e = this.registry.athletes.find((x) => 'athlete:' + x.athleteId === s.id)
      if (e) {
        const a = newAthlete(e.name, e.focus, e.email, this.profileName || null, e.targetKind ?? 'individual', e.members ?? [], e.schedule ?? '', e.color, e.icon, e.scheduleSlots, e.mascot)
        a.id = e.athleteId
        r.db = placeholderDb(a, this.by()) // il contenuto vero è su Drive: non deve mai sovrascriverlo
      }
    }
    if (r.db) { r.dirty = s.kind !== 'demo'; await this.persist(s.id) }
  }
  private async persist(id: string) {
    const r = this.rt.get(id)
    if (!r?.db) return
    const ok = await idbSet('db:' + id, { db: r.db, rev: r.rev, dirty: r.dirty })
    if (ok !== this.cacheOk) { this.cacheOk = ok; this.emit() }
  }
  private async persistRegistry() {
    await idbSet('registry', this.registry)
    await idbSet('registry-meta', { rev: this.registryRev })
  }

  // ---------- modifiche ----------
  mutate(id: string, fn: (db: TrainingPlanDatabase) => TrainingPlanDatabase) {
    const r = this.rt.get(id)
    if (!r?.db) return
    r.db = fn(r.db)
    r.seq++
    const s = this.allSources().find((x) => x.id === id)
    if (s && s.kind !== 'demo') { r.dirty = true; r.status = this.online ? 'pending' : 'offline'; this.schedule(id) }
    void this.persist(id)
    // il nome/profilo dell'atleta si rispecchia nel registro del coach
    if (s?.kind === 'coach-athlete') {
      const e = this.registry.athletes.find((x) => 'athlete:' + x.athleteId === id)
      if (
        e &&
        (e.name !== r.db.athlete.name ||
          e.focus !== r.db.athlete.focus ||
          e.targetKind !== r.db.athlete.targetKind ||
          e.schedule !== r.db.athlete.schedule ||
          e.color !== r.db.athlete.color ||
          e.icon !== r.db.athlete.icon ||
          e.mascot !== r.db.athlete.mascot ||
          JSON.stringify(e.scheduleSlots) !== JSON.stringify(r.db.athlete.scheduleSlots) ||
          JSON.stringify(e.members) !== JSON.stringify(r.db.athlete.members))
      ) {
        this.registry = upsertEntry(this.registry, {
          ...e,
          name: r.db.athlete.name,
          focus: r.db.athlete.focus,
          targetKind: r.db.athlete.targetKind,
          schedule: r.db.athlete.schedule,
          color: r.db.athlete.color,
          icon: r.db.athlete.icon,
          mascot: r.db.athlete.mascot,
          scheduleSlots: r.db.athlete.scheduleSlots,
          members: r.db.athlete.members,
        })
        this.touchRegistry(false)
      }
    }
    this.emit()
  }
  private schedule(id: string) {
    const old = this.timers.get(id)
    if (old) clearTimeout(old)
    this.timers.set(id, setTimeout(() => void this.syncSource(id), DEBOUNCE_MS))
  }
  private touchRegistry(emit = true) {
    this.registryDirty = true
    void this.persistRegistry()
    if (emit) this.emit()
    const old = this.timers.get('registry')
    if (old) clearTimeout(old)
    this.timers.set('registry', setTimeout(() => void this.syncRegistry(), DEBOUNCE_MS))
  }

  // ---------- tariffe per lezione (registro privato del coach; per le demo solo su questo dispositivo) ----------
  rateOf(sourceId: string): number | undefined {
    const e = this.registry.athletes.find((x) => 'athlete:' + x.athleteId === sourceId)
    if (e) return e.rate
    const v = parseFloat(LS.get('rate:' + sourceId) ?? '')
    return Number.isFinite(v) ? v : undefined
  }
  setRate(sourceId: string, rate: number | undefined) {
    const e = this.registry.athletes.find((x) => 'athlete:' + x.athleteId === sourceId)
    if (e) {
      const { rate: _old, ...rest } = e
      void _old
      this.registry = upsertEntry(this.registry, { ...rest, ...(rate !== undefined && rate >= 0 ? { rate } : {}) })
      this.touchRegistry()
    } else { LS.set('rate:' + sourceId, rate === undefined ? null : String(rate)); this.emit() }
  }

  // ---------- modelli di allenamento (nel registro del coach: si sincronizzano con Drive) ----------
  templates = (): WorkoutTemplate[] => this.registry.templates ?? []
  saveTemplate(s: WorkoutSession, name: string) {
    this.registry = upsertTemplate(this.registry, templateFromSession(s, name))
    this.touchRegistry()
  }
  /** Scheda/modello già pronto (id e contenuto decisi dalla pagina Schede). */
  saveTemplateRaw(tpl: WorkoutTemplate) {
    this.registry = upsertTemplate(this.registry, tpl)
    this.touchRegistry()
  }
  removeTemplate(id: string) {
    this.registry = removeTemplate(this.registry, id)
    this.touchRegistry()
  }

  // ---------- account Google ----------
  /** Token valido, rinnovandolo (sessione del Worker o rinnovo silenzioso di Google) se serve. Le chiamate parallele condividono lo stesso rinnovo. */
  private ensureToken(force = false): Promise<boolean> {
    if (!force && drive.getToken()) { this.setAuth('in'); return Promise.resolve(true) }
    if (this.tokenP) return this.tokenP
    this.tokenP = (async () => {
      const session = !!getSession()
      if (!session && (!drive.rememberedAccount() || !drive.config.clientId())) { this.setAuth('out'); return false }
      try { await drive.signIn(false); this.setAuth('in'); return true }
      catch (e) {
        if (e instanceof drive.DriveError && e.status === 0 && session) return !!drive.getToken() // Worker irraggiungibile: nessuna schermata di accesso, si resta sui dati locali
        if (this.impersonating && !deleg.impersonatedCoach()) { void this.leaveImpersonation(); return false } // delega tolta dal coach
        this.setAuth('expired'); return false
      }
    })().finally(() => { this.tokenP = null })
    return this.tokenP
  }
  private setAuth(s: AuthState) { if (this.authState !== s) { this.authState = s; this.emit() } }

  async connect() {
    try {
      await drive.signIn(true)
      this.account = await drive.getAbout()
      await this.checkCoach()
      this.setAuth('in')
      this.notify(t('Collegato a Google come {email}', { email: this.account.email }))
      this.finishOnboarding()
      await this.syncAll()
    } catch (e) { this.notify(errMsg(e), 'err') }
  }

  // ---------- schermata di accesso ----------
  /** 'login' = primo accesso, 'relogin' = sessione scaduta; null = nessuna schermata. Chi ha scelto la demo non la vede. */
  gateMode = (): 'login' | 'relogin' | null => {
    if (!this.authChecked) return null
    if (this.authState === 'out' && this.inviteOnly()) return 'login' // app privata: senza account non si entra (niente demo)
    if (LS.get('gate') === 'skip') return null
    if (this.authState === 'out') return 'login'
    if (this.authState === 'expired' && this.online && !this.gateDismissed) return 'relogin'
    return null
  }
  /** Prova senza account: l'app resta locale (dati demo) finché non si collega Google dal Profilo. Vale il ruolo scelto nella schermata iniziale (così il tour è quello giusto). */
  skipGate(role?: UserRole) {
    if (this.inviteOnly()) return
    if (role && (role !== 'coach' || this.canBeCoach())) { this.role = role; LS.set('role', role) }
    else if (role === 'coach') this.notify(t('Per entrare come Coach accedi con Google: senza account puoi provare l’app solo come atleta.'), 'info')
    LS.set('gate', 'skip'); this.emit()
  }
  dismissRelogin() { this.gateDismissed = true; this.emit() }
  /** Accesso dalla schermata iniziale: ruolo scelto. Un atleta trova da solo il piano a cui il coach lo ha invitato con l'email. */
  async beginLogin(role: UserRole) {
    this.role = role; LS.set('role', role)
    if (LS.get('gate') !== 'skip' && !LS.get('onboarded')) LS.set('onboard', '1')
    this.emit()
    await this.connect()
  }
  /** Al primo accesso riuscito: via i dati demo, si parte dal piano personale (atleta). */
  private finishOnboarding() {
    if (LS.get('onboard') !== '1') return
    LS.set('onboard', null); LS.set('onboarded', '1'); LS.set('gate', null)
    this.demoEnabled = false; LS.set('demo', '0')
    void idbDel('db:demo:1'); void idbDel('db:demo:2'); this.rt.delete('demo:1'); this.rt.delete('demo:2')
    this.storedActive = this.role === 'athlete' && !this.inviteOnly() ? 'personal' : null; LS.set('active', this.storedActive)
    this.emit()
  }
  async loadAccount() {
    if (this.account || !drive.getToken()) return
    try { this.account = await drive.getAbout(); await this.checkCoach() } catch { /* ignora */ }
  }
  async disconnect() {
    if (this.impersonating) await this.wipeCoachCache()
    deleg.setImpersonatedCoach(null); this.impersonating = null
    const tok = drive.getToken()
    if (push.pushWanted()) await push.disablePush(tok).catch(() => undefined)
    await logoutSession()
    drive.signOut()
    this.account = null; this.coachOk = null; LS.set('coach_ok', '0'); this.authState = 'out'
    this.rt.forEach((r) => { if (r.status !== 'local') r.status = r.dirty ? 'pending' : 'local' })
    this.emit()
  }
  hasPersistentLogin = () => !!getSession()

  // ---------- sincronizzazione ----------
  async syncAll() {
    if (!this.started) return
    await this.syncRegistry()
    await Promise.all(this.allSources().filter((s) => s.kind !== 'demo').map((s) => this.syncSource(s.id)))
    if (!this.impersonating) { void this.syncPush(); void this.registerHouses(); void this.checkInvites() }
    void this.refreshDelegation()
    if (this.role === 'coach' && !this.impersonating) void this.syncCalendarNow()
  }

  syncSource(id: string): Promise<void> {
    const prev = this.locks.get(id) ?? Promise.resolve()
    const next = prev.then(() => this.doSync(id)).catch(() => undefined)
    this.locks.set(id, next)
    return next
  }

  private fileNameFor(s: Source) {
    return s.kind === 'personal' ? drive.PERSONAL_FILE : `training-plan-${slug(s.name)}-${s.id.split(':')[1]?.slice(-4) || 'x'}.json`
  }

  private async doSync(id: string) {
    const s = this.allSources().find((x) => x.id === id)
    const r = this.rt.get(id)
    if (!s || !r?.db || s.kind === 'demo') return
    // piani del coach/personali senza file e senza Google → restano locali
    if (!navigator.onLine) { this.online = false; r.status = 'offline'; this.emit(); return }
    this.online = true
    if (!(await this.ensureToken())) { r.status = this.authState === 'out' && !s.fileId ? 'local' : 'auth'; this.emit(); return }
    r.status = 'syncing'; this.emit()
    try {
      if (!s.fileId) {
        if (s.kind === 'linked') return
        if (s.kind === 'personal' && this.role === 'athlete' && this.inviteOnly()) { r.status = 'local'; this.emit(); return } // l'atleta non ha un piano suo
        // dispositivo o indirizzo nuovo: se il piano personale è già su Drive si riprende quello, invece di crearne un secondo
        if (s.kind === 'personal' && !this.personalSearched) {
          const found = await drive.findPersonalFile()
          this.personalSearched = true
          if (found) { this.setFileId(s, found.id); r.reconciled = false; s.fileId = found.id }
        }
      }
      if (!s.fileId) {
        // il coach non è obbligato ad avere un piano personale: per lui il file nasce quando c'è qualcosa; l'atleta lo ha subito dopo l'accesso
        if (s.kind === 'personal' && this.role === 'coach' && r.db.sessions.length === 0) { r.status = 'local'; r.dirty = false; await this.persist(id); this.emit(); return } // piano vuoto: niente da inviare, quindi nessun avviso «da sincronizzare»
        const meta = await drive.createFile(this.fileNameFor(s), r.db, 'athlete')
        this.setFileId(s, meta.id)
        r.rev = meta.version; r.dirty = false; r.reconciled = true; r.canEdit = true
      } else {
        const meta = await drive.getMeta(s.fileId)
        r.canEdit = meta.canEdit
        let needPush = r.dirty
        if (!r.reconciled || meta.version !== r.rev) {
          const remote = parseDb(await drive.download(s.fileId))
          const local = r.db // letto dopo l'attesa: nessuna modifica va persa
          const merged = mergeDb(local, remote)
          if (!sameContent(merged, local)) {
            // avvisi in-app per ciò che ha cambiato un altro utente (non alla prima sincronizzazione di questo dispositivo)
            if (r.rev !== null) for (const n of diffNotifications(local, merged, s.kind, s.id)) addNotification(n)
            r.db = merged; r.seq++
          }
          needPush = !sameContent(merged, remote)
          r.reconciled = true; r.rev = meta.version
        }
        if (needPush && meta.canEdit) {
          const seq = r.seq
          const m = await drive.updateFile(s.fileId, r.db)
          r.rev = m.version
          r.dirty = r.seq !== seq
          if (r.dirty) this.schedule(id)
        } else if (needPush) { r.error = t('Sola lettura: non puoi modificare questo piano.') }
        else r.dirty = false
      }
      r.status = r.dirty ? 'pending' : 'synced'; r.lastSync = nowISO(); if (r.status === 'synced') r.error = null
      if (!r.dirty) void this.flushNotices(id) // tutto ciò che è locale è su Drive: ora si può avvisare gli altri
    } catch (e) {
      const st = e instanceof drive.DriveError ? e.status : 0
      if (st === 409) { r.reconciled = false; r.status = 'pending'; this.schedule(id) } // il file è cambiato nel frattempo (scrittura dal ponte): si rilegge, si unisce e si riprova
      else if (st === 401) { this.setAuth('expired'); r.status = 'auth' }
      else if (st === 0) r.status = 'offline'
      else {
        r.status = 'error'
        r.error = st === 404 ? t('Non hai più accesso a questo piano (404).') : st === 403 ? t('Serve il permesso di modifica sul file (403).') : errMsg(e)
      }
    }
    await this.persist(id)
    this.emit()
  }

  /** Il file di un piano è stato creato: lo ricordiamo dove serve. */
  private setFileId(s: Source, fileId: string) {
    if (s.kind === 'personal') { this.personalFileId = fileId; LS.set('personalFileId', fileId) }
    else if (s.kind === 'coach-athlete') {
      const e = this.registry.athletes.find((x) => 'athlete:' + x.athleteId === s.id)
      if (e) { this.registry = upsertEntry(this.registry, { ...e, fileId }); this.touchRegistry(false) }
    }
  }

  async syncRegistry() {
    if (this.role !== 'coach' && !this.registry.athletes.length) return
    if (!navigator.onLine || !(await this.ensureToken())) return
    try {
      if (!this.registryFileId) {
        const found = await drive.findRegistryFile()
        if (found) { this.registryFileId = found.id; LS.set('registryFileId', found.id); this.registryReconciled = false }
        else if (this.registry.athletes.length || this.registry.templates.length) {
          const meta = await drive.createFile('training-plan-registry.json', this.registry, 'registry')
          this.registryFileId = meta.id; LS.set('registryFileId', meta.id); this.registryRev = meta.version; this.registryDirty = false; this.registryReconciled = true
          await this.persistRegistry(); return
        } else return
      }
      const meta = await drive.getMeta(this.registryFileId)
      let push = this.registryDirty
      if (!this.registryReconciled || meta.version !== this.registryRev) {
        const remote = parseRegistry(await drive.download(this.registryFileId))
        const merged = mergeRegistry(this.registry, remote)
        const changed = !sameContent(merged, this.registry)
        this.registry = merged
        push = !sameContent(merged, remote)
        this.registryReconciled = true; this.registryRev = meta.version
        if (changed) await Promise.all(this.athletes().map((a) => this.ensureLoaded(a)))
      }
      if (push) { const m = await drive.updateFile(this.registryFileId, this.registry); this.registryRev = m.version; this.registryDirty = false }
      await this.persistRegistry()
      this.emit()
    } catch (e) {
      if (e instanceof drive.DriveError && e.status === 401) this.setAuth('expired')
    }
  }

  // ---------- coach: atleti e inviti ----------
  async addAthlete(input: {
    name: string
    focus: string
    email: string
    targetKind?: TargetKind
    members?: string[]
    schedule?: string
    color?: string
    icon?: string
    scheduleSlots?: ScheduleSlot[]
    mascot?: AthleteMascotId
  }): Promise<Source> {
    const kind = input.targetKind ?? 'individual'
    const a = newAthlete(
      input.name.trim(),
      input.focus.trim(),
      input.email.trim().toLowerCase() || null,
      this.profileName || null,
      kind,
      input.members ?? [],
      input.schedule?.trim() ?? '',
      input.color,
      input.icon,
      input.scheduleSlots,
      input.mascot
    )
    const entry: RegistryEntry = {
      athleteId: a.id,
      name: a.name,
      focus: a.focus,
      email: a.email,
      fileId: null,
      addedAt: nowISO(),
      invitedAt: null,
      updatedAt: nowISO(),
      targetKind: kind,
      members: a.members,
      schedule: a.schedule,
      color: a.color,
      icon: a.icon,
      mascot: a.mascot,
      scheduleSlots: a.scheduleSlots,
    }
    this.registry = upsertEntry(this.registry, entry)
    const src: Source = { id: 'athlete:' + a.id, kind: 'coach-athlete', fileId: null, name: a.name }
    const r = this.ensureRT(src.id)
    r.db = newDb(a, this.by())
    r.dirty = true
    r.status = 'local'
    await this.persist(src.id)
    this.touchRegistry(false)
    this.setActive(src.id)
    void this.syncSource(src.id)
    return src
  }

  /**
   * Toglie un atleta o un gruppo dalla lista. Prima chiude il codice d'invito sul server e toglie le condivisioni su Drive
   * (annulla la condivisione): altrimenti chi è stato rimosso potrebbe rientrare col vecchio codice. Se il server non risponde
   * si ferma con un errore e non toglie nulla. Il file su Drive non viene cancellato.
   */
  async removeAthlete(id: string) {
    const entry = this.registry.athletes.find((x) => x.athleteId === id)
    if (entry?.fileId) await this.unshare(id)
    this.registry = removeEntry(this.registry, id)
    this.rt.delete('athlete:' + id); void idbDel('db:athlete:' + id)
    if (this.storedActive === 'athlete:' + id) { this.storedActive = null; LS.set('active', null) }
    this.touchRegistry()
  }

  /**
   * Invita con l'email: condivide il file su Drive (ruolo scrittore) con quell'indirizzo Google e lo registra sul ponte, così
   * l'atleta (o il componente del gruppo), accedendo con quell'account, trova da solo il piano. `email`: l'indirizzo appena
   * scritto dal coach; per un atleta individuale si salva anche nel registro (per i gruppi no: ogni componente ha la sua email).
   */
  async inviteAthlete(athleteId: string, email?: string): Promise<{ emailed: boolean; bridge: boolean }> {
    const sid = 'athlete:' + athleteId
    let entry = this.registry.athletes.find((x) => x.athleteId === athleteId)
    if (!entry) throw new Error(t('Atleta non trovato'))
    const to = (email ?? entry.email ?? '').trim().toLowerCase()
    if (!to) throw new Error(t('Scrivi l’email Google della persona da invitare.'))
    const isGroup = entry.targetKind === 'group' || (entry.members?.length ?? 0) > 0
    if (!isGroup && to !== (entry.email ?? '')) { entry = { ...entry, email: to }; this.registry = upsertEntry(this.registry, entry) }
    if (!entry.fileId) {
      if (!(await this.ensureToken())) throw new Error(t('Collega prima Google (Profilo → Sincronizzazione) per generare l’invito.'))
      await this.syncSource(sid)
      entry = this.registry.athletes.find((x) => x.athleteId === athleteId)
    }
    if (!entry?.fileId) throw new Error(t('Non riesco a creare il file su Drive.'))
    const fileId = entry.fileId
    if (entry.shareClosed) { entry = { ...entry, shareClosed: false }; this.registry = upsertEntry(this.registry, entry) } // un nuovo invito riattiva la condivisione
    await drive.shareFile(fileId, to, t('Il tuo coach ti ha condiviso il piano di allenamento. Apri FM Coach ({url}) e accedi con questo account Google: il piano compare da solo.', { url: location.origin + import.meta.env.BASE_URL }))
    // si registra DOPO la condivisione, così l'invitato risulta tra gli inviti del ponte
    await this.registerHouses(true, fileId)
    const bridged = !!getSession() && !!LS.get(`houseReg:${fileId}`)
    this.registry = upsertEntry(this.registry, { ...entry, shareClosed: false, invitedAt: nowISO() })
    this.touchRegistry()
    return { emailed: true, bridge: bridged }
  }
  /** Account con cui il file dell'atleta è condiviso (esclusi il proprietario). */
  async sharedWith(athleteId: string): Promise<{ id: string; email: string; role: string }[]> {
    const entry = this.registry.athletes.find((x) => x.athleteId === athleteId)
    if (!entry?.fileId) return []
    if (!(await this.ensureToken())) throw new Error(t('Collega prima Google.'))
    return (await drive.listPermissions(entry.fileId)).filter((p) => p.role !== 'owner' && !!p.emailAddress).map((p) => ({ id: p.id, email: p.emailAddress as string, role: p.role }))
  }

  /**
   * Annulla la condivisione di un atleta o di un gruppo: PRIMA scollega il file dal ponte (nessuno lo trova più tra gli inviti), POI toglie le condivisioni su Drive (si perde subito l'accesso, anche dal
   * ponte). Se il server non conferma lo scollegamento si ferma con un errore e non dichiara chiusa la condivisione.
   * Un nuovo invito con l'email la riattiva.
   */
  async unshare(athleteId: string): Promise<number> {
    const entry = this.registry.athletes.find((x) => x.athleteId === athleteId)
    if (!entry?.fileId) return 0
    if (!(await this.ensureToken())) throw new Error(t('Collega prima Google.'))
    try { await bridge.unregisterHouse(entry.fileId, drive.getToken() ?? '') }
    catch { throw new Error(t('Il server non ha confermato la chiusura dell’accesso: controlla la connessione e riprova.')) }
    LS.set(`houseReg:${entry.fileId}`, null)
    const list = await this.sharedWith(athleteId)
    for (const p of list) await drive.removePermission(entry.fileId, p.id)
    this.registry = upsertEntry(this.registry, { ...entry, shareClosed: true, invitedAt: null })
    this.touchRegistry()
    return list.length
  }

  // ---------- atleta: collegarsi al piano di un coach ----------
  /**
   * Collegamento al piano di un coach. Ordine: 1) accesso diretto al file; 2) ponte del Worker (nessun Picker, nessuna chiave API:
   * vale per chi il coach ha invitato con l'email); 3) Google Picker (serve una chiave API valida).
   * `picker: false` salta il passo 3 (per i tentativi automatici, che non hanno un tocco dell'utente).
   */
  async linkCoach(input: string, opts: { picker?: boolean } = {}): Promise<void> {
    const fileId = parseFileId(input)
    if (!fileId) throw new Error(t('Piano non valido'))
    const existing = this.linked.find((l) => l.fileId === fileId)
    if (existing) { this.role = 'athlete'; LS.set('role', 'athlete'); this.setActive(existing.id); return }
    if (!(await this.ensureToken())) throw new Error(t('Collega prima Google (Profilo → Sincronizzazione).'))
    const noAccess = (e: unknown) => e instanceof drive.DriveError && (e.status === 404 || e.status === 403)
    let meta: drive.FileMeta | null = null
    let why = ''
    // 1) accesso diretto
    try { meta = await drive.getMeta(fileId) } catch (e) { if (!noAccess(e)) throw e }
    // 2) ponte del Worker
    if (!meta && (await bridge.bridgeAvailable())) {
      let joinedId = fileId
      try {
        const j = await bridge.joinHouse(fileId, drive.getToken()!)
        if (typeof j.fileId === 'string' && j.fileId) joinedId = j.fileId
        drive.setBridged(joinedId, true)
        meta = await drive.getMeta(joinedId)
      } catch (e) {
        drive.setBridged(joinedId, false)
        if (e instanceof WorkerError && e.status === 0) throw new Error(t('Nessuna connessione: riprova.'))
        if (e instanceof WorkerError && e.status === 404) why = t('Il piano non è ancora collegato al server: il coach deve riaprire l’app con l’accesso persistente e riprovare.')
        else if (e instanceof WorkerError && e.status === 403) why = e.message
        else if (e instanceof WorkerError || e instanceof drive.DriveError) why = e.message
        else throw e
      }
    }
    // 3) Google Picker
    if (!meta && opts.picker !== false && drive.pickerAvailable()) {
      const picked = await drive.pickSharedFile(fileId)
      if (!picked) throw new Error(t('Operazione annullata. Se il selettore mostrava «API key invalid», controlla la chiave API (vedi README).'))
      try { meta = await drive.getMeta(picked) } catch { throw new Error(t('Controlla che il coach ti abbia invitato con questo account Google.')) }
    }
    if (!meta) {
      throw new Error(why || (drive.pickerAvailable()
        ? t('Non riesco ad aprire il piano: controlla che il coach ti abbia invitato con questo account Google.')
        : t('Non riesco ad aprire il piano. Il coach deve inserire la tua email Google nell’invito (o servono il server e le chiavi del Picker: vedi README).')))
    }
    const already = this.linked.find((l) => l.fileId === meta!.id) // es. collegato prima con l'ID e ora con il codice
    if (already) { this.role = 'athlete'; LS.set('role', 'athlete'); this.setActive(already.id); return }
    const db = parseDb(await drive.download(meta.id))
    const id = 'linked:' + meta.id
    this.linked = [...this.linked, { id, fileId: meta.id, name: db.athlete.name }]
    LS.set('linked', JSON.stringify(this.linked))
    const r = this.ensureRT(id)
    r.db = db; r.rev = meta.version; r.reconciled = true; r.dirty = false; r.status = 'synced'; r.lastSync = nowISO(); r.canEdit = meta.canEdit
    await this.persist(id)
    this.role = 'athlete'; LS.set('role', 'athlete')
    this.setPlanOrder(withMainFirst(this.sources().map((s) => s.id), id)) // il piano del coach diventa il principale
    this.invites = this.invites.filter((h) => h.id !== meta!.id)
    this.setActive(id)
    void this.syncPush()
  }

  // ---------- delega: il coach affida l'app a un altro account ----------
  /** Coach: email dei delegati (letti dal server). */
  delegates: string[] = []
  /** Delegato: coach che gli hanno affidato l'app («Impersona Coach»). */
  coachesDelegating: string[] = []
  private lastDelegCheck = 0
  /** La delega funziona solo con il server (ponte) e l'accesso persistente. */
  delegationReady = () => !!this.workerHealth?.bridge && !!getSession()
  private async refreshDelegation(force = false) {
    if (!force && Date.now() - this.lastDelegCheck < 5 * 60_000) return
    const tok = drive.getToken()
    if (!tok || !this.delegationReady()) return
    this.lastDelegCheck = Date.now()
    let changed = false
    if (this.impersonating) return
    if (this.role === 'coach' && this.canBeCoach()) {
      const d = await deleg.listDelegates(tok)
      if (JSON.stringify(d) !== JSON.stringify(this.delegates)) { this.delegates = d; changed = true }
    }
    const c = await deleg.myCoaches(tok)
    if (JSON.stringify(c) !== JSON.stringify(this.coachesDelegating)) { this.coachesDelegating = c; changed = true }
    if (changed) this.emit()
  }
  /** Coach: salva l'elenco dei delegati. Lancia un errore leggibile se il server rifiuta. */
  async saveDelegates(emails: string[]) {
    if (!(await this.ensureToken())) throw new Error(t('Collega prima Google.'))
    if (!this.delegationReady()) throw new Error(t('La delega richiede l’accesso persistente e il server (Worker).'))
    try { this.delegates = await deleg.setDelegates(drive.getToken()!, emails) }
    catch (e) { throw new Error(e instanceof WorkerError ? e.message : t('Rete non raggiungibile')) }
    this.emit()
  }
  /** Svuota le copie locali dei piani e del registro (appartengono a un altro account). */
  private async wipeCoachCache() {
    await Promise.all((await idbKeys()).filter((k) => k === 'registry' || k === 'registry-meta' || k === 'pushq' || k.startsWith('db:athlete:')).map((k) => idbDel(k)))
    for (const k of ['registryFileId', 'active', 'planOrder']) LS.set(k, null)
  }
  /** Delegato: da qui in poi l'app agisce come il coach. Ricarica la pagina per ripartire da dati puliti. */
  async impersonate(coach: string) {
    const tok = drive.getToken()
    if (!tok) { this.notify(t('Collega prima Google.'), 'err'); return }
    try { await deleg.coachToken(tok, coach) }
    catch (e) { this.notify(e instanceof WorkerError ? e.message : t('Rete non raggiungibile'), 'err'); return }
    LS.set('role_before_imp', this.role)
    await this.wipeCoachCache()
    deleg.setImpersonatedCoach(coach)
    LS.set('role', 'coach'); LS.set('coach_ok', '1')
    drive.signOutLocal()
    location.reload()
  }
  /** Torna al proprio account. */
  async leaveImpersonation() {
    await this.wipeCoachCache()
    deleg.setImpersonatedCoach(null)
    const before = LS.get('role_before_imp'); LS.set('role_before_imp', null)
    LS.set('role', before === 'coach' ? 'coach' : 'athlete'); LS.set('coach_ok', before === 'coach' ? '1' : '0')
    drive.signOutLocal()
    location.reload()
  }

  // ---------- inviti ricevuti e ponte ----------
  /** Piani a cui questo account è stato invitato dal coach e non ancora collegati (da mostrare in Impostazioni). */
  invites: bridge.BridgeHouse[] = []
  private lastInviteCheck = 0
  inviteName = (h: bridge.BridgeHouse) => bridge.prettyPlanName(h.name)

  /** Atleta: cerca gli inviti sul ponte. Un solo invito e nessun piano collegato → collegamento automatico; altrimenti un avviso. */
  async checkInvites(force = false) {
    if (this.impersonating) return
    if (this.role !== 'athlete' || !workerUrl()) return
    if (!force && Date.now() - this.lastInviteCheck < 10 * 60_000) return
    const tok = drive.getToken()
    if (!tok || !(await bridge.bridgeAvailable())) return
    this.lastInviteCheck = Date.now()
    const houses = (await bridge.myHouses(tok)).filter((h) => !this.linked.some((l) => l.fileId === h.id))
    const changed = JSON.stringify(houses.map((h) => h.id)) !== JSON.stringify(this.invites.map((h) => h.id))
    this.invites = houses
    // gli inviti arrivano solo da chi il coach ha invitato con l'email (e da coach ammessi dal server): si collegano da soli
    for (const h of houses) {
      try { await this.linkCoach(h.id, { picker: false }); this.notify(t('Collegato al piano di {name}', { name: bridge.prettyPlanName(h.name) })) } catch { /* resta tra gli inviti */ }
    }
    const remaining = houses.filter((h) => !this.linked.some((l) => l.fileId === h.id)) // quelli che non si sono collegati da soli
    let seen: string[] = []
    try { seen = JSON.parse(LS.get('seenInvites') || '[]') as string[] } catch { seen = [] }
    const fresh = remaining.filter((h) => !seen.includes(h.id))
    if (fresh.length) {
      LS.set('seenInvites', JSON.stringify([...seen, ...fresh.map((h) => h.id)].slice(-50)))
      for (const h of fresh) addNotification({ title: t('Invito dal tuo coach'), body: t('«{name}» ti ha invitato ma non riesco ad aprirlo: apri Impostazioni → Collegati a un Coach e riprova.', { name: bridge.prettyPlanName(h.name) }), kind: 'info' })
    }
    if (changed) this.emit()
  }

  /** Coach: registra sul ponte i file dei suoi atleti (serve l'accesso persistente), così chi ha invitato con l'email trova il piano. Ripete ogni 3 giorni. */
  async registerHouses(force = false, only?: string) {
    if (this.impersonating) return
    const tok = drive.getToken()
    if (!getSession() || !tok || !workerUrl() || !this.registry.athletes.length || !(await bridge.bridgeAvailable())) return
    for (const e of this.registry.athletes) {
      if (!e.fileId || e.shareClosed || (only && e.fileId !== only)) continue
      const key = `houseReg:${e.fileId}`
      const last = Number(LS.get(key)) || 0
      if (!force && Date.now() - last < 3 * 86_400_000) continue
      if (await bridge.registerHouse(e.fileId, tok)) LS.set(key, String(Date.now()))
    }
  }
  /** Il ponte è utilizzabile da questo coach (server con ponte + accesso persistente)? Serve perché l'atleta trovi da solo il piano. */
  bridgeReady = () => !!this.workerHealth?.bridge && !!getSession()

  unlinkCoach(id: string) {
    this.linked = this.linked.filter((l) => l.id !== id)
    LS.set('linked', JSON.stringify(this.linked))
    this.rt.delete(id); void idbDel('db:' + id)
    this.planOrder = this.planOrder.filter((x) => x !== id); this.persistOrder()
    if (this.storedActive === id) { this.storedActive = null; LS.set('active', null) }
    this.emit()
  }

  // ---------- notifiche push ----------
  pushFileIds = () => this.allSources().filter((s) => (s.kind === 'coach-athlete' || s.kind === 'linked') && s.fileId).map((s) => s.fileId as string)

  /** Mette in coda un avviso per chi condivide il piano; parte dopo l'invio dei dati a Drive (anche se la modifica era offline). */
  announce(sourceId: string, ev: PlanEvent) {
    const s = this.allSources().find((x) => x.id === sourceId)
    const db = this.dbOf(sourceId)
    if (!s || !db || !workerUrl() || (s.kind !== 'coach-athlete' && s.kind !== 'linked')) return
    let n: Omit<Notice, 'at' | 'source'>
    if (ev.type === 'log') {
      if (s.kind !== 'linked') return
      const sess = ev.session
      const label = ev.status === 'done' ? t('Completato: {title}', { title: sess.title }) : ev.status === 'partial' ? t('Parziale: {title}', { title: sess.title }) : t('Saltato: {title}', { title: sess.title })
      const rpe = sess.feedback?.rpe
      n = { tag: `log:${sess.id}`, title: db.athlete.name, body: rpe && ev.status !== 'skipped' ? `${label} · RPE ${rpe}` : label }
    } else if (s.kind === 'coach-athlete') {
      n = { tag: `plan:${s.id}:${ev.title ?? 'bulk'}`, title: t('Piano aggiornato'), body: ev.title ? t('Il coach ha modificato «{title}»', { title: ev.title }) : t('Il coach ha aggiornato il piano di allenamento') }
    } else {
      n = { tag: `plan:${s.id}:${ev.title ?? 'bulk'}`, title: t('Piano modificato'), body: ev.title ? t('{name} ha modificato «{title}»', { name: db.athlete.name, title: ev.title }) : t('{name} ha aggiornato il piano', { name: db.athlete.name }) }
    }
    const now = Date.now()
    this.pushQ = [...this.pushQ.filter((x) => x.tag !== n.tag && now - x.at < 86_400_000), { ...n, source: sourceId, at: now }].slice(-100)
    void idbSet('pushq', this.pushQ)
  }

  private async flushNotices(sourceId: string) {
    const mine = this.pushQ.filter((n) => n.source === sourceId)
    const s = this.allSources().find((x) => x.id === sourceId)
    if (!mine.length || !s?.fileId || !drive.getToken()) return
    const done = new Set<string>()
    for (const n of mine) {
      try { await push.sendNotify(drive.getToken()!, { fileId: s.fileId, title: n.title, body: n.body, tag: n.tag }); done.add(n.tag) }
      catch (e) { if (e instanceof Error && 'status' in e && (e as { status: number }).status >= 400 && (e as { status: number }).status < 500) done.add(n.tag) } // rifiutata: inutile riprovare; errori di rete: si riprova al ciclo dopo
    }
    if (done.size) { this.pushQ = this.pushQ.filter((n) => !(n.source === sourceId && done.has(n.tag))); await idbSet('pushq', this.pushQ) }
  }

  // ---------- Google Calendar (calendario «FM Coach», solo coach) ----------
  calendarOn = () => cal.calendarWanted()
  /** off = disattivato, ok = allineato, auth = serve il consenso di Google, error = ultimo tentativo fallito */
  calendarState: 'off' | 'ok' | 'auth' | 'error' = cal.calendarWanted() ? 'auth' : 'off'
  calendarMsg = ''
  private calRunning = false
  private calLast = ''
  async setCalendar(on: boolean): Promise<string | null> {
    if (!on) { cal.setCalendarWanted(false); cal.forgetCalendarToken(); this.calendarState = 'off'; this.calendarMsg = ''; this.calLast = ''; this.emit(); return null }
    try {
      await cal.calendarSignIn(true)
      cal.setCalendarWanted(true); this.calendarState = 'auth'; this.calLast = ''
      await this.syncCalendarNow(true)
      return (this.calendarState as string) === 'ok' ? null : this.calendarMsg
    } catch (e) { this.emit(); return e instanceof Error ? e.message : String(e) }
  }
  /** Allinea il calendario alle lezioni dei piani del coach. In automatico non apre popup: se serve il consenso lo segnala nelle impostazioni. */
  async syncCalendarNow(interactive = false) {
    if (!cal.calendarWanted() || this.calRunning || !navigator.onLine || !this.ready) return
    const sources = this.allSources().filter((x) => x.kind === 'coach-athlete').flatMap((x) => { const db = this.rt.get(x.id)?.db; return db ? [{ id: x.id, db }] : [] })
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome'
    const today = todayISO()
    const desired = desiredEvents(sources, today, tz)
    const sig = today + '|' + [...desired].map(([k, e]) => k + eventHash(e)).sort().join(',')
    if (sig === this.calLast && this.calendarState === 'ok') return
    this.calRunning = true
    try {
      let token: string
      try { token = await cal.calendarSignIn(interactive) } catch { this.calendarState = 'auth'; this.calendarMsg = t('Serve di nuovo il consenso di Google per il calendario.'); this.emit(); return }
      const id = await cal.ensureCalendar(token, this.registry.calendarId, tz)
      if (id !== this.registry.calendarId) { this.registry = { ...this.registry, calendarId: id, updatedAt: nowISO() }; this.touchRegistry(false) }
      await cal.syncCalendar(token, id, desired, addDays(today, -PAST_DAYS))
      this.calLast = sig; this.calendarState = 'ok'; this.calendarMsg = ''
    } catch (e) {
      this.calendarState = 'error'; this.calendarMsg = e instanceof Error ? e.message : String(e)
      if (e instanceof cal.CalendarError && e.status === 401) cal.forgetCalendarToken()
    } finally { this.calRunning = false; this.emit() }
  }

  pushOn = () => push.pushWanted() && push.permission() === 'granted'
  async setPush(on: boolean): Promise<string | null> {
    try {
      if (!(await this.ensureToken())) return t('Collega prima Google.')
      const tok = drive.getToken()!
      if (on) await push.enablePush(tok, this.pushFileIds())
      else await push.disablePush(tok)
      this.emit()
      return null
    } catch (e) { this.emit(); return e instanceof Error ? e.message : String(e) }
  }
  /** Chat IA: solo coach, con il Worker che la offre e l'accesso Google attivo. */
  aiAvailable = () => !!this.workerHealth?.ai && this.role === 'coach' && this.canBeCoach() && this.authState === 'in'
  /** Modifica delle schede e voce: un Worker non ancora aggiornato ha solo la chat. */
  aiEditAvailable = () => this.aiAvailable() && !!this.workerHealth?.aiEdit
  async aiToken(): Promise<string | null> { return (await this.ensureToken()) ? drive.getToken() : null }
  async testPush(): Promise<string> {
    if (!(await this.ensureToken())) return t('Collega prima Google.')
    return push.testPush(drive.getToken()!)
  }
  private async syncPush() {
    if (this.impersonating) return
    const tok = drive.getToken()
    if (tok && workerUrl()) await push.syncPushFiles(tok, this.pushFileIds()).catch(() => undefined)
  }

  // ---------- backup ----------
  /** Sostituisce/unisce il contenuto del piano con un db letto da un backup. */
  async importDb(id: string, raw: unknown, mode: 'merge' | 'replace') {
    const incoming = parseDb(raw)
    const r = this.rt.get(id)
    if (!r?.db) return
    const cur = r.db
    const next = mode === 'merge' ? mergeDb(cur, incoming) : { ...incoming, athlete: cur.athlete, meta: { ...cur.meta, updatedAt: nowISO(), revision: cur.meta.revision + 1 }, deleted: { ...cur.deleted, ...incoming.deleted } }
    this.mutate(id, () => next)
  }
  async resetDemo() {
    await idbDel('db:demo:1'); await idbDel('db:demo:2')
    this.rt.delete('demo:1'); this.rt.delete('demo:2')
    await Promise.all(this.demos().map((s) => this.ensureLoaded(s)))
    this.emit()
  }

  newId = uid
}

export const engine = new Engine()
