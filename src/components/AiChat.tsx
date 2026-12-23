import { useEffect, useRef, useState } from 'react'
import { Loader2, Send, Sparkles } from 'lucide-react'
import { lang, t } from '../i18n'
import { askAi, MAX_QUESTION, type AiMessage } from '../services/aiService'
import { WorkerError } from '../services/workerService'
import { useEngine } from '../state/store'
import { Notice, Sheet } from './ui'

export const aiErrorText = (x: unknown): string => {
  const status = x instanceof WorkerError ? x.status : -1
  if (status === 429) return t('Per oggi l’assistente ha raggiunto il limite di domande: riprova domani.')
  if (status === 401) return t('Accedi di nuovo con Google per usare l’assistente.')
  if (status === 403) return t('L’assistente è riservato ai coach.')
  if (status === 0) return t('Rete non raggiungibile: riprova.')
  return t('L’assistente non è riuscito a rispondere: riprova tra poco.')
}

/** Chat con l'assistente: solo domande su come si usa l'app. La conversazione resta in memoria e sparisce ricaricando l'app. */
export function AiChat({ open, onClose }: { open: boolean; onClose: () => void }) {
  const e = useEngine()
  const [turns, setTurns] = useState<AiMessage[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'end' }) }, [open, turns, busy])

  const send = async (question: string) => {
    const content = question.trim()
    if (!content || busy) return
    const history: AiMessage[] = [...turns, { role: 'user', content }]
    setErr('')
    setTurns(history)
    setInput('')
    setBusy(true)
    try {
      const token = await e.aiToken()
      if (!token) throw new WorkerError(401, '')
      const reply = await askAi(token, history, lang())
      setTurns([...history, { role: 'assistant', content: reply }])
    } catch (x) {
      // la domanda torna nel campo, così si può riprovare senza riscriverla
      setTurns(turns)
      setInput(content)
      setErr(aiErrorText(x))
    } finally { setBusy(false) }
  }

  const examples = [t('Come invito un atleta?'), t('Come copio una settimana di allenamenti?'), t('Come importo un piano da un file?')]

  const composer = (
    <div className="space-y-2">
      {err && <Notice kind="warn">{err}</Notice>}
      <form className="flex items-end gap-2" onSubmit={(ev) => { ev.preventDefault(); void send(input) }}>
        <textarea
          className="input min-h-[2.75rem] flex-1 resize-none"
          rows={2}
          value={input}
          maxLength={MAX_QUESTION}
          placeholder={t('Scrivi una domanda sull’app…')}
          aria-label={t('Scrivi una domanda sull’app…')}
          onChange={(ev) => setInput(ev.target.value)}
          onKeyDown={(ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) { ev.preventDefault(); void send(input) } }}
        />
        <button type="submit" className="btn btn-primary shrink-0" aria-label={t('Invia')} disabled={busy || !input.trim()}>
          <Send size={18} />
        </button>
      </form>
    </div>
  )

  return (
    <Sheet open={open} onClose={onClose} title={t('Assistente')} footer={composer}>
      <div className="space-y-3 pb-2">
        {turns.length === 0 && (
          <div className="py-4 text-center text-sm text-muted">
            <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand/15 text-brand"><Sparkles size={24} /></span>
            <p className="font-semibold text-ink">{t('Chiedimi come si usa FM Coach')}</p>
            <div className="mt-4 flex flex-col gap-2">
              {examples.map((x) => <button key={x} type="button" className="btn btn-soft w-full" disabled={busy} onClick={() => void send(x)}>{x}</button>)}
            </div>
          </div>
        )}
        {turns.map((m, i) => (
          <p key={i} className={`whitespace-pre-wrap break-words rounded-inset p-3 text-sm ${m.role === 'user' ? 'ml-8 bg-brand/15' : 'glass-inset mr-8'}`}>{m.content}</p>
        ))}
        {busy && <p className="flex items-center gap-2 text-sm text-muted" role="status"><Loader2 size={16} className="animate-spin" />{t('Sto pensando…')}</p>}
        <p className="pt-1 text-center text-[11px] text-muted">{t('Può sbagliare e non vede i tuoi piani. Le domande sono elaborate da Cloudflare: non scrivere dati personali degli atleti.')}</p>
        <div ref={end} />
      </div>
    </Sheet>
  )
}
