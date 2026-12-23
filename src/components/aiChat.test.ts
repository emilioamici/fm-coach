import { describe, expect, it } from 'vitest'
import { splitReply } from './AiChat'

const plan = { format: 'trainer-team-plan', version: 1, athlete: 'Mario', sessions: [{ date: '2026-03-02', title: 'Corsa', discipline: 'run_long', blocks: [{ phase: 'main', title: 'Corsa facile' }] }] }

describe('risposta della chat IA', () => {
  it('separa il testo dal blocco JSON importabile e conta le sessioni', () => {
    const r = splitReply('Ecco il piano.\n```json\n' + JSON.stringify(plan) + '\n```\nControllalo.')
    expect(r.proposal?.sessions).toBe(1)
    expect(r.text).toContain('Ecco il piano.')
    expect(r.text).not.toContain('trainer-team-plan')
  })
  it('senza blocco, o con JSON che non è un piano, resta solo testo', () => {
    expect(splitReply('Premi Importa.').proposal).toBeNull()
    expect(splitReply('```json\n{"a":1}\n```').proposal).toBeNull()
    expect(splitReply('```json\nnon json\n```').proposal).toBeNull()
  })
})
