import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpDown,
  CalendarClock,
  ChartLine,
  Check,
  Mail,
  Palette,
  Plus,
  Share2,
  Smile,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react'
import { t } from '../i18n'
import { uid } from '../lib/ids'
import { newMeasurement, removeMeasurement, updateAthlete, upsertMeasurement } from '../lib/db'
import { focusText } from '../lib/labels'
import { athleteMascotOf, groupMascotOf, ATHLETE_MASCOTS, GROUP_MASCOTS } from '../lib/mascots'
import { useEngine } from '../state/store'
import type { AthleteMascotId, ScheduleSlot, TargetKind } from '../types'
import { MeasurementsPanel } from './MeasurementsPanel'
import { Badge, Confirm, Field, Fold, Notice, Segmented, Sheet, Toggle } from './ui'
import {
  GROUP_COLORS,
  GROUP_ICONS,
  WEEK_DAYS,
  WEEK_DAYS_SHORT,
  findScheduleConflicts,
  formatSchedule,
  getGroupColor,
  getGroupIcon,
  parseScheduleToSlots,
  sortScheduleSlots,
} from '../lib/branding'

const DEFAULT_POOL = [
  'Matteo B.',
  'Sofia V.',
  'Leonardo T.',
  'Edoardo F.',
  'Giulia R.',
  'Federico M.',
  'Alice B.',
  'Marco P.',
]

// ---------- Selettore mascotte ----------
const mascotLabel = (id: AthleteMascotId) =>
  id === 'gruppo-m' ? t('Maschi') : id === 'gruppo-f' ? t('Femmine') : id === 'gruppo-misto' ? t('Misto') : id === 'atleta-f' ? t('Ragazza') : t('Ragazzo')

/** Il coach sceglie la mascotte che l'atleta (o il gruppo) vede nell'app. */
export function MascotPicker({ value, onChange, group = false }: { value: AthleteMascotId; onChange: (m: AthleteMascotId) => void; group?: boolean }) {
  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted">{group ? t('La mascotte del gruppo: compare nell’icona della scheda del gruppo.') : t('La mascotte che l’atleta vede nell’app: accanto al piano, nel timer e nel suo profilo.')}</p>
      <div role="radiogroup" aria-label={t('Mascotte')} className={`grid gap-2.5 ${group ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {(group ? GROUP_MASCOTS : ATHLETE_MASCOTS).map((id) => {
          const active = value === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={mascotLabel(id)}
              onClick={() => onChange(id)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl border p-2 transition-all active:scale-95 ${active ? 'border-brand bg-brand/10 shadow-sm' : 'border-line bg-bg hover:border-brand/40'}`}
            >
              <img src={`${import.meta.env.BASE_URL}brand/mascot-${id}-bust.webp`} alt="" draggable={false} className="h-24 w-full select-none object-contain object-top" />
              <span className={`text-xs font-bold ${active ? 'text-brand' : 'text-muted'}`}>{mascotLabel(id)}</span>
              {active && <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-onbrand"><Check size={12} strokeWidth={3} /></span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Selettore colore e icona ----------
export function ColorIconPicker({
  color,
  icon,
  onColorChange,
  onIconChange,
  isGroup = true,
  bare = false,
}: {
  color: string
  icon: string
  onColorChange: (c: string) => void
  onIconChange: (i: string) => void
  isGroup?: boolean
  /** dentro una sezione collassabile: niente riquadro né titolo propri */
  bare?: boolean
}) {
  const currentColor = getGroupColor(color, isGroup)
  const CurrentIcon = getGroupIcon(icon, isGroup)

  return (
    <div className={bare ? 'space-y-2.5' : 'space-y-2.5 rounded-inset glass-inset p-3'}>
      <div className={`items-center justify-between ${bare ? 'hidden' : 'flex'}`}>
        <span className="text-xs font-bold uppercase tracking-wide text-muted">
          {isGroup ? t('Icona e Colore del gruppo') : t('Icona e Colore dell’atleta')}
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`flex h-7 w-7 items-center justify-center rounded-xl border ${currentColor.bg} ${currentColor.border}`}>
            <CurrentIcon size={16} className={currentColor.text} />
          </span>
          <span className="text-xs font-semibold text-ink">{currentColor.name}</span>
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-[11px] font-semibold text-muted">{t('Colore tema:')}</span>
        <div className="flex flex-wrap items-center gap-2.5 py-1">
          {GROUP_COLORS.map((c) => {
            const active = color === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onColorChange(c.id)}
                title={c.name}
                className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${
                  active
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-surface shadow-sm scale-105'
                    : 'opacity-85 hover:opacity-100 hover:scale-105'
                }`}
                style={{ backgroundColor: c.hex }}
              >
                {active && <Check size={13} className="text-white drop-shadow-sm" strokeWidth={3} />}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-[11px] font-semibold text-muted">{t('Icona:')}</span>
        <div className="flex flex-wrap items-center gap-2 py-1">
          {GROUP_ICONS.map((i) => {
            const IconComp = i.icon
            const active = icon === i.id
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => onIconChange(i.id)}
                title={i.label}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-all active:scale-90 ${
                  active
                    ? 'border-brand bg-brand text-onbrand shadow-sm scale-105'
                    : 'border-line bg-bg text-muted hover:border-brand/40 hover:text-ink hover:scale-105'
                }`}
              >
                <IconComp size={16} />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ---------- Selettore giorni e orari con alert conflitti ----------
export function ScheduleSlotEditor({
  slots,
  onChange,
  otherGroups,
  currentId,
}: {
  slots: ScheduleSlot[]
  onChange: (slots: ScheduleSlot[]) => void
  otherGroups: Array<{ id: string; name: string; scheduleSlots?: ScheduleSlot[]; schedule?: string }>
  currentId?: string
}) {
  const conflicts = useMemo(
    () => findScheduleConflicts(slots, otherGroups, currentId),
    [slots, otherGroups, currentId]
  )

  const toggleDay = (day: string) => {
    const exists = slots.some((s) => s.day === day)
    if (exists) {
      onChange(slots.filter((s) => s.day !== day))
    } else {
      onChange(sortScheduleSlots([...slots, { id: uid('slot-'), day, startTime: '15:30', endTime: '17:00' }]))
    }
  }

  const updateSlot = (id: string, patch: Partial<ScheduleSlot>) => {
    onChange(slots.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  const removeSlot = (id: string) => {
    onChange(slots.filter((s) => s.id !== id))
  }

  // un altro orario nello stesso giorno: parte da dove finisce l'ultimo e dura un'ora e mezza
  const addTime = (day: string) => {
    const last = sortScheduleSlots(slots.filter((s) => s.day === day)).pop()
    const startTime = last?.endTime || '15:30'
    const [h, m] = startTime.split(':').map(Number)
    const end = Math.min((h || 0) * 60 + (m || 0) + 90, 23 * 60 + 59)
    const endTime = `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`
    onChange(sortScheduleSlots([...slots, { id: uid('slot-'), day, startTime, endTime }]))
  }

  const sortedSlots = useMemo(() => sortScheduleSlots(slots), [slots])
  // fasce raggruppate per giorno (ogni giorno può avere più orari)
  const byDay = useMemo(() => {
    const out: { day: string; items: ScheduleSlot[] }[] = []
    for (const s of sortedSlots) {
      const g = out.find((x) => x.day === s.day)
      if (g) g.items.push(s)
      else out.push({ day: s.day, items: [s] })
    }
    return out
  }, [sortedSlots])
  // pillole dell'orario strette, come quelle dei giorni (battono la regola globale dei campi ora)
  const timeCls = '!w-[6.5rem] !min-h-0 !rounded-full !px-2 !py-1.5 text-center !text-[15px] font-semibold tabular-nums [&::-webkit-calendar-picker-indicator]:hidden'

  return (
    <div className="space-y-3 rounded-inset glass-inset p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-muted">
          {t('Giorni e orari in palestra')}
        </span>
      </div>

      {/* Selezione rapida giorni della settimana */}
      <div className="flex flex-wrap gap-1.5">
        {WEEK_DAYS.map((day) => {
          const active = slots.some((s) => s.day === day)
          const short = WEEK_DAYS_SHORT[day] || day
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggleDay(day)}
              className={`chip whitespace-nowrap !py-1.5 !px-3 !text-xs ${
                active ? 'chip-on' : ''
              }`}
            >
              {short}
            </button>
          )
        })}
      </div>

      {/* Un riquadro per giorno, con uno o più orari */}
      {byDay.length > 0 ? (
        <div className="space-y-2 pt-1">
          {byDay.map(({ day, items }) => (
            <div key={day} className="space-y-2 rounded-2xl border border-line bg-bg p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
                  <CalendarClock size={13} />
                  {day}
                </span>
                <button type="button" className="chip whitespace-nowrap !gap-1 !px-3 !py-1.5 !text-xs !text-brand" onClick={() => addTime(day)}>
                  <Plus size={13} />{t('Aggiungi orario')}
                </button>
              </div>
              {items.map((slot) => (
                <div key={slot.id} className="flex items-center gap-1.5">
                  <input
                    type="time"
                    className={`input ${timeCls}`}
                    value={slot.startTime}
                    onChange={(e) => updateSlot(slot.id, { startTime: e.target.value })}
                    aria-label={`${day}: ${t('Ora inizio')}`}
                  />
                  <span className="font-bold text-muted" aria-hidden>→</span>
                  <input
                    type="time"
                    className={`input ${timeCls}`}
                    value={slot.endTime}
                    onChange={(e) => updateSlot(slot.id, { endTime: e.target.value })}
                    aria-label={`${day}: ${t('Ora fine')}`}
                  />
                  <button
                    type="button"
                    className="icon-btn !text-exp ml-auto shrink-0 !min-h-8 !min-w-8 !p-1"
                    onClick={() => removeSlot(slot.id)}
                    aria-label={`${day}: ${t('Rimuovi fascia oraria')}`}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted">
          {t('Seleziona uno o più giorni per definire gli orari della sessione in palestra.')}
        </p>
      )}

      {/* Banner giallo di allerta conflitti se il giorno/orario è già occupato per un'altra sezione */}
      {conflicts.length > 0 && (
        <div className="space-y-1.5 pt-1">
          {conflicts.map((c, i) => (
            <div
              key={i}
              className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 p-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300"
            >
              <AlertTriangle size={16} className="shrink-0 text-amber-500" />
              <span>
                {t('Attenzione: {day} ({time}) è già occupato per il gruppo "{group}"', {
                  day: c.slot.day,
                  time: `${c.slot.startTime} - ${c.slot.endTime}`,
                  group: c.conflictingGroupName,
                })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- Gestore componenti del gruppo con filtro e aggiunta in alto ----------
export function GroupMembersSelector({
  selectedMembers,
  onChange,
  allAthletesPool,
  bare = false,
}: {
  selectedMembers: string[]
  onChange: (members: string[]) => void
  allAthletesPool: string[]
  /** dentro una sezione collassabile: niente riquadro né titolo propri */
  bare?: boolean
}) {
  const [filter, setFilter] = useState('')
  const [customAthletes, setCustomAthletes] = useState<string[]>([])

  const fullPool = useMemo(() => {
    return Array.from(
      new Set([...allAthletesPool, ...customAthletes, ...selectedMembers])
    ).filter(Boolean)
  }, [allAthletesPool, customAthletes, selectedMembers])

  const q = filter.trim().toLowerCase()
  const filtered = fullPool.filter((name) => !q || name.toLowerCase().includes(q))

  const toggle = (name: string) => {
    onChange(
      selectedMembers.includes(name)
        ? selectedMembers.filter((x) => x !== name)
        : [...selectedMembers, name]
    )
  }

  const handleAdd = () => {
    const v = filter.trim()
    if (!v) return
    if (!customAthletes.includes(v)) {
      setCustomAthletes((prev) => [...prev, v])
    }
    if (!selectedMembers.includes(v)) {
      onChange([...selectedMembers, v])
    }
    setFilter('')
  }

  return (
    <div className={bare ? 'space-y-2.5' : 'space-y-2.5 rounded-inset glass-inset p-3'}>
      <div className={`items-center justify-between ${bare ? 'hidden' : 'flex'}`}>
        <span className="text-sm font-semibold">
          {t('Componenti del gruppo ({n} selezionati)', { n: selectedMembers.length })}
        </span>
      </div>

      {/* Box di ricerca / aggiunta atleta posizionato in alto sopra alla lista */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            className="input !py-2 !pr-8 text-xs"
            placeholder={t('Cerca allievo o scrivi un nuovo nome...')}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAdd()
              }
            }}
          />
          {filter && (
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
              onClick={() => setFilter('')}
              aria-label={t('Cancella')}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <button
          type="button"
          className="btn btn-primary !px-3.5 !py-2 !text-xs shrink-0"
          disabled={!filter.trim()}
          onClick={handleAdd}
        >
          <Plus size={14} />
          {t('Aggiungi')}
        </button>
      </div>

      {/* Elenco atleti con spunta/selezione rapida */}
      <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pt-1">
        {filtered.map((athleteName) => {
          const active = selectedMembers.includes(athleteName)
          return (
            <button
              key={athleteName}
              type="button"
              onClick={() => toggle(athleteName)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                active
                  ? 'bg-brand text-onbrand shadow-sm'
                  : 'border border-line bg-bg text-ink hover:border-brand/40'
              }`}
            >
              {active ? <Check size={13} strokeWidth={2.4} /> : <Plus size={13} />}
              {athleteName}
            </button>
          )
        })}
        {!filtered.length && (
          <div className="w-full py-2 text-center text-xs text-muted">
            {t('Nessun allievo trovato.')}{' '}
            <span
              className="font-semibold text-brand cursor-pointer underline"
              onClick={handleAdd}
            >
              {t('Aggiungi "{name}" alla lista', { name: filter.trim() })}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------- Creazione nuovo atleta / gruppo ----------
export function NewAthleteSheet({
  open,
  onClose,
  onCreated,
  defaultKind = 'group',
}: {
  open: boolean
  onClose: () => void
  onCreated: (sourceId: string) => void
  /** gruppo o atleta singolo, secondo la scheda (Gruppi / Atleti) da cui si aggiunge */
  defaultKind?: TargetKind
}) {
  const e = useEngine()
  const [kind, setKind] = useState<TargetKind>(defaultKind)
  useEffect(() => { if (open) setKind(defaultKind) }, [open, defaultKind])
  const [name, setName] = useState('')
  const [focus, setFocus] = useState('')
  const [slots, setSlots] = useState<ScheduleSlot[]>([])
  const [color, setColor] = useState('blue')
  const [icon, setIcon] = useState('users')
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])
  const [email, setEmail] = useState('')
  const [mascot, setMascot] = useState<AthleteMascotId>('atleta')
  const [groupMascot, setGroupMascot] = useState<AthleteMascotId>('gruppo-misto')
  const [busy, setBusy] = useState(false)

  const isGroup = kind === 'group'
  const valid =
    name.trim().length > 0 &&
    (isGroup || !email.trim() || /^\S+@\S+\.\S+$/.test(email.trim()))

  // Pool di atleti conosciuti dalla scuola tennis
  const allAthletesPool = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_POOL,
          ...e.registry.athletes.map((a) => a.name),
          ...e.sources().flatMap((s) => e.dbOf(s.id)?.athlete.members ?? []),
        ])
      ).filter(Boolean),
    [e]
  )

  // Altri gruppi per il rilevamento conflitti orari
  const otherGroups = useMemo(() => {
    return e
      .sources()
      .map((s) => {
        const d = e.dbOf(s.id)
        if (!d) return null
        return {
          id: s.id,
          name: d.athlete.name,
          scheduleSlots: d.athlete.scheduleSlots,
          schedule: d.athlete.schedule,
          targetKind: d.athlete.targetKind,
        }
      })
      .filter((g): g is NonNullable<typeof g> => !!g && g.targetKind === 'group')
  }, [e])

  const handleKindChange = (k: TargetKind) => {
    setKind(k)
    if (k === 'group') {
      setColor('blue')
      setIcon('users')
    } else {
      setColor('yellow')
      setIcon('trophy')
    }
  }

  const go = async () => {
    setBusy(true)
    const members = isGroup ? selectedMembers : []
    const scheduleStr = formatSchedule(slots)

    const s = await e.addAthlete({
      name,
      focus: focus.trim() || (isGroup ? t('Scuola Tennis') : t('Atleta individuale')),
      email: isGroup ? '' : email,
      targetKind: kind,
      members,
      schedule: scheduleStr,
      color,
      icon,
      scheduleSlots: slots,
      mascot: isGroup ? groupMascot : mascot,
    })
    setBusy(false)
    setName('')
    setFocus('')
    setSlots([])
    setColor('blue')
    setIcon('users')
    setSelectedMembers([])
    setEmail('')
    setMascot('atleta')
    setGroupMascot('gruppo-misto')
    onClose()
    onCreated(s.id)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isGroup ? t('Nuovo gruppo scuola tennis') : t('Nuovo atleta individuale')}
      onSave={go}
      saveDisabled={!valid || busy}
      saveLabel={isGroup ? t('Crea gruppo') : t('Crea atleta')}
    >
      <div className="space-y-3 pb-2">
        <Segmented
          id="target-kind"
          value={kind}
          onChange={handleKindChange}
          options={[
            { value: 'group', label: t('Gruppo Scuola Tennis') },
            { value: 'individual', label: t('Atleta individuale') },
          ]}
        />

        {isGroup ? (
          <>
            <Field label={t('Nome del gruppo')}>
              <input
                className="input"
                placeholder={t('es. Agonistica U16 - Gruppo A')}
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                autoFocus
              />
            </Field>

            {/* Goal spostato direttamente sotto al Nome del gruppo */}
            <Field label={t('Obiettivo / Programma atletico')}>
              <input
                className="input"
                placeholder={t('es. Forza funzionale, footwork e prevenzione')}
                value={focus}
                onChange={(ev) => setFocus(ev.target.value)}
              />
            </Field>

            {/* Selezione giorni e orari con time picker e alert conflitti */}
            <ScheduleSlotEditor
              slots={slots}
              onChange={setSlots}
              otherGroups={otherGroups}
            />

            {/* Icona e colore del gruppo */}
            <ColorIconPicker
              color={color}
              icon={icon}
              onColorChange={setColor}
              onIconChange={setIcon}
              isGroup={true}
            />

            <div>
              <span className="label">{t('Mascotte')}</span>
              <MascotPicker group value={groupMascot} onChange={setGroupMascot} />
            </div>

            {/* Componenti del gruppo con filtro e inserimento in alto */}
            <GroupMembersSelector
              selectedMembers={selectedMembers}
              onChange={setSelectedMembers}
              allAthletesPool={allAthletesPool}
            />

            <p className="text-xs text-muted">
              {t(
                'Per questo gruppo potrai registrare le presenze sessione per sessione direttamente sul campo o in palestra.'
              )}
            </p>
          </>
        ) : (
          <>
            <Field label={t('Nome atleta')}>
              <input
                className="input"
                placeholder={t('es. Lorenzo Sarti (ATP)')}
                value={name}
                onChange={(ev) => setName(ev.target.value)}
                autoFocus
              />
            </Field>

            <Field label={t('Categoria / Obiettivo')}>
              <input
                className="input"
                placeholder={t('es. Atleta ATP · Potenza & Prevenzione')}
                value={focus}
                onChange={(ev) => setFocus(ev.target.value)}
              />
            </Field>

            <ColorIconPicker
              color={color}
              icon={icon}
              onColorChange={setColor}
              onIconChange={setIcon}
              isGroup={false}
            />

            <div>
              <span className="label">{t('Mascotte')}</span>
              <MascotPicker value={mascot} onChange={setMascot} />
            </div>

            <Field label={t('Email Google dell’atleta (facoltativa per invito)')}>
              <input
                className="input"
                type="email"
                placeholder="atleta@gmail.com"
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                autoCapitalize="none"
              />
            </Field>
            <p className="text-xs text-muted">
              {t(
                'L’atleta potrà collegarsi con il proprio account Google, consultare gli esercizi e i carichi assegnati (es. manubri 12kg) e registrare i feedback.'
              )}
            </p>
          </>
        )}
      </div>
    </Sheet>
  )
}

// ---------- Gestione / Modifica atleta o gruppo esistente ----------
export function ManageAthleteSheet({
  sourceId,
  onClose,
  onOpenImportExport,
}: {
  sourceId: string | null
  onClose: () => void
  onOpenImportExport?: (sourceId: string) => void
}) {
  const e = useEngine()
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [emailInput, setEmailInput] = useState('')
  const [inviteKey, setInviteKey] = useState(0)

  const src = sourceId ? e.sources().find((s) => s.id === sourceId) : null
  const db = sourceId ? e.dbOf(sourceId) : null
  const real = src?.kind === 'coach-athlete'
  const athleteId = src?.id.replace('athlete:', '') ?? ''
  const entry = real ? e.registry.athletes.find((x) => x.athleteId === athleteId) : null
  useEffect(() => { if (entry?.fileId) void e.registerHouses(false, entry.fileId) }, [entry?.fileId]) // eslint-disable-line react-hooks/exhaustive-deps

  const isGroup =
    db?.athlete.targetKind === 'group' || (db?.athlete.members && db.athlete.members.length > 0)
  const members = db?.athlete.members ?? []

  // Piano già condiviso: si offre «Annulla condivisione» (gruppo: resta anche l'invito, per i nuovi componenti)
  const [shares, setShares] = useState<{ id: string; email: string; role: string }[] | null>(null)
  const [askUnshare, setAskUnshare] = useState(false)
  const checkShares = !!real && !!entry?.fileId && e.isAuthed()
  const loadShares = () => { if (!checkShares) { setShares(null); return } e.sharedWith(athleteId).then(setShares).catch(() => setShares([])) }
  useEffect(() => { setShares(null); loadShares() }, [sourceId, entry?.fileId, checkShares]) // eslint-disable-line react-hooks/exhaustive-deps
  const sharedNow = checkShares && (shares?.length ?? 0) > 0
  const checking = checkShares && shares === null

  const currentSlots: ScheduleSlot[] = useMemo(() => {
    if (!db) return []
    if (db.athlete.scheduleSlots && db.athlete.scheduleSlots.length > 0) {
      return db.athlete.scheduleSlots
    }
    return parseScheduleToSlots(db.athlete.schedule)
  }, [db])

  // Pool di atleti della scuola tennis
  const allAthletesPool = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_POOL,
          ...e.registry.athletes.map((a) => a.name),
          ...e.sources().flatMap((s) => e.dbOf(s.id)?.athlete.members ?? []),
        ])
      ).filter(Boolean),
    [e]
  )

  // Altri gruppi per rilevare conflitti orari
  const otherGroups = useMemo(() => {
    return e
      .sources()
      .map((s) => {
        const d = e.dbOf(s.id)
        if (!d) return null
        return {
          id: s.id,
          name: d.athlete.name,
          scheduleSlots: d.athlete.scheduleSlots,
          schedule: d.athlete.schedule,
          targetKind: d.athlete.targetKind,
        }
      })
      .filter((g): g is NonNullable<typeof g> => !!g && g.targetKind === 'group')
  }, [e])

  const patch = (p: Parameters<typeof updateAthlete>[1]) =>
    src && e.mutate(src.id, (d) => updateAthlete(d, p, e.by()))

  const handleSlotsChange = (nextSlots: ScheduleSlot[]) => {
    patch({
      scheduleSlots: nextSlots,
      schedule: formatSchedule(nextSlots),
    })
  }

  const inviteByEmail = async () => {
    const targetEmail = (emailInput || (isGroup ? '' : db?.athlete.email) || '').trim().toLowerCase()
    if (!targetEmail) return
    setBusy(true)
    setErr('')
    try {
      if (!isGroup && targetEmail !== db?.athlete.email) patch({ email: targetEmail })
      await e.inviteAthlete(athleteId, targetEmail)
      e.notify(isGroup ? t('Invito inviato a {email}', { email: targetEmail }) : t('Invito inviato: il file è stato condiviso con l’atleta'))
      loadShares() // la scheda mostra subito con chi è condiviso il piano
      if (isGroup) { setEmailInput(''); setInviteKey((k) => k + 1) } // si può invitare il componente successivo
    } catch (x) {
      setErr(x instanceof Error ? x.message : String(x))
    }
    setBusy(false)
  }

  return (
    <>
      <Sheet open={!!src && !!db} onClose={onClose} title={db?.athlete.name ?? ''}>
        {src && db && (
          <div className="space-y-4 pb-2">
            <div className="flex items-center gap-2">
              <Badge className={isGroup ? 'shrink-0 whitespace-nowrap bg-brand/10 text-brand font-bold' : 'shrink-0 whitespace-nowrap bg-warn/15 text-warn font-bold'}>
                {isGroup ? <Users size={12} /> : <User size={12} />}
                {isGroup ? t('Gruppo Scuola Tennis') : t('Atleta individuale')}
              </Badge>
              {db.athlete.schedule && <span className="text-xs text-muted">{db.athlete.schedule}</span>}
            </div>

            <Field label={isGroup ? t('Nome gruppo') : t('Nome atleta')}>
              <input
                className="input"
                value={db.athlete.name}
                onChange={(ev) => patch({ name: ev.target.value })}
              />
            </Field>

            {/* Goal spostato subito sotto il nome */}
            <Field label={t('Obiettivo / Programma atletico')}>
              <input
                className="input"
                value={focusText(db.athlete.focus)}
                onChange={(ev) => patch({ focus: ev.target.value })}
              />
            </Field>

            {/* Giorni e orari in palestra per i gruppi con datepicker e time picker */}
            {isGroup && (
              <ScheduleSlotEditor
                slots={currentSlots}
                onChange={handleSlotsChange}
                otherGroups={otherGroups}
                currentId={src.id}
              />
            )}

            {/* Icona e colore personalizzato (sezione collassabile) */}
            <Fold id="ath-style" icon={<Palette size={18} />} title={isGroup ? t('Icona e Colore del gruppo') : t('Icona e Colore dell’atleta')}
              summary={(() => {
                const c = getGroupColor(db.athlete.color ?? (isGroup ? 'blue' : 'yellow'), isGroup)
                const I = getGroupIcon(db.athlete.icon ?? (isGroup ? 'users' : 'trophy'), isGroup)
                return <><span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-lg border ${c.bg} ${c.border}`}><I size={12} className={c.text} /></span><span className="truncate">{c.name}</span></>
              })()}>
              <ColorIconPicker
                bare
                color={db.athlete.color ?? (isGroup ? 'blue' : 'yellow')}
                icon={db.athlete.icon ?? (isGroup ? 'users' : 'trophy')}
                onColorChange={(c) => patch({ color: c })}
                onIconChange={(i) => patch({ icon: i })}
                isGroup={isGroup}
              />
            </Fold>

            {/* Mascotte che vedrà l'atleta (o il gruppo) */}
            <Fold id="ath-mascot" icon={<Smile size={18} />} title={t('Mascotte')} summary={<span className="truncate">{mascotLabel(isGroup ? groupMascotOf(db.athlete.mascot) : athleteMascotOf(db.athlete.mascot))}</span>}>
              <MascotPicker group={isGroup} value={isGroup ? groupMascotOf(db.athlete.mascot) : athleteMascotOf(db.athlete.mascot)} onChange={(m) => patch({ mascot: m })} />
            </Fold>

            {/* Test fisici e misurazioni (atleti individuali) con grafico dell'andamento */}
            {!isGroup && (
              <Fold id="ath-tests" icon={<ChartLine size={18} />} title={t('Test e misurazioni')}
                summary={<span className="truncate">{(db.measurements?.length ?? 0) ? t('{n} misurazioni', { n: db.measurements!.length }) : t('Nessuna misurazione')}</span>}>
                <MeasurementsPanel
                  measurements={db.measurements ?? []}
                  editable
                  onAdd={(m) => src && e.mutate(src.id, (d) => upsertMeasurement(d, newMeasurement(m), e.by()))}
                  onRemove={(id) => src && e.mutate(src.id, (d) => removeMeasurement(d, id, e.by()))}
                />
              </Fold>
            )}

            {/* Componenti del gruppo con filtro e aggiunta in alto (sezione collassabile) */}
            {isGroup && (
              <Fold id="ath-members" icon={<Users size={18} />} title={t('Componenti del gruppo')} summary={t('{n} selezionati', { n: members.length })}>
                <GroupMembersSelector
                  bare
                  selectedMembers={members}
                  onChange={(m) => patch({ members: m })}
                  allAthletesPool={allAthletesPool}
                />
              </Fold>
            )}

            {/* Piano già condiviso: «Annulla condivisione» (per i gruppi si possono invitare altri componenti) */}
            {checking && <p className="px-1 text-xs text-muted">{t('Controllo della condivisione…')}</p>}
            {sharedNow && (
              <section className="space-y-3 rounded-inset glass-inset p-3.5">
                <div className="flex items-center gap-2">
                  <Share2 size={18} className="text-brand" />
                  <span className="text-sm font-bold">{t('Piano condiviso')}</span>
                  <Badge className="bg-inc/15 text-[11px] font-bold text-inc"><Check size={10} />{t('Condiviso')}</Badge>
                </div>
                <p className="break-all text-xs text-muted">{t('Condiviso con {list}', { list: (shares ?? []).map((x) => x.email).join(', ') })}</p>
                <p className="text-xs text-muted">{isGroup
                  ? t('Se annulli la condivisione tutti i componenti perdono subito l’accesso al piano. Per togliere una sola persona, toglila da Google Drive.')
                  : t('Se annulli la condivisione l’atleta perde subito l’accesso al piano; potrai invitarlo di nuovo.')}</p>
                <button type="button" className="btn btn-danger w-full" disabled={busy} onClick={() => setAskUnshare(true)}>{t('Annulla condivisione')}</button>
              </section>
            )}
            {/* Invito con l'email: niente codici, il piano compare da solo quando l'invitato accede con quell'account */}
            {(!sharedNow || isGroup) && !checking && (
            <Fold id="ath-invite" defaultOpen icon={<Mail size={18} />} title={isGroup ? t('Invita i componenti del gruppo') : t('Invita l’atleta')}
              summary={entry?.invitedAt ? <span className="inline-flex items-center gap-1 font-semibold text-inc"><Check size={12} />{t('Invitato')}</span> : t('Con la sua email Google')}>
              {entry?.invitedAt && (
                <Badge className="bg-inc/15 text-[11px] font-bold text-inc">
                  <Check size={10} />
                  {t('Invitato')}
                </Badge>
              )}
              {real && entry?.shareClosed && <Notice kind="warn">{t('La condivisione è stata annullata: invita di nuovo con l’email qui sotto.')}</Notice>}
              <p className="text-xs text-muted">
                {isGroup
                  ? t('Scrivi l’email Google di ogni componente e tocca «Invia»: quando accede all’app con quell’account trova da solo il piano del gruppo.')
                  : t('Scrivi l’email Google dell’atleta e tocca «Invia»: quando accede all’app con quell’account trova da solo il suo piano.')}
              </p>
              <div className="space-y-2">
                <label className="label !mt-0 !text-[11px]">{t('Email Google')}</label>
                <div className="flex gap-2">
                  <input
                    key={inviteKey}
                    className="input flex-1 !py-1.5 !text-xs"
                    type="email"
                    placeholder={t('Email Google dell’atleta')}
                    defaultValue={isGroup ? '' : db.athlete.email ?? ''}
                    onChange={(ev) => setEmailInput(ev.target.value.trim().toLowerCase())}
                  />
                  <button
                    type="button"
                    className="btn btn-soft whitespace-nowrap !px-3 !py-1.5 !text-xs"
                    disabled={busy || !real || !e.isAuthed()}
                    onClick={inviteByEmail}
                  >
                    <Mail size={14} />
                    {t('Invia')}
                  </button>
                </div>
                {!e.isAuthed() ? (
                  <p className="text-xs text-warn">
                    {t('Collega prima Google nelle Impostazioni per inviare inviti automatici via Drive.')}
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    {t('L’invito condivide il file su Google Drive con quell’indirizzo.')}
                  </p>
                )}
                {real && !e.bridgeReady() && <Notice kind="warn">{t('Senza il server (Worker) e il tuo accesso persistente l’invitato riceve il file su Drive ma non lo trova da solo nell’app. Controlla il server nelle Impostazioni.')}</Notice>}
              </div>
            </Fold>
            )}

            {!isGroup && (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-bg p-3">
                <div>
                  <p className="font-semibold">{t('L’atleta può modificare gli allenamenti')}</p>
                  <p className="text-xs text-muted">
                    {t('Se spento, l’atleta vede il piano e registra i completamenti e i feedback.')}
                  </p>
                </div>
                <Toggle
                  checked={db.athlete.athleteCanEdit}
                  onChange={(v) => patch({ athleteCanEdit: v })}
                  label={t('L’atleta può modificare gli allenamenti')}
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="label">{t('Piano di allenamento (JSON)')}</p>
              <button
                className="btn btn-soft w-full"
                onClick={() => {
                  onOpenImportExport?.(src.id)
                  onClose()
                }}
              >
                <ArrowUpDown size={16} />
                {t('Importa / Esporta piano')}
              </button>
            </div>

            {real && (
              <div className="space-y-2 pt-2">
                {err && <Notice kind="exp">{err}</Notice>}
                <button className="btn btn-danger w-full" onClick={() => setAsk(true)}>
                  <Trash2 size={16} />
                  {isGroup ? t('Rimuovi gruppo') : t('Rimuovi atleta')}
                </button>
              </div>
            )}
            {!real && (
              <Notice kind="trf">{t('Esempio dimostrativo: serve solo per provare l’app.')}</Notice>
            )}
          </div>
        )}
      </Sheet>
      <Confirm
        open={askUnshare}
        title={t('Annullare la condivisione?')}
        text={isGroup
          ? t('Tutti i componenti del gruppo perdono subito l’accesso al piano. Il piano resta tuo e puoi invitarli di nuovo quando vuoi.')
          : t('L’atleta perde subito l’accesso al piano. Il piano resta tuo e puoi invitarlo di nuovo quando vuoi.')}
        confirmLabel={t('Annulla condivisione')}
        onConfirm={async () => {
          setBusy(true)
          try { const n = await e.unshare(athleteId); e.notify(t('Condivisione annullata ({n})', { n })); loadShares() } catch (x) { setErr(x instanceof Error ? x.message : String(x)) }
          setBusy(false)
        }}
        onClose={() => setAskUnshare(false)}
      />
      <Confirm
        open={ask}
        title={isGroup ? t('Rimuovere il gruppo?') : t('Rimuovere l’atleta?')}
        text={t(
          'L’elemento sparirà dalla tua lista e perderà subito l’accesso al piano (accesso chiuso sul server e condivisioni su Drive tolte). Il file su Drive non viene cancellato.'
        )}
        confirmLabel={t('Rimuovi')}
        onConfirm={() => {
          setAsk(false)
          e.removeAthlete(athleteId).then(onClose, (x: unknown) => e.notify(x instanceof Error ? x.message : String(x), 'err'))
        }}
        onClose={() => setAsk(false)}
      />
    </>
  )
}
