/** Estrae l'ID del file Drive da un ID o da un link di Drive (i piani collegati si aprono dall'ID). */
export const parseFileId = (input: string): string | null => {
  const s = input.trim()
  if (!s) return null
  const m = s.match(/\/d\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/)
  if (m) return m[1]
  return /^[\w-]{10,}$/.test(s) ? s : null
}

/** Vecchi link d'invito `#join=<codice>` e codici in sospeso: non esistono più, si ripulisce quanto rimasto sul dispositivo. */
export const forgetLegacyInvite = () => {
  try {
    localStorage.removeItem('trainer:pendingJoin')
    if (location.hash.startsWith('#join=')) history.replaceState(null, '', location.pathname + location.search)
  } catch { /* ignora */ }
}
