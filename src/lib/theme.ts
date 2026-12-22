import { nostalgiaActive } from './nostalgia'
import { applyPalette, getPalette, paletteColors, type PaletteId } from './palette'

export type ThemePref = 'auto' | 'light' | 'dark'
const KEY = 'trainer:theme'
export const THEME_COLOR = { light: '#eceef2', dark: '#1c1f26' }

export const getTheme = (): ThemePref => {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto' } catch { return 'auto' }
}

export type GlassPref = 'glass' | 'solid'
const GLASS_KEY = 'trainer:glass'

export const getGlass = (): GlassPref => {
  try { return localStorage.getItem(GLASS_KEY) === 'solid' ? 'solid' : 'glass' } catch { return 'glass' }
}

export const applyGlass = (pref: GlassPref) => {
  const root = document.documentElement
  try { pref === 'glass' ? localStorage.removeItem(GLASS_KEY) : localStorage.setItem(GLASS_KEY, pref) } catch { /* ignora */ }
  if (pref === 'solid') root.dataset.glass = 'solid'
  else delete root.dataset.glass
}

export const applyTheme = (pref: ThemePref, palette: PaletteId = getPalette()) => {
  applyPalette(palette)
  const colors = paletteColors(palette)
  const root = document.documentElement
  try { pref === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, pref) } catch { /* ignora */ }
  const eff: ThemePref = nostalgiaActive() ? 'dark' : pref // Modalità Nostalgia: sempre scuro (la preferenza resta salvata)
  if (eff === 'auto') delete root.dataset.theme
  else root.dataset.theme = eff
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  metas.forEach((m) => {
    if (eff === 'auto') m.content = m.media.includes('dark') ? colors.dark : colors.light
    else m.content = colors[eff]
  })
}
