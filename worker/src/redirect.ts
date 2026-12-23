/**
 * Vecchio indirizzo (fm-coach.it) → nuovo indirizzo (francescomarziali-coach.it), con percorso e parametri intatti:
 * il QR stampato nel libretto punta a https://fm-coach.it/?regalo e deve continuare ad aprire la dedica.
 * È un Worker a parte («fm-coach-redirect»): si pubblica con `npx wrangler deploy -c wrangler.redirect.toml`.
 */
export const NEW_ORIGIN = 'https://francescomarziali-coach.it'

/**
 * Chi ha già aperto l'app dal vecchio indirizzo ha un service worker che la mostra dalla copia salvata: non arriverebbe mai al reindirizzamento.
 * Al suo posto si serve questo, che si toglie da solo. Si attiva quando l'app applica un aggiornamento (messaggio SKIP_WAITING) e prima
 * aspetta, al massimo 20 secondi, che le modifiche locali siano arrivate su Drive: dal nuovo indirizzo non sarebbero più raggiungibili.
 */
export const RETIRE_SW = `
const hasUnsaved = () => new Promise((resolve) => {
  const open = indexedDB.open('fm-coach')
  open.onerror = () => resolve(false)
  open.onsuccess = () => {
    const db = open.result
    if (!db.objectStoreNames.contains('kv')) { db.close(); resolve(false); return }
    let found = false
    const tx = db.transaction('kv', 'readonly')
    tx.objectStore('kv').openCursor().onsuccess = (e) => {
      const c = e.target.result
      if (!c) return
      const v = c.value
      if (String(c.key).startsWith('db:') && v && v.dirty && v.rev !== null) { found = true; return }
      c.continue()
    }
    tx.oncomplete = tx.onerror = tx.onabort = () => { db.close(); resolve(found) }
  }
})
const retire = async () => {
  const until = Date.now() + 20000
  while (Date.now() < until && await hasUnsaved()) await new Promise((r) => setTimeout(r, 1000))
  await self.skipWaiting()
}
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'SKIP_WAITING') e.waitUntil(retire()) })
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) await caches.delete(k)
  await self.registration.unregister()
})()))
`

export default {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url)
    if (url.pathname === '/sw.js') return new Response(RETIRE_SW, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' } })
    // 302 e non 301: i browser non lo memorizzano per sempre, quindi si può correggere
    return new Response(null, { status: 302, headers: { location: NEW_ORIGIN + url.pathname + url.search, 'cache-control': 'no-cache' } })
  },
}
