import { describe, expect, test } from 'vitest'
import { centavosToPesoInput, formatCentavos, parsePesoInput } from './money'

describe('parsePesoInput', () => {
  test('converts whole pesos to centavos', () => {
    expect(parsePesoInput('25')).toEqual({ ok: true, centavos: 2500 })
  })

  test('converts one or two decimal places', () => {
    expect(parsePesoInput('25.5')).toEqual({ ok: true, centavos: 2550 })
    expect(parsePesoInput('25.50')).toEqual({ ok: true, centavos: 2550 })
  })

  test('accepts thousands separators and surrounding spaces', () => {
    expect(parsePesoInput(' 1,234.56 ')).toEqual({
      ok: true,
      centavos: 123456,
    })
  })

  test('accepts zero and the maximum selling price', () => {
    expect(parsePesoInput('0')).toEqual({ ok: true, centavos: 0 })
    expect(parsePesoInput('100000.00')).toEqual({
      ok: true,
      centavos: 10_000_000,
    })
  })

  test('rejects empty, negative, malformed and too-large values', () => {
    for (const input of ['', '   ', '-1', '1.234', 'abc', '100000.01']) {
      expect(parsePesoInput(input).ok).toBe(false)
    }
  })
})

describe('formatCentavos', () => {
  test('formats centavos as pesos', () => {
    expect(formatCentavos(2550)).toBe('₱25.50')
    expect(formatCentavos(0)).toBe('₱0.00')
    expect(formatCentavos(10_000_000)).toBe('₱100,000.00')
  })

  test('formats negative values and rounds fractional centavos', () => {
    expect(formatCentavos(-505)).toBe('-₱5.05')
    expect(formatCentavos(100.4)).toBe('₱1.00')
    expect(formatCentavos(100.5)).toBe('₱1.01')
  })
})

describe('centavosToPesoInput', () => {
  test('formats an editable peso value without a currency symbol', () => {
    expect(centavosToPesoInput(2550)).toBe('25.50')
    expect(centavosToPesoInput(0)).toBe('0.00')
    expect(centavosToPesoInput(123456)).toBe('1234.56')
  })
})
