import type { TrainingPlanDatabase, WorkoutSession } from '../types'

/** minuscole e senza accenti: «Agilità» si trova anche scrivendo «agilita» */
export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export interface SearchHit { sourceId: string; plan: string; s: WorkoutSession; where: 'title' | 'notes' | 'block' | 'feedback'; snippet: string }

/** Testo attorno alla parola trovata (al massimo ~70 caratteri). */
const snip = (text: string, at: number, len: number) => {
  const from = Math.max(0, at - 25)
  const to = Math.min(text.length, at + len + 45)
  return (from > 0 ? '…' : '') + text.slice(from, to).replace(/\s+/g, ' ').trim() + (to < text.length ? '…' : '')
}

/** Cerca in titolo, note, esercizi e commenti degli allenamenti; tutte le parole devono comparire. Più recenti prima. */
export const searchSessions = (plans: { sourceId: string; plan: string; db: TrainingPlanDatabase }[], query: string, max = 60): SearchHit[] => {
  const words = norm(query).split(/\s+/).filter((w) => w.length >= 2)
  if (!words.length) return []
  const hits: SearchHit[] = []
  for (const p of plans) {
    for (const s of p.db.sessions) {
      const fields: [SearchHit['where'], string][] = [
        ['title', s.title],
        ['notes', s.coachNotes],
        ...s.blocks.map((b): [SearchHit['where'], string] => ['block', [b.title, b.load, b.equipment, b.notes].filter(Boolean).join(' · ')]),
        ['feedback', s.feedback?.comment ?? ''],
      ]
      const all = norm(fields.map((f) => f[1]).join('\n'))
      if (!words.every((w) => all.includes(w))) continue
      // il campo da mostrare: il primo che contiene la prima parola
      const f = fields.find(([, txt]) => norm(txt).includes(words[0])) ?? fields[0]
      const at = norm(f[1]).indexOf(words[0])
      hits.push({ sourceId: p.sourceId, plan: p.plan, s, where: f[0], snippet: f[0] === 'title' ? '' : snip(f[1], Math.max(0, at), words[0].length) })
    }
  }
  return hits.sort((a, b) => b.s.date.localeCompare(a.s.date)).slice(0, max)
}
