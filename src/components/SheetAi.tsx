import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Loader2, Mic, Send, Undo2, X } from 'lucide-react'
import { lang, t } from '../i18n'
import { PHASES } from '../lib/disciplines'
import { applyAiOps, blocksForAi, diffBlocks, MAX_AI_BLOCKS, type BlockChange, type ChangeField, type FieldChange } from '../lib/sheetAi'
import { MAX_VOICE_SECONDS, startRecording, toWavBase64, voiceSupported, type Recording } from '../lib/voice'
import { askSheetEdit, MAX_QUESTION, transcribe, type SheetExchange } from '../services/aiService'
import { WorkerError } from '../services/workerService'
import { useEngine } from '../state/store'
import type { WorkoutBlock } from '../types'
import { aiErrorText } from './AiChat'
import { Notice, Sheet } from './ui'

const FIELD_LABEL: Record<ChangeField, () => string> = {
  title: () => t('Nome'), phase: () => t('Fase'), sets: () => t('Serie'), reps: () => t('Ripetizioni'), load: () => t('Carico'), rest: () => t('Recupero'),
  duration: () => t('Durata'), distance: () => t('Distanza'), pace: () => t('Ritmo'), zone: () => t('Zona'), equipment: () => t('Attrezzatura'), superset: () => t('Superset'), notes: () => t('Note'),
}
const shown = (f: FieldChange, v?: string) => (!v ? '–' : f.field === 'phase' ? t(PHASES[v as WorkoutBlock['phase']]) : v)
const summary = (b: WorkoutBlock) => [b.sets && b.reps ? `${b.sets} × ${b.reps}` : b.sets ? t('{n} serie', { n: b.sets }) : b.reps && t('{n} rip.', { n: b.reps }), b.load, b.duration, b.distance, b.rest && t('Rec {v}', { v: b.rest }), b.notes].filter(Boolean).join(' · ')

function ChangeRow({ c }: { c: BlockChange }) {
  const tag = c.kind === 'added' ? t('Aggiunto') : c.kind === 'removed' ? t('Eliminato') : c.kind === 'changed' && !c.fields.length ? t('Spostato') : t('Modificato')
  const color = c.kind === 'added' ? 'text-inc' : c.kind === 'removed' ? 'text-exp' : 'text-brand'
  return (
    <li className="glass-inset space-y-1 rounded-inset p-3 text-sm" data-testid="ai-change">
      <p className="flex items-baseline justify-between gap-2">
        <span className={`min-w-0 break-words font-semibold ${c.kind === 'removed' ? 'line-through' : ''}`}>{(c.kind === 'changed' ? c.before : c.block).title || t('Senza titolo')}</span>
        <span className={`shrink-0 text-xs font-bold ${color}`}>{tag}</span>
      </p>
      {c.kind === 'changed' ? (
        <>
          {c.fields.map((f) => (
            <p key={f.field} className="whitespace-pre-wrap break-words text-xs">
              <span className="text-muted">{FIELD_LABEL[f.field]()}: </span>
              <span className="text-muted line-through">{shown(f, f.from)}</span>
              <span aria-label={t('diventa')}> → </span>
              <span className="font-semibold">{shown(f, f.to)}</span>
            </p>
          ))}
          {c.moved && c.fields.length > 0 && <p className="text-xs text-muted">{t('Cambia posizione')}</p>}
        </>
      ) : (
        <p className="break-words text-xs text-muted">{[t(PHASES[c.block.phase]), summary(c.block)].filter(Boolean).join(' · ')}</p>
      )}
    </li>
  )
}

type Voice = 'idle' | 'asking' | 'recording' | 'transcribing'
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/**
 * Modifica di una scheda parlando o scrivendo: l'IA propone, qui si vede il «prima e dopo», «Applica» lo porta nell'editor
 * (che salva solo col suo tasto). Ogni nuova richiesta parte dalla proposta precedente.
 */
export function SheetAi({ open, blocks, onApply, onClose }: { open: boolean; blocks: WorkoutBlock[]; onApply: (b: WorkoutBlock[]) => void; onClose: () => void }) {
  const e = useEngine()
  const [base, setBase] = useState(blocks)
  const [work, setWork] = useState(blocks)
  const [log, setLog] = useState<SheetExchange[]>([])
  const [pending, setPending] = useState('')
  const [input, setInput] = useState('')
  const [err, setErr] = useState('')
  const [voice, setVoice] = useState<Voice>('idle')
  const [secs, setSecs] = useState(0)
  const rec = useRef<Recording | null>(null)
  const turn = useRef(0) // cambia chiudendo il foglio: ciò che arriva dopo (microfono, risposte) si scarta
  const end = useRef<HTMLDivElement>(null)

  // riaprendo si ritrova la proposta lasciata a metà, a meno che la scheda sia cambiata nel frattempo
  useEffect(() => {
    if (open && blocks !== base) { setBase(blocks); setWork(blocks); setLog([]) }
  }, [open, blocks, base])
  useEffect(() => {
    if (!open) return
    return () => { turn.current++; rec.current?.cancel(); rec.current = null; setVoice('idle'); setPending(''); setErr('') }
  }, [open])

  const changes = useMemo(() => diffBlocks(base, work), [base, work])
  useEffect(() => { if (open) end.current?.scrollIntoView({ block: 'end' }) }, [open, log, pending])

  const token = async () => {
    const x = await e.aiToken()
    if (!x) throw new WorkerError(401, '')
    return x
  }

  const send = async () => {
    const request = input.trim()
    if (!request || pending || voice !== 'idle') return
    if (work.length > MAX_AI_BLOCKS) { setErr(t('La scheda ha troppi esercizi per l’IA (massimo {n}).', { n: MAX_AI_BLOCKS })); return }
    const mine = turn.current
    setErr(''); setInput(''); setPending(request)
    try {
      const r = await askSheetEdit(await token(), { blocks: blocksForAi(work), previous: log.slice(-4), request, lang: lang() })
      if (mine !== turn.current) return
      const next = applyAiOps(work, r.ops)
      const changed = diffBlocks(work, next).length > 0
      if (changed) setWork(next)
      setLog([...log, { request, answer: r.message || (changed ? t('Ecco la proposta.') : t('Non ho trovato modifiche da fare: prova a spiegarlo in un altro modo.')) }])
    } catch (x) {
      if (mine !== turn.current) return
      setInput(request)
      setErr(aiErrorText(x))
    }
    setPending('')
  }

  const record = async () => {
    const mine = turn.current
    setErr(''); setVoice('asking')
    try {
      const r = await startRecording()
      if (mine !== turn.current) { r.cancel(); return }
      rec.current = r
      setSecs(0); setVoice('recording')
    } catch (x) {
      if (mine !== turn.current) return
      setVoice('idle')
      const name = x instanceof DOMException ? x.name : ''
      setErr(name === 'NotAllowedError' ? t('Microfono non autorizzato: consentilo per questo sito nelle impostazioni del browser.') : name === 'NotFoundError' ? t('Nessun microfono trovato.') : t('Non riesco a usare il microfono.'))
    }
  }
  const discard = () => { rec.current?.cancel(); rec.current = null; setVoice('idle') }
  const finish = async () => {
    const r = rec.current
    if (!r) return
    rec.current = null
    const mine = turn.current
    setVoice('transcribing')
    try {
      const wav = await r.stop().then(toWavBase64)
      const said = wav ? await transcribe(await token(), wav, lang()) : ''
      if (mine !== turn.current) return
      if (said) setInput((x) => `${x.trim()} ${said}`.trim().slice(0, MAX_QUESTION))
      else setErr(t('Non ho sentito parole: riprova più vicino al microfono.'))
    } catch (x) {
      if (mine !== turn.current) return
      setErr(x instanceof WorkerError ? aiErrorText(x) : t('Non riesco a leggere la registrazione: riprova.'))
    }
    setVoice('idle')
  }
  const finishRef = useRef(finish)
  finishRef.current = finish
  useEffect(() => {
    if (voice !== 'recording') return
    const from = Date.now()
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - from) / 1000)
      setSecs(Math.min(s, MAX_VOICE_SECONDS))
      if (s >= MAX_VOICE_SECONDS) { clearInterval(id); void finishRef.current() }
    }, 250)
    return () => clearInterval(id)
  }, [voice])

  const composer = (
    <div className="space-y-2 pb-2">
      {err && <Notice kind="warn">{err}</Notice>}
      {voice === 'recording' ? (
        <div className="flex items-center gap-2">
          <button type="button" className="icon-btn shrink-0" aria-label={t('Annulla registrazione')} onClick={discard}><X size={18} /></button>
          <p className="flex flex-1 items-center justify-center gap-2 text-sm font-semibold tabular-nums">
            <span aria-hidden className="h-2.5 w-2.5 animate-pulse rounded-full bg-exp" />{t('Registro…')} {clock(secs)} / {clock(MAX_VOICE_SECONDS)}
          </p>
          <button type="button" className="btn btn-primary shrink-0" aria-label={t('Fine registrazione')} onClick={() => void finish()}><Check size={18} /></button>
        </div>
      ) : (
        <form className="flex items-end gap-2" onSubmit={(ev) => { ev.preventDefault(); void send() }}>
          <textarea
            className="input min-h-[2.75rem] flex-1 resize-none"
            rows={input.length > 60 ? 4 : 2}
            value={input}
            maxLength={MAX_QUESTION}
            placeholder={voice === 'transcribing' ? t('Trascrivo…') : t('Cosa vuoi cambiare?')}
            aria-label={t('Cosa vuoi cambiare?')}
            onChange={(ev) => setInput(ev.target.value)}
            onKeyDown={(ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.nativeEvent.isComposing) { ev.preventDefault(); void send() } }}
          />
          {voiceSupported() && (
            <button type="button" className="btn btn-soft shrink-0" aria-label={t('Registra un messaggio vocale')} disabled={!!pending || voice !== 'idle'} onClick={() => void record()}>
              {voice === 'idle' ? <Mic size={18} /> : <Loader2 size={18} className="animate-spin" />}
            </button>
          )}
          <button type="submit" className="btn btn-primary shrink-0" aria-label={t('Invia')} disabled={!!pending || voice !== 'idle' || !input.trim()}><Send size={18} /></button>
        </form>
      )}
    </div>
  )

  return (
    <Sheet open={open} onClose={onClose} zIndex={70} title={t('Modifica con l’IA')} footer={composer}>
      <div className="space-y-3 pb-2">
        {!log.length && !pending && (
          <div className="space-y-2 py-2 text-sm text-muted">
            <p>{t('Scrivi o detta cosa cambiare. Vedrai il prima e dopo: niente cambia finché non confermi.')}</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>{t('«Porta lo squat a 4 serie da 8 con 90 secondi di recupero»')}</li>
              <li>{t('«Togli il plank e aggiungi due esercizi per i glutei»')}</li>
              <li>{t('«Metti panca e rematore in superset»')}</li>
            </ul>
          </div>
        )}
        {log.map((x, i) => (
          <div key={i} className="space-y-3">
            <p className="ml-8 whitespace-pre-wrap break-words rounded-inset bg-brand/15 p-3 text-sm">{x.request}</p>
            <p className="glass-inset mr-8 whitespace-pre-wrap break-words rounded-inset p-3 text-sm">{x.answer}</p>
          </div>
        ))}
        {pending && (
          <>
            <p className="ml-8 whitespace-pre-wrap break-words rounded-inset bg-brand/15 p-3 text-sm">{pending}</p>
            <p className="flex items-center gap-2 text-sm text-muted" role="status"><Loader2 size={16} className="animate-spin" />{t('Preparo la proposta…')}</p>
          </>
        )}
        {changes.length > 0 && !pending && (
          <section className="space-y-2" aria-label={t('Prima e dopo')}>
            <p className="label">{t('Prima e dopo')}</p>
            <ul className="space-y-2">{changes.map((c) => <ChangeRow key={c.block.id} c={c} />)}</ul>
            <div className="flex gap-2">
              <button type="button" className="btn btn-soft flex-1" onClick={() => { setWork(base); setLog([]) }}><Undo2 size={18} />{t('Scarta')}</button>
              <button type="button" className="btn btn-primary flex-1" onClick={() => { onApply(work); onClose() }}><Check size={18} />{t('Applica')}</button>
            </div>
            <p className="text-center text-xs text-muted">{t('Dopo «Applica» puoi ancora ritoccare la scheda: si salva con il segno di spunta in alto.')}</p>
          </section>
        )}
        <p className="pt-1 text-center text-[11px] text-muted">{t('Può sbagliare: controlla prima di applicare. A Cloudflare vanno solo gli esercizi, la tua richiesta e la voce, senza note: non nominare gli atleti.')}</p>
        <div ref={end} />
      </div>
    </Sheet>
  )
}
