import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
// @ts-expect-error script .mjs senza tipi
import { render } from '../../scripts/gen-knowledge.mjs'

describe('conoscenza della chat IA', () => {
  it('worker/src/knowledge.ts è aggiornato rispetto al README (node scripts/gen-knowledge.mjs)', () => {
    const root = join(__dirname, '..', '..')
    expect(readFileSync(join(root, 'worker/src/knowledge.ts'), 'utf8')).toBe(render(readFileSync(join(root, 'README.md'), 'utf8')))
  })
})
