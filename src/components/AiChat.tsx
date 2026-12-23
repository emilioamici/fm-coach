import { useEffect, useMemo, useRef, useState } from 'react'
import { FileUp, Loader2, Send, Sparkles, X } from 'lucide-react'
import { lang, t } from '../i18n'
import { buildImportPrompt } from '../lib/aiPrompt'
import { todayISO, weekStart } from '../lib/dates'
import { isMultiAthletePlan, parseJsonLoose, parsePlanFile } from '../lib/planIO'
import { extractSheets } from '../lib/sheetsIO'
import { askAi, MAX_TOTAL_BYTES, readAttachment, type AiAttachment, type AiMessage } from '../services/aiService'
import { WorkerError } from '../services/workerService'
import { useEngine } from '../state/store'
import { ImportExportSheet } from './ImportExport'
import { Notice, Sheet } from './ui'

interface Turn extends AiMessage { proposal?: Proposal | null; shown?: string }
interface Proposal { json: string; sessions: number; sheets: number }

const FENCE = /```(?:json)?\s*([\s\S]*?)```/

/** Se la risposta contiene un blocco JSON che l'app sa importare, lo separa dal testo e ne conta sessioni e schede. */
export const splitReply = (reply: string): { text: string; proposal: Proposal | null } => {
  const m = FENCE.exec(reply)
  if (!m) return { text: reply.trim(), proposal: null }
  const json = m[1].trim()
  const text = reply.replace(FENCE, '').trim()
  try {
    parseJsonLoose(json)
    const monday = weekStart(todayISO())
    const sessions = isMultiAthletePlan(json) ? 1 : parsePlanFile(json, monday, 'coach').sessions.length
    const sheets = extractSheets(json).length
    return sessions > 0 || sheets > 0 ? { text, proposal: { json, sessions: isMultiAthletePlan(json) ? 0 : sessions, sheets } } : { text: reply.trim(), proposal: null }
  } catch {
    return { text: reply.trim(), proposal: null }
  }
}

export function AiChat({ open, onClose }: { open: boolean; onClose: () => void }) {
  const e = useEngine()
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [files, setFiles] = useState<AiAttachment[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [importText, setImportText] = useState<string | undefined>(undefined)
  const end = useRef<HTMLDivElement>(null)
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [turns, busy])

  const rules = useMemo(() => buildImportPrompt({ lang: lang(), today: todayISO() }), [open])
  const total = files.reduce((n, f) => n + (f.data?.length ?? f.text?.length ?? 0), 0)

  const pick = async (list: FileList | null) => {
    if (!list) return
    setErr('')
    for (const f of Array.from(list)) {
      try {
        const a = await readAttachment(f)
        setFiles((cur) => (cur.length >= 4 ? cur : [...cur, a]))
      } catch (x) {
        setErr(x instanceof Error && x.message === 'size' ? t('«{name}» è troppo grande (massimo 3 MB).', { name: f.name }) : t('«{name}»: formato non supportato. Usa PDF, foto, testo o CSV (Excel e Word: salvali prima come PDF o CSV).', { name: f.name }))
      }
    }
    if (picker.current) picker.current.value = ''
  }

  const send = async () => {
    const text = input.trim()
    if ((!text && !files.length) || busy) return
    if (total * 0.75 > MAX_TOTAL_BYTES) { setErr(t('Gli allegati sono troppo pesanti: togline qualcuno.')); return }
    setErr('')
    const mine: Turn = { role: 'user', content: text || t('Guarda i file allegati.'), attachments: files }
    const history = [...turns, mine]
    setTurns(history)
    setInput('')
    setFiles([])
    setBusy(true)
    try {
      const token = await e.aiToken()
      if (!token) throw new WorkerError(401, '')
      // gli allegati viaggiano solo con il messaggio a cui sono legati: nei turni successivi resta il nome, non il file
      const messages: AiMessage[] = history.map((m, i) => i === history.length - 1 || !m.attachments?.length
        ? { role: m.role, content: m.content, attachments: m.attachments }
        : { role: m.role, content: `${m.content}\n[${t('allegati già inviati')}: ${m.attachments.map((a) => a.name).join(', ')}]` })
      const r = await askAi(token, { messages, lang: lang(), rules })
      const { text: shown, proposal } = splitReply(r.reply)
      setTurns((cur) => [...cur, { role: 'assistant', content: r.reply, shown, proposal }])
      if (r.truncated) setErr(t('La risposta è stata tagliata perché troppo lunga: chiedimi la parte successiva.'))
    } catch (x) {
      setErr(
        x instanceof WorkerError
          ? x.status === 429 ? x.message
            : x.status === 401 ? t('Accedi di nuovo con Google per usare l’assistente.')
            : x.status === 403 ? t('L’assistente è riservato ai coach.')
            : x.status === 0 ? t('Rete non raggiungibile: riprova.')
            : t('L’assistente non è riuscito a rispondere ({code}). Riprova tra poco.', { code: x.status })
          : t('Errore imprevisto: riprova.'),
      )
    } finally { setBusy(false) }
  }

  const composer = (
    <div className="space-y-2">
      {err && <Notice kind="warn">{err}</Notice>}
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-1 rounded-full bg-line/60 py-1 pl-2.5 pr-1 text-xs">
              <span className="max-w-[10rem] truncate">{f.name}</span>
              <button type="button" aria-label={t('Togli l’allegato')} className="rounded-full p-0.5 hover:bg-line" onClick={() => setFiles((cur) => cur.filter((_, k) => k !== i))}><X size={13} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <input ref={picker} type="file" multiple accept="application/pdf,image/*,text/*,.csv,.tsv,.json,.md,.txt" className="hidden" onChange={(ev) => void pick(ev.target.files)} />
        <button type="button" className="hdr-circle shrink-0" aria-label={t('Allega un file')} onClick={() => picker.current?.click()} disabled={busy || files.length >= 4}><FileUp size={19} strokeWidth={1.5} /></button>
        <textarea
          className="input min-h-[2.75rem] flex-1 resize-none"
          rows={2}
          value={input}
          maxLength={20000}
          placeholder={t('Scrivi un messaggio…')}
          aria-label={t('Scrivi un messaggio…')}
          onChange={(ev) => setInput(ev.target.value)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); void send() } }}
        />
        <button type="button" className="btn btn-primary shrink-0" aria-label={t('Invia')} onClick={() => void send()} disabled={busy || (!input.trim() && !files.length)}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <Sheet open={open} onClose={onClose} title={t('Assistente')} footer={composer}>
        <div className="space-y-3 pb-2">
          {turns.length === 0 && (
            <div className="py-6 text-center text-sm text-muted">
              <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand/15 text-brand"><Sparkles size={24} /></span>
              <p className="font-semibold text-ink">{t('Chiedimi come si usa FM Coach')}</p>
              <p className="mx-auto mt-1 max-w-xs text-xs">{t('Posso anche leggere un file (PDF, foto, CSV) e proporti un piano o delle schede: le rivedi tu, e solo dopo la tua conferma finiscono nell’app.')}</p>
            </div>
          )}
          {turns.map((m, i) => {
            const shown = m.role === 'assistant' ? m.shown ?? m.content : m.content
            return (
              <div key={i} className={m.role === 'user' ? 'ml-8' : 'mr-8'}>
                <div className={`whitespace-pre-wrap rounded-inset p-3 text-sm ${m.role === 'user' ? 'bg-brand/15' : 'glass-inset'}`}>
                  {shown}
                  {m.attachments?.length ? <p className="mt-1 text-xs text-muted">{m.attachments.map((a) => a.name).join(', ')}</p> : null}
                </div>
                {m.proposal && (
                  <button type="button" className="btn btn-primary mt-2 w-full" onClick={() => setImportText(m.proposal!.json)}>
                    {m.proposal.sessions > 0 && m.proposal.sheets > 0
                      ? t('Rivedi e importa: {n} sessioni e {k} schede', { n: m.proposal.sessions, k: m.proposal.sheets })
                      : m.proposal.sheets > 0 ? t('Rivedi e importa: {k} schede', { k: m.proposal.sheets })
                      : m.proposal.sessions > 0 ? t('Rivedi e importa: {n} sessioni', { n: m.proposal.sessions })
                      : t('Rivedi e importa il piano')}
                  </button>
                )}
              </div>
            )
          })}
          {busy && <p className="flex items-center gap-2 text-sm text-muted" role="status"><Loader2 size={16} className="animate-spin" />{t('Sto pensando…')}</p>}
          <p className="pt-1 text-center text-[11px] text-muted">{t('L’assistente può sbagliare: controlla sempre prima di importare. I messaggi e i file inviati sono elaborati da un servizio di IA esterno e non vengono salvati dall’app.')}</p>
          <div ref={end} />
        </div>
      </Sheet>
      <ImportExportSheet open={importText !== undefined} onClose={() => setImportText(undefined)} initialText={importText} zIndex={60} />
    </>
  )
}
