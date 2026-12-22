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

import { detectBrowser, guideSteps, shouldShowInstallGuide } from './installGuide'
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
  it('i passi dipendono dal browser: Safari usa il menu della pagina, Chrome ha Condividi in alto', () => {
    const safari = guideSteps('ios', 'safari'), chrome = guideSteps('ios', 'chrome'), other = guideSteps('ios', 'other')
    expect(safari.map((x) => x.hint)).toContain('safari-menu')
    expect(safari.map((x) => x.title).join(' ')).not.toMatch(/Tocca Condividi/)
    expect(chrome[0].hint).toBe('chrome-share')
    expect(other[0].title).toMatch(/Safari/)
    expect(guideSteps('android', 'chrome').length).toBeGreaterThanOrEqual(3)
    expect(guideSteps('android', 'other')[0].title).toMatch(/Chrome/)
  })
  it('riconosce il browser dallo user agent', () => {
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
    expect(detectBrowser(IOS + ' Version/18.1 Mobile/15E148 Safari/604.1', 'ios')).toBe('safari')
    expect(detectBrowser(IOS + ' CriOS/130.0 Mobile/15E148 Safari/604.1', 'ios')).toBe('chrome')
    expect(detectBrowser(IOS + ' FxiOS/130.0 Mobile/15E148 Safari/605.1.15', 'ios')).toBe('other')
    expect(detectBrowser(IOS + ' Mobile/15E148 Instagram 350.0', 'ios')).toBe('other')
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36', 'android')).toBe('chrome')
    expect(detectBrowser('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 SamsungBrowser/24.0 Chrome/117.0 Mobile Safari/537.36', 'android')).toBe('other')
  })
})

import { shouldAskNotifications } from './notifyPrompt'
describe('richiesta notifiche dopo l’accesso', () => {
  const base = { supported: true, serverPush: true, permission: 'default' as const, asked: false }
  it('si chiede solo se supportate, col server attivo, permesso non ancora deciso e mai chiesto', () => {
    expect(shouldAskNotifications(base)).toBe(true)
    expect(shouldAskNotifications({ ...base, permission: 'granted' })).toBe(false) // già attive
    expect(shouldAskNotifications({ ...base, permission: 'denied' })).toBe(false)
    expect(shouldAskNotifications({ ...base, asked: true })).toBe(false)
    expect(shouldAskNotifications({ ...base, supported: false })).toBe(false) // es. iPhone fuori dall’app sulla Home
    expect(shouldAskNotifications({ ...base, serverPush: false })).toBe(false)
  })
  it('l’ultimo passo della guida è sempre «vai nella Home»', () => {
    for (const p of ['ios', 'android'] as const) expect(guideSteps(p).at(-1)?.icon).toBe('home')
  })
})
