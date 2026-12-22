import { describe, expect, it } from 'vitest'
import { installState, shouldShowInstallBanner } from './install'

const base = { offer: true, visits: 2, dismissed: false, calm: true }
describe('invito all’installazione', () => {
  it('compare dalla seconda apertura, se ha senso proporlo e nessun’altra schermata è aperta', () => {
    expect(shouldShowInstallBanner(base)).toBe(true)
    expect(shouldShowInstallBanner({ ...base, visits: 5 })).toBe(true)
  })
  it('non compare alla prima apertura (c’è già il tour), se chiuso, se c’è altro aperto o se non ha senso', () => {
    expect(shouldShowInstallBanner({ ...base, visits: 1 })).toBe(false)
    expect(shouldShowInstallBanner({ ...base, dismissed: true })).toBe(false)
    expect(shouldShowInstallBanner({ ...base, calm: false })).toBe(false)
    expect(shouldShowInstallBanner({ ...base, offer: false })).toBe(false)
  })
  it('su un computer senza invito del browser (e non installata) non si propone nulla', () => {
    expect(installState().offer).toBe(false) // in Node: piattaforma «other», nessun beforeinstallprompt
  })
})

import { guideSteps, shouldShowInstallGuide } from './installGuide'
describe('guida «salva l’app sulla Home»', () => {
  const base = { platform: 'ios' as const, standalone: false, done: false }
  it('compare su iPhone/iPad e Android, una volta sola', () => {
    expect(shouldShowInstallGuide(base)).toBe(true)
    expect(shouldShowInstallGuide({ ...base, platform: 'android' })).toBe(true)
    expect(shouldShowInstallGuide({ ...base, done: true })).toBe(false)
  })
  it('non compare sul computer né se l’app è già sulla Home', () => {
    expect(shouldShowInstallGuide({ ...base, platform: 'other' })).toBe(false)
    expect(shouldShowInstallGuide({ ...base, standalone: true })).toBe(false)
  })
  it('ogni dispositivo ha quattro passi', () => {
    expect(guideSteps('ios')).toHaveLength(4)
    expect(guideSteps('android')).toHaveLength(4)
  })
})
