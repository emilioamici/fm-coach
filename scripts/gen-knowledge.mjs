// Genera worker/src/knowledge.ts, ciò che l'assistente IA sa dell'app: i testi del tour guidato + le parti del README utili a chi la usa.
// Uso: node scripts/gen-knowledge.mjs   (un test controlla che il file sia aggiornato). Poi serve il redeploy del Worker.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SECTIONS = ['Funzioni', 'Come funzionano i file su Drive', 'Import / export del piano']
/** Voci di «Funzioni» che parlano di come è fatta l'app, non di come si usa. */
const SKIP = ['FM Coach, mascotte e icona', 'Assistente IA', 'Info sull']

const fromReadme = (readme) => SECTIONS.map((name) => {
  const s = readme.split(/^(?=## )/m).find((p) => p.startsWith(`## ${name}`))
  if (!s) throw new Error(`README: manca la sezione «${name}»`)
  return s
    .replace(/```[\s\S]*?```/g, '')
    .split('\n')
    .filter((l) => !SKIP.some((k) => l.startsWith(`- **${k}`)) && !/^\*\*Conflitti|^\s+Il \*\*ponte del Worker/.test(l))
    .join('\n')
    .replace(/\bProfilo\b/g, 'Impostazioni') // nell'app la voce si chiama Impostazioni (ingranaggio in alto)
    .replace(/\*\*/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}).join('\n\n')

/** Ogni riga di walkthrough.ts che descrive un passo: titolo e testo, nell'ordine in cui compaiono. */
const fromTour = (src) => {
  const lines = []
  let part = ''
  for (const l of src.slice(src.indexOf('export const installStep'), src.indexOf('// ---------- posizionamento')).split('\n')) {
    if (l.includes("id: 'welcome'")) part = part ? 'atleta' : 'coach'
    const texts = [...l.matchAll(/(?<![\w.])t\('((?:[^'\\]|\\.)*)'\)/g)].map((m) => m[1].replace(/\\'/g, "'"))
    if (texts.length && !l.includes("id: 'welcome'")) lines.push(`- ${part ? `[${part}] ` : ''}${texts.join(': ')}`)
  }
  if (lines.length < 20) throw new Error('walkthrough.ts: testi del tour non trovati')
  return `## Guida ai pulsanti dell'app\n\n${lines.join('\n')}`
}

export const render = (readme, tour) =>
  `// FILE GENERATO da scripts/gen-knowledge.mjs (tour guidato + README): non modificarlo a mano. Lo controlla un test.\nexport const KNOWLEDGE = ${JSON.stringify(`${fromTour(tour)}\n\n${fromReadme(readme)}`)}\n`

export const current = () => render(readFileSync(join(root, 'README.md'), 'utf8'), readFileSync(join(root, 'src/lib/walkthrough.ts'), 'utf8'))

if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(join(root, 'worker/src/knowledge.ts'), current())
