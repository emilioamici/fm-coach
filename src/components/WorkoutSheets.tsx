import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Play, X } from 'lucide-react'
import { t } from '../i18n'
import { blankSession, duplicateSession, putSheet, removeSession, setAttendance, setChosenSheet, setMakeups, setLog, upsertSession } from '../lib/db'
import { timerBlocksOf } from '../lib/disciplines'
import { addDays } from '../lib/dates'
import type { Source, TrainingPlanDatabase, UserRole, WorkoutSession } from '../types'
import { useEngine } from '../state/store'
import { visibleMembers } from './common'
import { FeedbackSheet, WorkoutDetail, WorkoutEditor } from './Workout'
import { TemplateNameSheet } from './TemplateSheets'
import { QuickTimer, WorkoutTimer } from './WorkoutTimer'
import { buildLoadHistory } from '../lib/loadHistory'
import { buildSteps } from '../lib/timer'
import { clearTimerSnapshot, loadTimerSnapshot, type TimerSnapshot } from '../lib/timerResume'
import { copyText } from '../lib/files'
import { loadCoachMascotDataUrl, loadLogoDataUrl, loadPdfTheme } from '../lib/logo'
import { buildPlanPdf, planPdfFileName } from '../lib/planPdf'
import { sessionText, whatsappUrl } from '../lib/sessionText'
import { usePdfExport } from '../lib/usePdfExport'

/** Gestisce dettaglio / editor / feedback di una sessione del piano attivo. */
export function useWorkoutSheets(src: Source | null, db: TrainingPlanDatabase | null, canEdit: boolean, canLog: boolean): {
  node: ReactNode; openDetail: (s: WorkoutSession) => void; openNew: (date: string) => void; openFeedback: (s: WorkoutSession) => void
  /** «Fatto»: completato come da piano, in un tocco, senza aprire il foglio del feedback (con «Ripristina») */
  quickDone: (s: WorkoutSession) => void
  openTimer: (s: WorkoutSession, blockIds?: string[]) => void; openQuickTimer: () => void; shareSession: (s: WorkoutSession) => void
  /** avviso «Riprendi allenamento» se l'app è stata chiusa durante un timer (da mostrare nella pagina Oggi) */
  resumeBar: ReactNode
} {
  const e = useEngine()
  const [detailId, setDetailId] = useState<string | null>(null)
  const [editing, setEditing] = useState<WorkoutSession | null>(null)
  const [fbId, setFbId] = useState<string | null>(null)
  const [timerId, setTimerId] = useState<string | null>(null)
  const [timerBlocks, setTimerBlocks] = useState<string[] | null>(null) // null = tutto l'allenamento
  const [quick, setQuick] = useState(false)
  const [snap, setSnap] = useState<TimerSnapshot | null>(loadTimerSnapshot) // allenamento interrotto
  const [resume, setResume] = useState<TimerSnapshot | null>(null) // stato con cui riparte il timer aperto
  const history = useMemo(() => (db ? buildLoadHistory(db.sessions, db.strengthSheets) : undefined), [db])
  const [tplFor, setTplFor] = useState<WorkoutSession | null>(null) // allenamento da salvare come modello
  const [fbMin, setFbMin] = useState<number | undefined>(undefined)
  const by: UserRole = src?.kind === 'linked' ? 'athlete' : e.role
  const pdf = usePdfExport()
  const planName = db?.athlete.name
  const share = {
    whatsapp: (s: WorkoutSession) => { window.open(whatsappUrl(sessionText(s, planName)), '_blank', 'noopener') },
    copy: async (s: WorkoutSession) => { e.notify((await copyText(sessionText(s, planName))) ? t('Testo copiato') : t('Copia non riuscita')) },
    pdf: (s: WorkoutSession) => { if (db) void pdf.make(s.id, async () => ({ blob: await buildPlanPdf(db, { sessionIds: [s.id], withFeedback: true, logoDataUrl: await loadLogoDataUrl(), mascotDataUrl: await loadCoachMascotDataUrl(), theme: await loadPdfTheme(), coachName: e.role === 'coach' ? e.registry.coachName || e.profileName : undefined }), name: planPdfFileName(db, `allenamento-${s.date}`) })) },
    pdfBusy: pdf.busy !== null,
    pdfReady: !!pdf.ready && pdf.ready.key === detailId,
    pdfSave: pdf.save,
  }

  const live = (id: string | null) => (id && db ? db.sessions.find((s) => s.id === id) ?? null : null)
  const detail = live(detailId)
  const fb = live(fbId)
  const timerS = live(timerId)
  const timerAll = useMemo(() => (timerS ? timerBlocksOf(timerS, db?.strengthSheets) : []), [timerS, db?.strengthSheets])
  const timerSteps = useMemo(() => buildSteps(timerBlocks ? timerAll.filter((b) => timerBlocks.includes(b.id)) : timerAll), [timerAll, timerBlocks])
  const suggestions = [...new Set((db?.sessions ?? []).map((s) => s.title).filter(Boolean))]
  const groupMembers = visibleMembers(src, db)

  const snapS = !timerId && snap && canLog ? live(snap.sessionId) : null
  const closeTimer = () => { setTimerId(null); setResume(null); setSnap(loadTimerSnapshot()) }
  const discardSnap = () => { clearTimerSnapshot(); setSnap(null) }
  const resumeBar = snapS && snap ? (
    <div className="card flex items-center gap-3 border-brand/40 !p-3" role="status" data-testid="resume-timer">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{t('Allenamento interrotto')}</p>
        <p className="truncate text-xs text-muted">{snapS.title || t('Allenamento')}</p>
      </div>
      <button className="btn btn-primary !py-2" onClick={() => { setTimerBlocks(snap.blockIds); setResume(snap); setTimerId(snap.sessionId) }}>
        <Play size={16} />{t('Riprendi allenamento')}
      </button>
      <button className="icon-btn" aria-label={t('Scarta allenamento interrotto')} onClick={discardSnap}><X size={18} /></button>
    </div>
  ) : null

  const openNew = useCallback((date: string) => setEditing(blankSession(date, by)), [by])

  const shareSession = (s: WorkoutSession) => {
    const text = sessionText(s, planName)
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      void navigator.share({ title: s.title || 'FM Coach', text }).catch(() => { /* annullato dall'utente */ })
    } else {
      window.open(whatsappUrl(text), '_blank', 'noopener')
    }
  }

  return {
    openDetail: (s) => setDetailId(s.id),
    openNew,
    openFeedback: (s) => { setFbMin(undefined); setFbId(s.id) },
    quickDone: (s) => {
      if (!src) return
      const srcId = src.id
      const prev = { status: s.status, feedback: s.feedback ?? null }
      e.mutate(srcId, (d) => setLog(d, s.id, 'done', { loggedAt: '' }, e.by()))
      e.announce(srcId, { type: 'log', session: { ...s, feedback: { loggedAt: '' } }, status: 'done' })
      e.notify(t('Segnato come completato'), 'ok', { label: t('Ripristina'), onClick: () => { e.mutate(srcId, (d) => setLog(d, s.id, prev.status, prev.feedback, e.by())) } })
    },
    openTimer: (s, ids) => { setTimerBlocks(ids ?? null); setTimerId(s.id) },
    openQuickTimer: () => setQuick(true),
    shareSession,
    resumeBar,
    node: (
      <>
        <WorkoutDetail
          s={detail}
          onClose={() => setDetailId(null)}
          canEdit={canEdit}
          canLog={canLog}
          groupMembers={groupMembers}
          onAttendanceChange={(attendance) => {
            if (src && detail) {
              e.mutate(src.id, (d) => setAttendance(d, detail.id, attendance, e.by()))
            }
          }}
          srcId={src?.id}
          onMakeupsChange={(m) => { if (src && detail) e.mutate(src.id, (d) => setMakeups(d, detail.id, m, e.by())) }}
          onEdit={(s) => { setDetailId(null); setEditing(s) }}
          onFeedback={(s) => { setDetailId(null); setFbMin(undefined); setFbId(s.id) }}
          share={share}
          sheets={db?.strengthSheets}
          history={history}
          onChooseSheet={(x, slot) => { if (src) e.mutate(src.id, (d) => setChosenSheet(d, x.id, slot, e.by())) }}
          onSaveTemplate={canEdit ? (s) => setTplFor(s) : undefined}
          onStartTimer={canLog || canEdit ? (s, ids) => { setDetailId(null); setTimerBlocks(ids ?? null); setTimerId(s.id) } : undefined}
          onDuplicate={(s) => { if (src) { e.mutate(src.id, (d) => upsertSession(d, duplicateSession(s, addDays(s.date, 7)), e.by())); e.announce(src.id, { type: 'plan', title: s.title }); e.notify(t('Duplicato alla settimana successiva')) } setDetailId(null) }}
          onDelete={(s) => {
            if (src) {
              const srcId = src.id
              const deleted = { ...s }
              e.mutate(srcId, (d) => removeSession(d, s.id, e.by()))
              e.announce(srcId, { type: 'plan' })
              e.notify(t('Allenamento eliminato'), 'info', {
                label: t('Ripristina'),
                onClick: () => { e.mutate(srcId, (d) => upsertSession(d, deleted, e.by())); e.announce(srcId, { type: 'plan', title: deleted.title }) },
              })
            }
            setDetailId(null)
          }}
        />
        <WorkoutEditor
          open={!!editing}
          initial={editing}
          onClose={() => setEditing(null)}
          suggestions={suggestions}
          groupMembers={groupMembers}
          templates={e.templates()}
          onDeleteTemplate={(id) => e.removeTemplate(id)}
          sheets={db?.strengthSheets}
          onSave={(s, newSheet) => { if (src) { e.mutate(src.id, (d) => upsertSession(newSheet ? putSheet(d, newSheet, e.by()) : d, s, e.by())); e.announce(src.id, { type: 'plan', title: s.title }); e.notify(t('Allenamento salvato')) } }}
        />
        <FeedbackSheet s={fb} sheets={db?.strengthSheets} defaultDurationMin={fbMin} onClose={() => setFbId(null)}
          onSave={(status, f) => { if (src && fb) { e.mutate(src.id, (d) => setLog(d, fb.id, status, f, e.by())); e.announce(src.id, { type: 'log', session: { ...fb, feedback: f }, status }); e.notify(t('Feedback salvato: il coach lo vedrà alla prossima sincronizzazione')) } }} />
        <WorkoutTimer
          open={!!timerS}
          title={timerBlocks && timerS ? timerAll.filter((b) => timerBlocks.includes(b.id)).map((b) => b.title).filter(Boolean).join(' + ') || t('Timer') : timerS?.title || t('Allenamento')}
          steps={timerSteps}
          onClose={closeTimer}
          persist={canLog && timerS ? { sessionId: timerS.id, blockIds: timerBlocks } : undefined}
          resume={resume}
          onFinish={canLog && timerS && !timerBlocks ? (min) => { clearTimerSnapshot(); setSnap(null); closeTimer(); setFbMin(min); setFbId(timerS.id) } : undefined}
        />
        <QuickTimer open={quick} onClose={() => setQuick(false)} />
        <TemplateNameSheet s={tplFor} onSave={(name) => { if (tplFor) { e.saveTemplate(tplFor, name); e.notify(t('Modello salvato')) } }} onClose={() => setTplFor(null)} />
      </>
    ),
  }
}
