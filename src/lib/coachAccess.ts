/**
 * Chi può entrare come coach. Con la variabile di build VITE_COACH_EMAILS (email separate da virgola) solo quegli account Google
 * possono usare il ruolo Coach; tutti gli altri restano atleti. Nell'app finiscono solo gli hash SHA-256 delle email
 * (vedi vite.config.ts), non gli indirizzi in chiaro. In alternativa (o in aggiunta) VITE_COACH_CODE: un codice segreto che sblocca il ruolo
 * Coach su quel dispositivo, per chi non conosce l'email dell'account. Senza variabili non c'è nessuna restrizione.
 */
declare const __COACH_HASHES__: string[] | undefined
declare const __COACH_CODE_HASHES__: string[] | undefined

const hashes = (): string[] => (typeof __COACH_HASHES__ !== 'undefined' ? __COACH_HASHES__ : []) ?? []

const codeHashes = (): string[] => (typeof __COACH_CODE_HASHES__ !== 'undefined' ? __COACH_CODE_HASHES__ : []) ?? []

export const coachRestricted = (): boolean => hashes().length > 0 || codeHashes().length > 0
/** Esiste un codice coach (VITE_COACH_CODE)? Serve a chi non ha (o non conosce) l'email dell'account coach. */
export const hasCoachCode = (): boolean => codeHashes().length > 0

export const sha256Hex = async (s: string): Promise<string> => {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase()

/** L'account può usare il ruolo Coach? */
export const isCoachEmail = async (email: string | null | undefined, list: string[] = hashes()): Promise<boolean> =>
  list.length === 0 || (!!email && list.includes(await sha256Hex(normalizeEmail(email))))

/** Il codice coach si scrive senza badare a maiuscole, spazi e trattini. */
export const normalizeCode = (c: string) => c.toLowerCase().replace(/[\s-]+/g, '')

/** Il codice è uno di quelli ammessi (VITE_COACH_CODE)? */
export const isCoachCode = async (code: string | null | undefined, list: string[] = codeHashes()): Promise<boolean> =>
  !!code && normalizeCode(code) !== '' && list.includes(await sha256Hex(normalizeCode(code)))
