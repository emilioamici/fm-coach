import { useEffect, useRef, useState } from 'react'
import { Copy, Download, FileUp } from 'lucide-react'
import { lang, t } from '../i18n'
import { copyText, downloadJSON, readFileText } from '../lib/files'
import { buildSheetsPrompt, exportSheets, parseSheetsFile } from '../lib/sheetsIO'
import { useEngine } from '../state/store'
import { Notice, Sheet } from './ui'

/** Coach: importa le schede di forza da un file (anche Excel/PDF/foto con l'AI) o da un JSON, ed esporta la libreria. */
export function SheetsImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const e = useEngine()
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const jsonFile = useRef<HTMLInputElement>(null)
  useEffect(() => { if (open) { setText(''); setErr('') } }, [open])

  const library = e.templates().filter((x) => x.discipline === 'strength')

  const doImport = () => {
    setErr('')
    try {
      const { sheets, skipped } = parseSheetsFile(text)
      if (!sheets.length) { setErr(t('Nessuna scheda valida nel file: servono un nome e almeno un esercizio.')); return }
      for (const s of sheets) e.saveTemplateRaw(s)
      e.notify(skipped ? t('Importate {n} schede ({s} saltate)', { n: sheets.length, s: skipped }) : sheets.length === 1 ? t('Importata 1 scheda') : t('Importate {n} schede', { n: sheets.length }))
      onClose()
    } catch (x) { setErr(x instanceof Error ? x.message : String(x)) }
  }

  return (
    <Sheet open={open} onClose={onClose} zIndex={60} title={t('Importa schede')}>
      <div className="space-y-3 px-5 pb-4" data-testid="sheets-import">
        <p className="text-xs text-muted">{t('Hai le schede in un PDF, Excel, Word, foto o altro file? 1) Copia il prompt. 2) Incollalo nella tua AI (ChatGPT, Claude, Gemini…) e allega il file. 3) Copia il JSON che ti risponde e incollalo qui sotto.')}</p>
        <button type="button" className="btn btn-soft w-full" onClick={async () => e.notify((await copyText(buildSheetsPrompt(lang()))) ? t('Prompt copiato: incollalo nella tua AI e allega il file') : t('Copia non riuscita'))}>
          <Copy size={16} />{t('Copia il prompt per l’AI')}
        </button>
        <textarea className="input min-h-32 font-mono !text-xs" value={text} aria-label={t('JSON delle schede')} placeholder={t('Incolla qui il JSON delle schede…')} onChange={(ev) => setText(ev.target.value)} />
        <input ref={jsonFile} type="file" hidden accept="application/json,.json" onChange={async (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) setText(await readFileText(f)) }} />
        <button type="button" className="btn btn-soft w-full" onClick={() => jsonFile.current?.click()}><FileUp size={16} />{t('Scegli un file JSON')}</button>
        {err && <Notice kind="warn">{err}</Notice>}
        <button type="button" className="btn btn-primary w-full !py-3" disabled={!text.trim()} onClick={doImport}>{t('Importa le schede')}</button>
        {library.length > 0 && (
          <button type="button" className="btn btn-ghost w-full" onClick={() => downloadJSON('fm-coach-schede.json', exportSheets(library))}>
            <Download size={16} />{t('Esporta le tue schede ({n})', { n: library.length })}
          </button>
        )}
        <p className="text-xs text-muted">{t('Le schede importate si aggiungono alla tua libreria: poi le condividi con gli atleti come scheda da 1 a 5.')}</p>
      </div>
    </Sheet>
  )
}
