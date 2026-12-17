export const MAX_SELLING_PRICE_CENTAVOS = 10_000_000

export type PesoParseResult =
  { ok: true; centavos: number } | { ok: false; message: string }

function groupThousands(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function parsePesoInput(input: string): PesoParseResult {
  const normalized = input.trim().replace(/,/g, '')

  if (!normalized) {
    return { ok: false, message: 'Enter a selling price.' }
  }

  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) {
    return {
      ok: false,
      message: 'Use numbers only, with up to 2 decimal places.',
    }
  }

  const [whole, fraction = ''] = normalized.split('.')
  const centavos = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))

  if (!Number.isSafeInteger(centavos)) {
    return { ok: false, message: 'Enter a valid selling price.' }
  }

  if (centavos > MAX_SELLING_PRICE_CENTAVOS) {
    return { ok: false, message: 'Selling price must be ₱100,000.00 or less.' }
  }

  return { ok: true, centavos }
}

export function formatCentavos(centavos: number): string {
  const rounded = Math.round(centavos)
  const sign = rounded < 0 ? '-' : ''
  const absolute = Math.abs(rounded)
  const pesos = Math.floor(absolute / 100)
  const cents = absolute % 100

  return `${sign}₱${groupThousands(pesos)}.${String(cents).padStart(2, '0')}`
}

export function centavosToPesoInput(centavos: number): string {
  const pesos = Math.floor(centavos / 100)
  const cents = centavos % 100

  return `${pesos}.${String(cents).padStart(2, '0')}`
}
