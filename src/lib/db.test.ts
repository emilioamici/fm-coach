import { describe, expect, it } from 'vitest'
import { blankSession, stamp, mergeDb, mergeRegistry, newAthlete, newDb, parseDb, periodStats, placeholderDb, removeEntry, removeSession, setLog, updateAthlete, upsertEntry, upsertSession, emptyRegistry, parseRegistry, applyTemplate, cloneBlocks, parseTemplate, removeTemplate, templateFromSession, upsertTemplate, putSheet, dropSheet, setChosenSheet, parseGoal, putGoal, dropGoal, blankGoal, goalsIn, taperFor, nextGoal, copySessions } from './db'
import { sampleDb } from './sample'
import { athleteMascotOf, groupMascotOf, parseMascot } from './mascots'

const mk = () => newDb(newAthlete('Test'), 'x')
const sess = (db: ReturnType<typeof mk>, date = '2026-03-02') => {
  const s = { ...blankSession(date, 'coach'), title: 'Corsa' }
  return { db: upsertSession(db, s, 'x'), id: s.id }
}
const wait = () => new Promise((r) => setTimeout(r, 5))

describe('parseDb', () => {
  it('normalizza i campi mancanti', () => {
    const db = parseDb({ sessions: [{ date: '2026-03-02', title: 'x', blocks: [{ title: 'b' }] }], athlete: { name: 'Anna' } })
    expect(db.sessions[0].status).toBe('planned')
    expect(db.sessions[0].blocks[0].phase).toBe('main')
    expect(db.athlete.athleteCanEdit).toBe(false)
  })
  it('scarta sessioni senza data valida e rifiuta versioni future', () => {
    expect(parseDb({ sessions: [{ title: 'x' }] }).sessions).toHaveLength(0)
    expect(() => parseDb({ schemaVersion: 99 })).toThrow()
    expect(() => parseDb(null)).toThrow()
  })
  it('round-trip senza perdere campi', () => {
    const { db } = sess(mk())
    expect(parseDb(JSON.parse(JSON.stringify(db)))).toEqual(db)
  })
  it('limita RPE a 1-10', () => {
    const db = parseDb({ sessions: [{ date: '2026-03-02', feedback: { rpe: 15 }, status: 'done' }] })
    expect(db.sessions[0].feedback?.rpe).toBe(10)
  })
})

describe('mergeDb', () => {
  it('unisce sessioni aggiunte su due dispositivi senza perderne', () => {
    const base = mk()
    const a = sess(base, '2026-03-02').db
    const b = sess(base, '2026-03-03').db
    expect(mergeDb(a, b).sessions).toHaveLength(2)
  })
  it('coach e atleta sulla stessa sessione: piano e log si compongono', async () => {
    const { db: base, id } = sess(mk())
    await wait()
    const coach = upsertSession(base, { ...base.sessions[0], title: 'Corsa modificata dal coach' }, 'coach')
    await wait()
    const athlete = setLog(base, id, 'done', { rpe: 7, comment: 'ok', loggedAt: '' }, 'atleta')
    const m = mergeDb(coach, athlete)
    expect(m.sessions[0].title).toBe('Corsa modificata dal coach')
    expect(m.sessions[0].status).toBe('done')
    expect(m.sessions[0].feedback?.rpe).toBe(7)
    expect(mergeDb(athlete, coach)).toEqual(m)
  })
  it('le cancellazioni sono lapidi: vince la più recente', async () => {
    const { db: base, id } = sess(mk())
    await wait()
    const removed = removeSession(base, id, 'x')
    expect(mergeDb(base, removed).sessions).toHaveLength(0)
    await wait()
    const edited = upsertSession(removed, { ...base.sessions[0], title: 'Resuscitata' }, 'x')
    expect(mergeDb(removed, edited).sessions).toHaveLength(1)
  })
  it('non cancella mai per assenza', () => {
    const { db } = sess(mk())
    expect(mergeDb(db, mk()).sessions).toHaveLength(1)
  })
  it('è idempotente e commutativa', () => {
    const a = sess(mk(), '2026-03-02').db
    const b = sess(mk(), '2026-03-09').db
    const m = mergeDb(a, b)
    expect(mergeDb(m, b)).toEqual(m)
    expect(mergeDb(b, a).sessions.map((s) => s.id).sort()).toEqual(m.sessions.map((s) => s.id).sort())
  })
})

describe('registro del coach', () => {
  it('merge per atleta con lapidi', async () => {
    const e = { athleteId: 'a1', name: 'A', focus: '', email: null, fileId: null, addedAt: '', invitedAt: null, updatedAt: '' }
    const r1 = upsertEntry(emptyRegistry(), e)
    const r2 = upsertEntry(emptyRegistry(), { ...e, athleteId: 'a2', name: 'B' })
    expect(mergeRegistry(r1, r2).athletes).toHaveLength(2)
    await wait()
    const gone = removeEntry(r1, 'a1')
    expect(mergeRegistry(gone, r1).athletes).toHaveLength(0)
  })
})

describe('statistiche e demo', () => {
  it('la demo copre 3 settimane con sessioni completate e pianificate', () => {
    const db = sampleDb(1)
    expect(db.sessions.length).toBeGreaterThan(15)
    expect(db.sessions.some((s) => s.status === 'planned')).toBe(true)
    const st = periodStats(db.sessions)
    expect(st.done).toBeGreaterThan(5)
    expect(st.avgRpe).not.toBeNull()
    expect(parseDb(JSON.parse(JSON.stringify(db)))).toEqual(db)
  })
  it('periodStats somma minuti e km solo di sessioni svolte', () => {
    const st = periodStats([
      { ...blankSession('2026-03-02', 'coach'), status: 'done', feedback: { durationMin: 60, distanceKm: 10, rpe: 6, loggedAt: '' } },
      { ...blankSession('2026-03-03', 'coach'), status: 'skipped', feedback: { durationMin: 99, loggedAt: '' } },
    ])
    expect(st).toMatchObject({ minutes: 60, km: 10, done: 1, skipped: 1, avgRpe: 6 })
  })
})

describe('segnaposto di un piano che esiste già su Drive', () => {
  it('nel merge vince sempre il profilo remoto (colore, icona, orari non si perdono)', () => {
    const remote = mk()
    remote.athlete = { ...remote.athlete, name: 'Gruppo A', color: 'blue', icon: 'trophy', targetKind: 'group', scheduleSlots: [{ id: 's', day: 'Lunedì', startTime: '15:00', endTime: '16:00' }] }
    const placeholder = placeholderDb({ ...newAthlete('Gruppo A'), id: remote.athlete.id }, 'x') // profilo vuoto, creato "adesso"
    for (const m of [mergeDb(placeholder, remote), mergeDb(remote, placeholder)]) {
      expect(m.athlete).toMatchObject({ color: 'blue', icon: 'trophy', targetKind: 'group' })
      expect(m.athlete.scheduleSlots).toHaveLength(1)
    }
  })
  it('una modifica locale successiva batte invece il segnaposto', async () => {
    // il remoto nasce PRIMA della modifica: creato dopo, cadendo in un millisecondo successivo vinceva lui (test instabile)
    const remote = mk()
    const placeholder = placeholderDb(newAthlete('Io'), 'x')
    await wait()
    const edited = updateAthlete(placeholder, { name: 'Luca' }, 'x')
    expect(mergeDb(edited, remote).athlete.name).toBe('Luca')
  })
})

describe('mascotte dell’atleta', () => {
  it('parseMascot accetta solo gli id noti; senza scelta vale la predefinita', () => {
    expect(parseMascot('atleta-f')).toBe('atleta-f'); expect(parseMascot('atleta')).toBe('atleta')
    for (const bad of ['', 'coach', 'nostalgia', 'ATLETA-F', 3, null, undefined, {}]) expect(parseMascot(bad)).toBeUndefined()
    expect(athleteMascotOf(undefined)).toBe('atleta'); expect(athleteMascotOf('boh')).toBe('atleta'); expect(athleteMascotOf('atleta-f')).toBe('atleta-f')
  })
  it('la scelta del coach sopravvive a salvataggio, rilettura (cache/Drive) e unione', () => {
    const old = mk()
    const chosen = updateAthlete(old, { mascot: 'atleta-f' }, 'coach')
    expect(parseDb(JSON.parse(JSON.stringify(chosen))).athlete.mascot).toBe('atleta-f')
    const stale = { ...old, athlete: { ...old.athlete, updatedAt: '2020-01-01T00:00:00.000Z' } }
    expect(mergeDb(stale, chosen).athlete.mascot).toBe('atleta-f')
    expect(mergeDb(chosen, stale).athlete.mascot).toBe('atleta-f')
  })
  it('un valore sconosciuto in un file viene scartato', () => {
    expect(parseDb({ athlete: { name: 'Anna', mascot: 'drago' }, sessions: [] }).athlete.mascot).toBeUndefined()
    expect(parseDb({ athlete: { name: 'Anna' }, sessions: [] }).athlete.mascot).toBeUndefined()
  })
  it('anche il registro del coach conserva la scelta', () => {
    const e = { athleteId: 'a-1', name: 'Anna', focus: '', email: null, fileId: null, addedAt: '2026-01-01T00:00:00.000Z', invitedAt: null, updatedAt: '2026-01-01T00:00:00.000Z', mascot: 'atleta-f' as const }
    const r = parseRegistry(JSON.parse(JSON.stringify(upsertEntry(emptyRegistry(), e))))
    expect(r.athletes[0].mascot).toBe('atleta-f')
    expect(parseRegistry({ athletes: [{ ...e, mascot: 'x' }] }).athletes[0].mascot).toBeUndefined()
  })
})

describe('modelli di allenamento', () => {
  const sess = () => {
    const base = blankSession('2026-03-02', 'coach')
    return { ...base, title: 'Forza & Core', discipline: 'strength' as const, coachNotes: 'Controllo', status: 'done' as const, attendance: ['A'],
      feedback: { rpe: 7, loggedAt: 'x' },
      blocks: [
        { id: 'b1', phase: 'main' as const, title: 'Squat', sets: '4', reps: '6', supersetId: 'ss1' },
        { id: 'b2', phase: 'main' as const, title: 'Trazioni', sets: '4', reps: '6', supersetId: 'ss1' },
        { id: 'b3', phase: 'cooldown' as const, title: 'Stretching' },
      ] }
  }
  it('un allenamento diventa un modello senza data, stato, feedback né presenze, con id nuovi', () => {
    const s = sess(); const tpl = templateFromSession(s, '  Forza standard ')
    expect(tpl.name).toBe('Forza standard'); expect(tpl.id).toMatch(/^tpl-/); expect(tpl.blocks.length).toBe(3)
    expect(tpl.blocks.map((b) => b.id)).not.toContain('b1')
    expect(JSON.stringify(tpl)).not.toMatch(/feedback|attendance|2026-03-02|"status"/)
    expect(tpl.blocks[0].supersetId).toBe(tpl.blocks[1].supersetId); expect(tpl.blocks[0].supersetId).not.toBe('ss1')
  })
  it('applicato a un allenamento nuovo copia titolo, disciplina, note e blocchi (id nuovi), tenendo la data', () => {
    const tpl = templateFromSession(sess(), 'Forza standard')
    const fresh = blankSession('2026-04-10', 'coach')
    const a = applyTemplate(fresh, tpl); const b = applyTemplate(fresh, tpl)
    expect(a.date).toBe('2026-04-10'); expect(a.id).toBe(fresh.id); expect(a.title).toBe('Forza standard'); expect(a.discipline).toBe('strength'); expect(a.coachNotes).toBe('Controllo')
    expect(a.blocks.map((x) => x.title)).toEqual(['Squat', 'Trazioni', 'Stretching'])
    expect(a.blocks.map((x) => x.id)).not.toEqual(b.blocks.map((x) => x.id)) // ogni applicazione ha id propri
    expect(a.blocks[0].supersetId).toBe(a.blocks[1].supersetId); expect(a.blocks[0].supersetId).not.toBe(b.blocks[0].supersetId)
  })
  it('cloneBlocks tiene separati i superset diversi', () => {
    const c = cloneBlocks([{ id: 'a', phase: 'main', title: '1', supersetId: 'x' }, { id: 'b', phase: 'main', title: '2', supersetId: 'x' }, { id: 'c', phase: 'main', title: '3', supersetId: 'y' }])
    expect(c[0].supersetId).toBe(c[1].supersetId); expect(c[2].supersetId).not.toBe(c[0].supersetId)
  })
  it('lettura con validazione: nome obbligatorio, disciplina e blocchi corretti, valori strani scartati', () => {
    expect(parseTemplate({ id: 't1', name: '  ', blocks: [] })).toBeNull()
    expect(parseTemplate({ name: 'x' })).toBeNull(); expect(parseTemplate('x')).toBeNull()
    const t = parseTemplate({ id: 't1', name: 'A'.repeat(200), discipline: 'drago', blocks: [{ title: 'ok', phase: 'main' }, 7, null] })!
    expect(t.name.length).toBe(80); expect(t.discipline).toBe('strength'); expect(t.blocks.length).toBe(1)
  })
  it('sopravvive al salvataggio/rilettura del registro; un registro vecchio senza modelli si legge come vuoto', () => {
    const r = upsertTemplate(emptyRegistry(), templateFromSession(sess(), 'M1'))
    const back = parseRegistry(JSON.parse(JSON.stringify(r)))
    expect(back.templates.map((x) => x.name)).toEqual(['M1']); expect(back.templates[0].blocks.length).toBe(3)
    expect(parseRegistry({ athletes: [] }).templates).toEqual([])
  })
  it('unione tra dispositivi: i modelli di entrambi restano, vince l’ultima modifica; la cancellazione vale per tutti', async () => {
    const t1 = templateFromSession(sess(), 'M1'); const t2 = templateFromSession(sess(), 'M2')
    const A = upsertTemplate(emptyRegistry(), t1); await wait()
    const B = upsertTemplate(emptyRegistry(), t2)
    const m = mergeRegistry(A, B)
    expect(m.templates.map((x) => x.name).sort()).toEqual(['M1', 'M2'])
    await wait(); const renamed = upsertTemplate(A, { ...t1, name: 'M1 nuovo' })
    expect(mergeRegistry(m, renamed).templates.find((x) => x.id === t1.id)!.name).toBe('M1 nuovo')
    // il dispositivo B cancella M1: un dispositivo vecchio che ce l'ha ancora non la fa riapparire
    await wait(); const withoutM1 = removeTemplate(m, t1.id)
    expect(mergeRegistry(withoutM1, A).templates.map((x) => x.name)).toEqual(['M2'])
    expect(mergeRegistry(A, withoutM1).templates.map((x) => x.name)).toEqual(['M2'])
  })
  it('un file scritto da un client vecchio (senza il campo modelli) non cancella i modelli già presenti', () => {
    const local = upsertTemplate(emptyRegistry(), templateFromSession(sess(), 'M1'))
    const staleRemote = parseRegistry({ athletes: [], coachName: '', updatedAt: '2099-01-01T00:00:00.000Z' }) // più recente, ma senza modelli
    expect(mergeRegistry(local, staleRemote).templates.map((x) => x.name)).toEqual(['M1'])
  })
  it('upsert dello stesso id aggiorna, non duplica; il limite massimo vale', () => {
    const t = templateFromSession(sess(), 'M1')
    expect(upsertTemplate(upsertTemplate(emptyRegistry(), t), { ...t, name: 'M1b' }).templates.map((x) => x.name)).toEqual(['M1b'])
    let r = emptyRegistry(); for (let i = 0; i < 105; i++) r = upsertTemplate(r, { ...t, id: 'tpl-' + i, name: 'M' + i })
    expect(r.templates.length).toBe(100)
  })
})

describe('schede di forza', () => {
  const sheet = (slot: 1 | 2 | 3 | 4 | 5, name: string) => ({ id: `sheet-${slot}`, slot, name, notes: '', blocks: [], updatedAt: '' })
  it('putSheet sostituisce il posto, dropSheet lo svuota e lascia una lapide', () => {
    let db = newDb(newAthlete('T'), 'x')
    db = putSheet(db, sheet(1, 'A'), 'x')
    db = putSheet(db, sheet(1, 'B'), 'x')
    db = putSheet(db, sheet(3, 'C'), 'x')
    expect(db.strengthSheets!.map((s) => s.name)).toEqual(['B', 'C'])
    db = dropSheet(db, 1, 'x')
    expect(db.strengthSheets!.map((s) => s.slot)).toEqual([3])
    expect(db.deleted['sheet-1']).toBeTruthy()
    expect(putSheet(db, sheet(1, 'D'), 'x').deleted['sheet-1']).toBeUndefined()
  })
  it('il merge unisce le schede (vince la più recente) e rispetta le lapidi', () => {
    const a = putSheet(newDb(newAthlete('T'), 'x'), sheet(1, 'A'), 'x')
    const b = { ...a, strengthSheets: [{ ...a.strengthSheets![0]!, name: 'B', updatedAt: '9999' }] }
    expect(mergeDb(a, b).strengthSheets![0]!.name).toBe('B')
    const gone = dropSheet(a, 1, 'x')
    expect(mergeDb(gone, { ...a, strengthSheets: [{ ...a.strengthSheets![0]!, updatedAt: '1' }] }).strengthSheets).toBeUndefined()
  })
  it('la scheda scelta dall’atleta sopravvive a un merge con il piano del coach', () => {
    let db = newDb(newAthlete('T'), 'x')
    db = upsertSession(db, { ...blankSession('2026-03-02', 'coach'), discipline: 'strength' }, 'x')
    const id = db.sessions[0]!.id
    const chosen = setChosenSheet(db, id, 2, 'a')
    const athlete = { ...chosen, sessions: chosen.sessions.map((x) => ({ ...x, logUpdatedAt: '9999' })) } // tempo esplicito: niente gare al millisecondo
    const coach = upsertSession(db, { ...db.sessions[0]!, title: 'Nuovo titolo' }, 'x')
    const m = mergeDb(coach, athlete).sessions[0]!
    expect(m.chosenSheet).toBe(2)
    expect(m.title).toBe('Nuovo titolo')
  })
  it('parseDb conserva schede, scheda assegnata e scheda del feedback', () => {
    let db = newDb(newAthlete('T'), 'x')
    db = putSheet(db, sheet(2, 'Gambe'), 'x')
    db = upsertSession(db, { ...blankSession('2026-03-02', 'coach'), discipline: 'strength', sheet: 2 }, 'x')
    const back = parseDb(JSON.parse(JSON.stringify(db)))!
    expect(back.strengthSheets![0]!.name).toBe('Gambe')
    expect(back.sessions[0]!.sheet).toBe(2)
  })
})

describe('obiettivi / tornei', () => {
  const base = () => newDb(newAthlete('Giulia'), 'c')
  it('parse: date in ordine, durata massima, campi sconosciuti scartati', () => {
    const g = parseGoal({ id: 'g1', title: ' Open ', startDate: '2027-03-15', endDate: '2027-03-12', surface: 'lava', result: 'qf', taper: true })!
    expect([g.startDate, g.endDate]).toEqual(['2027-03-12', '2027-03-15']); expect(g.title).toBe('Open'); expect(g.surface).toBeUndefined(); expect(g.result).toBe('qf')
    expect(parseGoal({ startDate: '2027-01-01', endDate: '2027-12-31' })!.endDate).toBe('2027-03-02')
    expect(parseGoal({ startDate: 'ieri' })).toBeNull()
  })
  it('put, drop con lapide, merge e parseDb', () => {
    let d = putGoal(base(), { ...blankGoal('2027-03-12', 'coach'), id: 'g1', title: 'Open', endDate: '2027-03-15' }, 'c')
    expect(goalsIn(d, '2027-03-14').map((g) => g.id)).toEqual(['g1'])
    expect(goalsIn(d, '2027-03-09', '2027-03-11')).toEqual([])
    expect(parseDb(JSON.parse(JSON.stringify(d))).goals?.[0].endDate).toBe('2027-03-15')
    const other = putGoal(base(), { ...blankGoal('2027-04-01', 'athlete'), id: 'g2', title: 'Under 14' }, 'a')
    expect(mergeDb(d, other).goals?.map((g) => g.id)).toEqual(['g1', 'g2'])
    const dropped = dropGoal(d, 'g1', 'c')
    expect(mergeDb(dropped, d).goals).toBeUndefined()
    d = dropped
    expect(d.deleted.g1).toBeTruthy()
  })
  it('scarico e prossimo torneo', () => {
    const d = putGoal(base(), { ...blankGoal('2027-03-12', 'coach'), id: 'g1', title: 'Open', endDate: '2027-03-14' }, 'c')
    expect(taperFor(d, '2027-03-05')?.days).toBe(7); expect(taperFor(d, '2027-03-04')).toBeNull(); expect(taperFor(d, '2027-03-12')).toBeNull()
    expect(nextGoal(d, '2027-03-13')?.days).toBe(0); expect(nextGoal(d, '2027-03-01')?.days).toBe(11); expect(nextGoal(d, '2027-01-01')).toBeNull()
  })
  it('i tornei non sono allenamenti: non entrano nelle sessioni', () => {
    const d = putGoal(base(), { ...blankGoal('2027-03-12', 'coach'), title: 'Open' }, 'c')
    expect(d.sessions).toEqual([])
  })
})

describe('copia settimana', () => {
  it('nello stesso piano tiene la scheda, in un altro la toglie; stato e presenze ripartono', () => {
    const s = { ...blankSession('2027-01-04', 'coach'), title: 'Forza', discipline: 'strength' as const, sheet: 2 as const, status: 'done' as const, attendance: ['Luca'] }
    const [same] = copySessions([s], 7, true); const [other] = copySessions([s], 0, false)
    expect(same.date).toBe('2027-01-11'); expect(same.sheet).toBe(2); expect(same.status).toBe('planned'); expect(same.attendance).toBeUndefined()
    expect(other.date).toBe('2027-01-04'); expect(other.sheet).toBeUndefined(); expect(other.id).not.toBe(s.id)
  })
})

describe('stamp: marche temporali lette dai file', () => {
  it('una data lontana nel futuro vale «ora», così non vince per sempre', () => {
    const now = Date.now()
    expect(Date.parse(stamp('2099-01-01T00:00:00.000Z'))).toBeGreaterThanOrEqual(now)
    expect(Date.parse(stamp('2099-01-01T00:00:00.000Z'))).toBeLessThan(now + 60_000)
  })
  it('date valide del passato, vuote e non valide', () => {
    expect(stamp('2026-01-02T03:04:05.000Z')).toBe('2026-01-02T03:04:05.000Z')
    expect(stamp('', '2000-01-01T00:00:00.000Z')).toBe('2000-01-01T00:00:00.000Z')
    expect(stamp('non è una data', '2000-01-01T00:00:00.000Z')).toBe('2000-01-01T00:00:00.000Z')
  })
  it('parseDb limita anche le lapidi e le marche delle sessioni', () => {
    const db = parseDb({ schemaVersion: 1, meta: { dbId: 'd', createdAt: '2099-01-01T00:00:00.000Z', updatedAt: '2099-01-01T00:00:00.000Z', updatedBy: 'x', revision: 1 }, athlete: {}, sessions: [{ id: 's1', date: '2026-12-01', updatedAt: '2099-01-01T00:00:00.000Z', planUpdatedAt: '2099-01-01T00:00:00.000Z' }], deleted: { s2: '2099-01-01T00:00:00.000Z' } })
    const limit = new Date(Date.now() + 10 * 60_000).toISOString()
    expect(db.deleted.s2 < limit).toBe(true)
    expect(db.sessions[0].updatedAt < limit && db.sessions[0].planUpdatedAt < limit && db.meta.updatedAt < limit).toBe(true)
  })
})

describe('mascotte dei gruppi', () => {
  it('accetta le coppie, ripiega su «misto» e non le passa agli atleti singoli', () => {
    expect(parseMascot('gruppo-f')).toBe('gruppo-f')
    expect(groupMascotOf(undefined)).toBe('gruppo-misto')
    expect(groupMascotOf('atleta')).toBe('gruppo-misto')
    expect(groupMascotOf('gruppo-m')).toBe('gruppo-m')
    expect(athleteMascotOf('gruppo-m')).toBe('atleta')
  })
})
