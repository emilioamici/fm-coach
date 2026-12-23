/**
 * Dedica di Natale: compare prima dell'accesso, ogni volta che si apre l'app dal QR speciale del libretto
 * (https://fm-coach.it/?regalo, stampato e non modificabile: il vecchio dominio reindirizza qui, vedi worker/src/redirect.ts). Per chi apre l'indirizzo normale non esiste. I testi si cambiano qui.
 */
export const GIFT = {
  to: 'Marzio',
  from: { it: 'Il tuo Secret Santa', en: 'Your Secret Santa' },
  title: { it: 'Buon Natale, Marzio!', en: 'Merry Christmas, Marzio!' },
  message: {
    it: [
      'Questa è la tua app personale che ti permetterà di gestire Atleti, Gruppi, allenamenti, schede, esercizi.',
      'Ci sono molte funzionalità speciali e altre che costruiremo insieme sulla base di quello che ti serve tutti i giorni!',
      'Quello che vedrai è solo una bozza, insieme la renderemo tua!',
    ].join('\n'),
    en: [
      'This is your personal app for managing Athletes, Groups, workouts, training plans, and exercises.',
      'There are lots of special features, and more we’ll build together based on what you need every day!',
      'What you’ll see is just a draft—together we’ll make it yours!',
    ].join('\n'),
  },
  button: { it: 'Scopri l’app', en: 'Discover the app' },
}

const PENDING = 'trainer:gift_pending'
const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

/**
 * Se l'indirizzo ha «?regalo», ricorda che la dedica è da mostrare (in App imposta anche la lingua su italiano, se non ne hai già scelta una)
 * e toglie il parametro dall'indirizzo. Vale ogni volta che si inquadra il QR; un semplice ricaricamento non la rimostra, perché il parametro non c'è più.
 */
export const captureGiftFromUrl = (): void => {
  try {
    const u = new URL(location.href)
    if (!u.searchParams.has('regalo')) return
    localStorage.setItem(PENDING, '1')
    u.searchParams.delete('regalo')
    history.replaceState(null, '', u.pathname + u.search + u.hash)
  } catch { /* storage o indirizzo non disponibili */ }
}
export const giftPending = (): boolean => read(PENDING) === '1'
export const markGiftSeen = (): void => { try { localStorage.removeItem(PENDING) } catch { /* ignora */ } }
