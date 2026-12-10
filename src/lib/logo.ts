import { getPalette, PALETTES, type PaletteId } from './palette'
import type { PdfTheme } from './planPdf'
let cached: Promise<string | undefined> | null = null

/** Il logo dell'app come data URL (per metterlo nei PDF). Facoltativo: se non si carica, il PDF si crea lo stesso. */
export const loadLogoDataUrl = (): Promise<string | undefined> => {
  cached ??= (async () => {
    try {
      const r = await fetch(`${import.meta.env.BASE_URL}brand/logo-mark.png`)
      if (!r.ok) return undefined
      const b = await r.blob()
      return await new Promise<string>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => rej(fr.error); fr.readAsDataURL(b) })
    } catch { return undefined }
  })()
  return cached
}

/** Un'immagine di public/ come PNG (data URL) per il PDF: jsPDF non legge il WebP, quindi passa da un canvas. Facoltativa. */
const pngDataUrl = async (path: string): Promise<string | undefined> => {
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}${path}`)
    if (!r.ok) return undefined
    const bmp = await createImageBitmap(await r.blob())
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
    c.getContext('2d')?.drawImage(bmp, 0, 0)
    return c.toDataURL('image/png')
  } catch { return undefined }
}

let mascotCache: Promise<string | undefined> | null = null
/** La mascotte del coach a mezzobusto (cappello e occhiali) per la testata del PDF. */
export const loadCoachMascotDataUrl = (): Promise<string | undefined> => (mascotCache ??= pngDataUrl('brand/mascot-coach-bust.webp'))

const themeCache = new Map<string, Promise<PdfTheme | undefined>>()
/**
 * Tema del club per il PDF, se nelle impostazioni è attivo un tema con il suo logo (oggi Junior Tennis Perugia):
 * colore della testata e d'accento dalla palette, logo del club. Con il tema normale: nessuno.
 */
export const loadPdfTheme = (id: PaletteId = getPalette()): Promise<PdfTheme | undefined> => {
  const p = PALETTES.find((x) => x.id === id)
  if (!p?.logo) return Promise.resolve(undefined)
  const info = p
  if (!themeCache.has(id)) themeCache.set(id, (async () => ({ name: info.it, head: info.swatch[0]!, accent: info.swatch[1], logoDataUrl: await pngDataUrl(info.logo!) }))())
  return themeCache.get(id)!
}
