import { describe, expect, it } from 'vitest'
import { nextChrome, type ChromeState } from './scrollChrome'

const run = (tops: number[], max = 1000) => tops.reduce<ChromeState>((s, y) => nextChrome(s, y, max), { compact: false, anchor: 0 })

describe('barra in basso allo scorrimento', () => {
  it('si stringe scendendo e torna intera risalendo', () => {
    expect(run([10, 40]).compact).toBe(true)
    expect(run([10, 40, 200, 190]).compact).toBe(true)
    expect(run([10, 40, 200, 170]).compact).toBe(false)
  })
  it('in cima è sempre intera', () => { expect(run([300, 5]).compact).toBe(false) })
  it('il rimbalzo oltre il fondo non la riapre', () => { expect(run([500, 1060, 1000], 1000).compact).toBe(true) })
})
