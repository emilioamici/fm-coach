import { writeFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { setLangPref } from '../i18n'
import { blankSession, newAthlete, newDb, upsertSession } from './db'
import { blockLine, groupByWeek, planPdfFileName, sanitizePdfText, buildPlanPdf } from './planPdf'
import { sampleDb } from './sample'
import type { WorkoutBlock } from '../types'

beforeAll(() => setLangPref('it')) // in Node la lingua automatica sarebbe l'inglese

const blk = (o: Partial<WorkoutBlock>): WorkoutBlock => ({ id: 'b', phase: 'main', title: 'x', ...o })
const pageCount = async (blob: Blob) => (Buffer.from(await blob.arrayBuffer()).toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length

describe('testo del PDF', () => {
  it('lascia gli accenti e la punteggiatura tipografica comune', () => {
    const s = 'dell’atleta – 4 × 8 · Rec 90\'\' … «x» “y” à è ì ò ù é ñ ü ç € °'
    expect(sanitizePdfText(s)).toBe(s)
  })
  it('sostituisce o toglie ciò che il font non sa disegnare (emoji, frecce, simboli)', () => {
    expect(sanitizePdfText('Corsa 🏃 → ✓ ⋮ ★')).toBe('Corsa  -> v : *')
    expect(sanitizePdfText('a b\tc\r\nd')).toBe('a b c\nd')
    expect(sanitizePdfText('日本語')).toBe('')
  })
})

describe('contenuto del PDF', () => {
  it('riga dei parametri come nell’app, con distanza, ritmo e zona in più', () => {
    expect(blockLine(blk({ sets: '4', reps: '8', load: '12 kg', rest: "90''" }))).toBe("4 × 8 · 12 kg · Rec 90''")
    expect(blockLine(blk({ distance: '400 m', pace: '4:05 /km', zone: 'Z4' }))).toBe('400 m · 4:05 /km · Z4')
    expect(blockLine(blk({ sets: '3' }))).toBe('3 serie'); expect(blockLine(blk({ reps: '10' }))).toBe('10 rip.')
    expect(blockLine(blk({}))).toBe('')
  })
  it('raggruppa per settimana (lunedì) in ordine di data', () => {
    const db0 = newDb(newAthlete('Anna'), 'x')
    let db = db0
    for (const d of ['2026-03-11', '2026-03-02', '2026-03-09', '2026-03-03']) db = upsertSession(db, { ...blankSession(d, 'coach'), title: d }, 'x')
    const w = groupByWeek(db.sessions)
    expect(w.map((x) => x.start)).toEqual(['2026-03-02', '2026-03-09'])
    expect(w[0].sessions.map((s) => s.date)).toEqual(['2026-03-02', '2026-03-03'])
    expect(w[1].sessions.map((s) => s.date)).toEqual(['2026-03-09', '2026-03-11'])
  })
  it('nome file senza accenti né spazi', () => {
    expect(planPdfFileName(newDb(newAthlete('Giulia Perché (U16)'), 'x'))).toBe('giulia-perche-u16-piano.pdf')
    expect(planPdfFileName(newDb(newAthlete('???'), 'x'))).toBe('piano-piano.pdf')
  })
})

describe('creazione del PDF', () => {
  it('un piano vero (demo) diventa un PDF di più pagine', async () => {
    const blob = await buildPlanPdf(sampleDb(1), { now: new Date('2026-12-02T10:00:00') })
    expect(blob.type).toBe('application/pdf')
    const head = Buffer.from(await blob.arrayBuffer()).subarray(0, 5).toString('latin1')
    expect(head).toBe('%PDF-')
    expect(await pageCount(blob)).toBeGreaterThanOrEqual(2)
    if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, Buffer.from(await blob.arrayBuffer()))
  })
  it('un piano vuoto si crea lo stesso (una pagina)', async () => {
    const blob = await buildPlanPdf(newDb(newAthlete('Anna'), 'x'))
    expect(await pageCount(blob)).toBe(1)
  })
})
