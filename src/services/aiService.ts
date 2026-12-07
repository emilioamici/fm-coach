import { health, workerPost } from './workerService'

/** Importazione con AI (Gemini) tramite il Worker: la chiave API non è mai nell'app. */
export const aiAvailable = async (): Promise<boolean> => !!(await health())?.ai

export const AI_MAX_BYTES = 5 * 1024 * 1024

const BY_EXT: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif',
  txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', html: 'text/html', htm: 'text/html', json: 'application/json',
}
export const isXlsx = (f: { name: string }): boolean => f.name.toLowerCase().endsWith('.xlsx')

const csvCell = (v: unknown): string => {
  if (v == null) return ''
  const x = v instanceof Date ? v.toISOString().slice(0, 10) : String(v)
  return /[;"\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x
}
/** Tutti i fogli di un file Excel (.xlsx) come testo CSV con «;», un blocco per foglio: Gemini non legge Excel direttamente. */
export const sheetsToCsv = (sheets: { sheet: string; data: unknown[][] }[]): string =>
  sheets
    .map((sh) => ({ ...sh, rows: sh.data.filter((r) => r.some((c) => c != null && c !== '')) }))
    .filter((sh) => sh.rows.length)
    .map((sh) => `## ${sh.sheet}\n${sh.rows.map((r) => r.map(csvCell).join(';')).join('\n')}`)
    .join('\n\n')

const xlsxToCsvFile = async (f: File): Promise<File> => {
  const { default: readExcelFile } = await import('read-excel-file/browser')
  const csv = sheetsToCsv((await readExcelFile(f)) as { sheet: string; data: unknown[][] }[])
  if (!csv) throw new Error('Il file Excel è vuoto')
  return new File([csv], f.name.replace(/\.xlsx$/i, '') + '.csv', { type: 'text/csv' })
}

/** Tipo MIME accettato da Gemini, oppure null (Word e vecchi .xls non sono leggibili: .xlsx si converte in CSV prima dell'invio). */
export const aiMime = (f: { name: string; type: string }): string | null => {
  const ext = f.name.toLowerCase().split('.').pop() ?? ''
  const t = f.type || BY_EXT[ext] || ''
  return Object.values(BY_EXT).includes(t) ? t : BY_EXT[ext] ?? null
}

const toBase64 = (f: File): Promise<string> =>
  new Promise((ok, ko) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result).split(',')[1] ?? '')
    r.onerror = () => ko(new Error('Lettura del file non riuscita'))
    r.readAsDataURL(f)
  })

/** Toglie eventuali ``` attorno al JSON e lo rende leggibile. */
export const cleanAiJson = (raw: string): string => {
  const s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  try { return JSON.stringify(JSON.parse(s), null, 2) } catch { return s }
}

export interface AiResult { text: string; remaining: number; limit: number }
export const convertWithAi = async (input: File, prompt: string, token: string): Promise<AiResult> => {
  let file = input
  if (isXlsx(input)) {
    try { file = await xlsxToCsvFile(input) } catch (e) { throw new Error(e instanceof Error && e.message === 'Il file Excel è vuoto' ? e.message : 'Lettura del file Excel non riuscita: salvalo di nuovo come .xlsx o esportalo in PDF') }
  } else if (/\.xls$/i.test(input.name)) throw new Error('Il vecchio formato .xls non è supportato: salva il file come .xlsx (o esportalo in PDF)')
  const mimeType = aiMime(file)
  if (!mimeType) throw new Error('Formato non supportato: usa PDF, immagine, testo, CSV o Excel (.xlsx); per Word esporta in PDF')
  if (file.size > AI_MAX_BYTES) throw new Error('File troppo grande (massimo 5 MB)')
  const r = await workerPost<{ text: string; remaining: number; limit: number }>('/ai/import', token, { mimeType, data: await toBase64(file), prompt })
  return { text: cleanAiJson(r.text), remaining: r.remaining, limit: r.limit }
}
