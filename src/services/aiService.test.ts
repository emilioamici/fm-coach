import { describe, expect, it } from 'vitest'
import { isXlsx, sheetsToCsv } from './aiService'

describe('Excel → testo per l’AI', () => {
  it('riconosce solo i file .xlsx', () => {
    expect(isXlsx({ name: 'Piano.XLSX' })).toBe(true)
    expect(isXlsx({ name: 'piano.xls' })).toBe(false)
    expect(isXlsx({ name: 'piano.csv' })).toBe(false)
  })
  it('un blocco CSV con «;» per foglio, saltando le righe vuote e quotando i caratteri speciali', () => {
    const out = sheetsToCsv([
      { sheet: 'Lunedì', data: [['Esercizio', 'Serie'], [null, null], ['Squat; pesante', 4], ['Nota "x"', new Date('2026-03-02T00:00:00Z')]] },
      { sheet: 'Vuoto', data: [[null, '']] },
      { sheet: 'Martedì', data: [['Corsa', '30\'']] },
    ])
    expect(out).toBe('## Lunedì\nEsercizio;Serie\n"Squat; pesante";4\n"Nota ""x""";2026-03-02\n\n## Martedì\nCorsa;30\'')
  })
})
