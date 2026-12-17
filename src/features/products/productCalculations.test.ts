import { describe, expect, test } from 'vitest'
import {
  filterProducts,
  getCapitalPerPiece,
  getProfitPerPiece,
  sortProductsByName,
} from './productCalculations'
import type { Product } from './productQueries'

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'product-1',
    name: 'Rice',
    selling_price_centavos: 2500,
    capital_centavos: null,
    quantity: null,
    created_at: '2026-12-17T00:00:00+00:00',
    updated_at: '2026-12-17T00:00:00+00:00',
    deleted_at: null,
    ...overrides,
  }
}

describe('getCapitalPerPiece', () => {
  test('divides capital by quantity', () => {
    expect(getCapitalPerPiece({ capital_centavos: 10_000, quantity: 20 })).toBe(
      500,
    )
  })

  test('returns null when cost data is missing or invalid', () => {
    expect(
      getCapitalPerPiece({ capital_centavos: null, quantity: 20 }),
    ).toBeNull()
    expect(
      getCapitalPerPiece({ capital_centavos: 10_000, quantity: null }),
    ).toBeNull()
    expect(
      getCapitalPerPiece({ capital_centavos: 10_000, quantity: 0 }),
    ).toBeNull()
  })
})

describe('getProfitPerPiece', () => {
  test('subtracts capital per piece from the selling price', () => {
    expect(
      getProfitPerPiece({
        selling_price_centavos: 2500,
        capital_centavos: 10_000,
        quantity: 20,
      }),
    ).toBe(2000)
  })

  test('returns null without cost data', () => {
    expect(
      getProfitPerPiece({
        selling_price_centavos: 2500,
        capital_centavos: null,
        quantity: null,
      }),
    ).toBeNull()
  })
})

describe('filterProducts', () => {
  test('matches names case-insensitively and ignores surrounding spaces', () => {
    const products = [
      makeProduct({ id: '1', name: 'Rice' }),
      makeProduct({ id: '2', name: 'Laundry Soap' }),
    ]

    expect(filterProducts(products, '  soap ')).toEqual([products[1]])
    expect(filterProducts(products, '')).toEqual(products)
  })
})

describe('sortProductsByName', () => {
  test('sorts a copy of the list by name', () => {
    const products = [
      makeProduct({ id: '1', name: 'Soap' }),
      makeProduct({ id: '2', name: 'rice' }),
    ]

    expect(sortProductsByName(products).map((product) => product.name)).toEqual(
      ['rice', 'Soap'],
    )
    expect(products.map((product) => product.name)).toEqual(['Soap', 'rice'])
  })
})
