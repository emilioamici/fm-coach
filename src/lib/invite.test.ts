import { describe, expect, it } from 'vitest'
import { parseFileId } from './invite'

describe('parseFileId', () => {
  const id = '1AbC_dEf-GhIjKlMnOpQrStUv'
  it('accetta l’ID e i link di Drive', () => {
    expect(parseFileId(id)).toBe(id)
    expect(parseFileId(`https://drive.google.com/file/d/${id}/view?usp=sharing`)).toBe(id)
    expect(parseFileId(`https://drive.google.com/open?id=${id}`)).toBe(id)
  })
  it('rifiuta testo non valido', () => {
    expect(parseFileId('')).toBeNull()
    expect(parseFileId('ciao')).toBeNull()
    expect(parseFileId('due parole')).toBeNull()
  })
})
