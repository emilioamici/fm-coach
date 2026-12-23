import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error script .mjs senza tipi
import { current } from '../../scripts/gen-knowledge.mjs'

describe('conoscenza dell’assistente IA', () => {
  it('worker/src/knowledge.ts è aggiornato con tour e README (altrimenti: node scripts/gen-knowledge.mjs)', () => {
    expect(readFileSync(join(__dirname, '../../worker/src/knowledge.ts'), 'utf8')).toBe(current())
  })
})
