import { beforeEach, describe, expect, it, vi } from 'vitest'

// token valido in sessionStorage (stub minimale: i test girano senza DOM)
const store = new Map<string, string>()
vi.stubGlobal('sessionStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined })

const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200 })
const META = { id: 'f1', name: 'x.json', version: '1', modifiedTime: '2026-01-01T00:00:00Z', ownedByMe: true, capabilities: { canEdit: true } }

describe('cartella unica _fmcoach-DB', () => {
  beforeEach(() => { vi.resetModules(); store.set('trainer:token', JSON.stringify({ token: 't', exp: Date.now() + 3_600_000 })) })

  it('crea _fmcoach-DB nella radice e ci mette sia atleti sia registro, senza sottocartelle', async () => {
    let created = ''
    const uploads: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      if (url.includes('/files?q=')) return json({ files: created ? [{ id: created }] : [] })
      if (url.includes('/files?fields=id')) { created = 'cartella1'; return json({ id: created }) }
      if (url.includes('uploadType=multipart')) uploads.push(init?.body as string)
      return json(META)
    }))
    const d = await import('./googleDriveService')
    await d.createFile('a.json', { a: 1 }, 'athlete')
    await d.createFile('r.json', {}, 'registry')
    expect(uploads).toHaveLength(2)
    for (const u of uploads) expect(u).toContain('"parents":["cartella1"]')
  })

  it('più creazioni ravvicinate non duplicano la cartella', async () => {
    let creations = 0
    let created = ''
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('/files?q=')) { await Promise.resolve(); return json({ files: created ? [{ id: created }] : [] }) }
      if (url.includes('/files?fields=id')) { creations++; created = 'c1'; return json({ id: 'c1' }) }
      return json(META)
    }))
    const d = await import('./googleDriveService')
    await Promise.all([d.createFile('a.json', {}, 'athlete'), d.createFile('b.json', {}, 'athlete'), d.createFile('r.json', {}, 'registry')])
    expect(creations).toBe(1)
  })

  it('se due dispositivi creano insieme la cartella vince la più vecchia e l\'altra va nel cestino', async () => {
    const calls: { url: string; method?: string; body?: string }[] = []
    let listing = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method, body: init?.body as string | undefined })
      if (url.includes('/files?q=') && url.includes('in%20parents') && decodeURIComponent(url).includes("'mia' in parents")) return json({ files: [] })
      if (url.includes('/files?q=')) return json({ files: listing++ === 0 ? [] : [{ id: 'vecchia' }, { id: 'mia' }] })
      if (url.includes('/files?fields=id')) return json({ id: 'mia' })
      return json(META)
    }))
    const d = await import('./googleDriveService')
    expect(await d.ensureDbFolder()).toBe('vecchia')
    const trash = calls.find((c) => c.method === 'PATCH' && c.body?.includes('trashed'))!
    expect(trash.url).toContain('/files/mia')
    expect(trash.body).toContain('"trashed":true')
  })

  it('la cartella perdente con dentro file non va nel cestino: i file passano prima a quella vincente', async () => {
    const calls: { url: string; method?: string; body?: string }[] = []
    let listing = 0
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: decodeURIComponent(url), method: init?.method, body: init?.body as string | undefined })
      if (decodeURIComponent(url).includes("'mia' in parents")) return json({ files: [{ id: 'fileAltroDispositivo' }] })
      if (url.includes('/files?q=')) return json({ files: listing++ === 0 ? [] : [{ id: 'vecchia' }, { id: 'mia' }] })
      if (url.includes('/files?fields=id')) return json({ id: 'mia' })
      return json({ id: 'x' })
    }))
    const d = await import('./googleDriveService')
    await d.ensureDbFolder()
    const patches = calls.filter((c) => c.method === 'PATCH')
    expect(patches[0].url).toContain('/files/fileAltroDispositivo?addParents=vecchia&removeParents=mia')
    expect(patches[1].body).toContain('"trashed":true')
    expect(calls.findIndex((c) => c === patches[0])).toBeLessThan(calls.findIndex((c) => c === patches[1]))
  })

  it('il registro si cerca solo dentro _fmcoach-DB, non nelle vecchie cartelle', async () => {
    const urls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(decodeURIComponent(url))
      if (url.includes('trainerteam')) return json({ files: [] })
      return json({ files: [{ id: 'db' }] })
    }))
    const d = await import('./googleDriveService')
    expect(await d.findRegistryFile()).toBeNull()
    expect(urls.some((u) => u.includes("value='registry'") && u.includes("'db' in parents"))).toBe(true)
  })

  it('il piano personale già su Drive si ritrova per nome nella cartella dell’app', async () => {
    const urls: string[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      urls.push(decodeURIComponent(url))
      return json({ files: [url.includes('trainerteam') ? META : { id: 'db' }] })
    }))
    const d = await import('./googleDriveService')
    expect((await d.findPersonalFile())?.id).toBe('f1')
    expect(urls.some((u) => u.includes("name='training-plan-personal.json'") && u.includes("'db' in parents") && u.includes('trashed=false'))).toBe(true)
  })
})
