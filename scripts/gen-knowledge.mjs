// Genera worker/src/knowledge.ts: le parti del README utili a chi usa l'app (non quelle di configurazione), per la chat IA.
// Uso: node scripts/gen-knowledge.mjs        (riscrive il file)   ·   node scripts/gen-knowledge.mjs --check  (esce con 1 se è vecchio)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
export const SECTIONS = ['Funzioni', 'Come funzionano i file su Drive', 'Import / export del piano', 'Privacy']

export const buildKnowledge = (readme) => {
  const parts = readme.split(/^(?=## )/m)
  const pick = SECTIONS.map((name) => parts.find((p) => p.startsWith(`## ${name}`))?.trim()).filter(Boolean)
  if (pick.length !== SECTIONS.length) throw new Error('README: sezione mancante per la chat IA')
  return pick.join('\n\n')
}

export const render = (readme) =>
  `// FILE GENERATO da scripts/gen-knowledge.mjs (dal README): non modificarlo a mano. Lo controlla un test.\nexport const KNOWLEDGE = ${JSON.stringify(buildKnowledge(readme))}\n`

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = join(root, 'worker/src/knowledge.ts')
  const next = render(readFileSync(join(root, 'README.md'), 'utf8'))
  if (process.argv.includes('--check')) {
    let cur = ''
    try { cur = readFileSync(out, 'utf8') } catch { /* manca */ }
    if (cur !== next) { console.error('worker/src/knowledge.ts non è aggiornato: esegui node scripts/gen-knowledge.mjs'); process.exit(1) }
  } else writeFileSync(out, next)
}
