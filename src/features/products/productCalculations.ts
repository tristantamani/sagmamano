import type { Product } from './productQueries'

type CostFields = Pick<Product, 'capital_centavos' | 'quantity'>

type ProfitFields = CostFields & Pick<Product, 'selling_price_centavos'>

export function getCapitalPerPiece(product: CostFields): number | null {
  const { capital_centavos: capitalCentavos, quantity } = product

  if (capitalCentavos === null || quantity === null || quantity <= 0) {
    return null
  }

  return capitalCentavos / quantity
}

export function getProfitPerPiece(product: ProfitFields): number | null {
  const capitalPerPiece = getCapitalPerPiece(product)

  if (capitalPerPiece === null) {
    return null
  }

  return product.selling_price_centavos - capitalPerPiece
}

export function filterProducts(products: Product[], search: string): Product[] {
  const term = search.trim().toLocaleLowerCase()

  if (!term) {
    return products
  }

  return products.filter((product) =>
    product.name.toLocaleLowerCase().includes(term),
  )
}

export function sortProductsByName(products: Product[]): Product[] {
  return [...products].sort((first, second) =>
    first.name.localeCompare(second.name, 'en', { sensitivity: 'base' }),
  )
}
