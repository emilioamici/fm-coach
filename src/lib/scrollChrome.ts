import { useEffect } from 'react'

/** Chi scorre davvero nell'app è #root (html e body sono alti quanto lo schermo). */
export const scroller = (): HTMLElement | null => document.getElementById('root')

export interface ChromeState { compact: boolean; anchor: number }

/**
 * Stato della barra in basso dato lo scorrimento: si stringe dopo 24 px verso il basso, torna intera risalendo di 24 px o in cima.
 * `anchor` è il punto da cui si misura il cambio di direzione, così i piccoli movimenti non la fanno sfarfallare.
 */
export const nextChrome = (s: ChromeState, top: number, max: number): ChromeState => {
  const y = Math.min(Math.max(top, 0), Math.max(max, 0)) // il rimbalzo elastico di iOS esce dai limiti
  if (y <= 8) return { compact: false, anchor: y }
  if (s.compact) return y > s.anchor ? { compact: true, anchor: y } : s.anchor - y >= 24 ? { compact: false, anchor: y } : s
  return y < s.anchor ? { compact: false, anchor: y } : y - s.anchor >= 24 ? { compact: true, anchor: y } : s
}

/** Mette data-scrolled e data-compact su <html>: gli stili delle barre stanno in index.css, senza ridisegnare React. */
export function useScrollChrome() {
  useEffect(() => {
    const el = scroller()
    if (!el) return
    const html = document.documentElement
    let state: ChromeState = { compact: false, anchor: 0 }
    const onScroll = () => {
      state = nextChrome(state, el.scrollTop, el.scrollHeight - el.clientHeight)
      html.toggleAttribute('data-scrolled', el.scrollTop > 4)
      html.toggleAttribute('data-compact', state.compact)
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      html.removeAttribute('data-scrolled'); html.removeAttribute('data-compact')
    }
  }, [])
}
