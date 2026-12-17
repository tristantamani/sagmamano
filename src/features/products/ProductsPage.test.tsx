import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ProductsPage } from './ProductsPage'
import type {
  DeleteProductResult,
  Product,
  ProductInput,
  UpdateProductResult,
} from './productQueries'

const productMocks = vi.hoisted(() => ({
  listProducts: vi.fn<() => Promise<Product[]>>(),
  addProduct: vi.fn<(input: ProductInput) => Promise<Product>>(),
  updateProduct:
    vi.fn<
      (
        id: string,
        input: ProductInput,
        expectedUpdatedAt: string,
      ) => Promise<UpdateProductResult>
    >(),
  softDeleteProduct:
    vi.fn<
      (id: string, expectedUpdatedAt: string) => Promise<DeleteProductResult>
    >(),
}))

vi.mock('./productQueries', () => productMocks)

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

function setOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  productMocks.listProducts.mockResolvedValue([])
  setOnline(true)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ProductsPage', () => {
  test('shows a loading state while products load', () => {
    productMocks.listProducts.mockReturnValue(new Promise<Product[]>(() => {}))

    render(<ProductsPage />)

    expect(screen.getByText('Loading products…')).toBeTruthy()
  })

  test('shows an empty state when there are no products', async () => {
    render(<ProductsPage />)

    expect(await screen.findByText('No products yet')).toBeTruthy()
  })

  test('shows an error state and retries loading', async () => {
    productMocks.listProducts.mockRejectedValueOnce(new Error('network'))

    render(<ProductsPage />)

    expect(await screen.findByText('Could not load products')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('No products yet')).toBeTruthy()
  })

  test('shows an offline message without querying products', async () => {
    setOnline(false)

    render(<ProductsPage />)

    expect(
      await screen.findByText(/Showing the last loaded products/),
    ).toBeTruthy()
    expect(screen.getByText('Products unavailable offline')).toBeTruthy()
    expect(
      screen
        .getByRole('button', { name: 'Add product' })
        .hasAttribute('disabled'),
    ).toBe(true)
    expect(productMocks.listProducts).not.toHaveBeenCalled()
  })

  test('shows read-only cost and profit fields', async () => {
    productMocks.listProducts.mockResolvedValue([
      makeProduct({
        selling_price_centavos: 2500,
        capital_centavos: 10_000,
        quantity: 20,
      }),
    ])

    render(<ProductsPage />)

    expect(await screen.findByRole('heading', { name: 'Rice' })).toBeTruthy()
    expect(screen.getByText('₱100.00')).toBeTruthy()
    expect(screen.getByText('20')).toBeTruthy()
    expect(screen.getByText('₱5.00')).toBeTruthy()
    expect(screen.getByText('₱20.00')).toBeTruthy()
  })

  test('filters the product list by name', async () => {
    productMocks.listProducts.mockResolvedValue([
      makeProduct({ id: 'rice', name: 'Rice' }),
      makeProduct({ id: 'soap', name: 'Laundry Soap' }),
    ])

    render(<ProductsPage />)

    expect(await screen.findByRole('heading', { name: 'Rice' })).toBeTruthy()

    fireEvent.change(screen.getByLabelText('Search products'), {
      target: { value: 'soap' },
    })

    expect(screen.queryByRole('heading', { name: 'Rice' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Laundry Soap' })).toBeTruthy()
  })

  test('adds a product with a price entered in pesos', async () => {
    productMocks.addProduct.mockResolvedValue(
      makeProduct({
        id: 'coffee',
        name: 'Coffee',
        selling_price_centavos: 1250,
      }),
    )

    render(<ProductsPage />)

    await screen.findByText('No products yet')
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }))
    fireEvent.change(screen.getByLabelText('Product name'), {
      target: { value: ' Coffee ' },
    })
    fireEvent.change(screen.getByLabelText('Selling price (₱)'), {
      target: { value: '12.50' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save product' }))

    await waitFor(() => {
      expect(productMocks.addProduct).toHaveBeenCalledWith({
        name: 'Coffee',
        sellingPriceCentavos: 1250,
      })
    })
    expect(await screen.findByText('Product added.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Coffee' })).toBeTruthy()
  })

  test('asks for a refresh when an edit is based on stale data', async () => {
    const product = makeProduct({
      updated_at: '2026-12-17T01:02:03+00:00',
    })
    productMocks.listProducts.mockResolvedValue([product])
    productMocks.updateProduct.mockResolvedValue({ status: 'stale' })

    render(<ProductsPage />)

    await screen.findByRole('heading', { name: 'Rice' })
    fireEvent.click(screen.getByRole('button', { name: 'Edit Rice' }))
    fireEvent.change(screen.getByLabelText('Selling price (₱)'), {
      target: { value: '30' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(productMocks.updateProduct).toHaveBeenCalledWith(
        'product-1',
        { name: 'Rice', sellingPriceCentavos: 3000 },
        product.updated_at,
      )
    })
    expect(
      await screen.findByText(/This product changed since you opened it/),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Refresh list' }))

    await waitFor(() => {
      expect(productMocks.listProducts).toHaveBeenCalledTimes(2)
    })
  })

  test('updates a product when the stored row is unchanged', async () => {
    const product = makeProduct()
    const updatedProduct = makeProduct({
      name: 'Rice (new)',
      selling_price_centavos: 3000,
      updated_at: '2026-12-17T02:00:00+00:00',
    })
    productMocks.listProducts.mockResolvedValue([product])
    productMocks.updateProduct.mockResolvedValue({
      status: 'updated',
      product: updatedProduct,
    })

    render(<ProductsPage />)

    await screen.findByRole('heading', { name: 'Rice' })
    fireEvent.click(screen.getByRole('button', { name: 'Edit Rice' }))
    fireEvent.change(screen.getByLabelText('Product name'), {
      target: { value: 'Rice (new)' },
    })
    fireEvent.change(screen.getByLabelText('Selling price (₱)'), {
      target: { value: '30.00' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByText('Product updated.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Rice (new)' })).toBeTruthy()
  })

  test('confirms before soft deleting a product', async () => {
    const product = makeProduct()
    productMocks.listProducts.mockResolvedValue([product])
    productMocks.softDeleteProduct.mockResolvedValue('deleted')

    render(<ProductsPage />)

    await screen.findByRole('heading', { name: 'Rice' })
    fireEvent.click(screen.getByRole('button', { name: 'Delete Rice' }))

    expect(screen.getByText(/Delete Rice\?/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))

    await waitFor(() => {
      expect(productMocks.softDeleteProduct).toHaveBeenCalledWith(
        'product-1',
        product.updated_at,
      )
    })
    expect(await screen.findByText('Product deleted.')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Rice' })).toBeNull()
  })

  test('scrolls to and focuses the name field when Add or Edit opens', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    productMocks.listProducts.mockResolvedValue([makeProduct()])

    render(<ProductsPage />)

    await screen.findByRole('heading', { name: 'Rice' })
    fireEvent.click(screen.getByRole('button', { name: 'Edit Rice' }))

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
    expect(screen.getByLabelText('Product name')).toBe(document.activeElement)

    scrollIntoView.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }))

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' })
    expect(screen.getByLabelText('Product name')).toBe(document.activeElement)
  })

  test('disables the deleting card and shows Deleting while delete runs', async () => {
    const product = makeProduct()
    let resolveDelete: ((result: DeleteProductResult) => void) | undefined
    productMocks.listProducts.mockResolvedValue([product])
    productMocks.softDeleteProduct.mockReturnValue(
      new Promise<DeleteProductResult>((resolve) => {
        resolveDelete = resolve
      }),
    )

    render(<ProductsPage />)

    await screen.findByRole('heading', { name: 'Rice' })
    fireEvent.click(screen.getByRole('button', { name: 'Delete Rice' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))

    const deletingButton = await screen.findByRole('button', {
      name: 'Deleting…',
    })
    const editButton = screen.getByRole('button', { name: 'Edit' })

    expect(deletingButton.hasAttribute('disabled')).toBe(true)
    expect(editButton.hasAttribute('disabled')).toBe(true)
    expect(screen.getByRole('heading', { name: 'Rice' })).toBeTruthy()

    resolveDelete?.('deleted')

    expect(await screen.findByText('Product deleted.')).toBeTruthy()
  })

  test('validates the product form before saving', async () => {
    render(<ProductsPage />)

    await screen.findByText('No products yet')
    fireEvent.click(screen.getByRole('button', { name: 'Add product' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save product' }))

    expect(screen.getByText('Enter a product name.')).toBeTruthy()
    expect(screen.getByText('Enter a selling price.')).toBeTruthy()
    expect(productMocks.addProduct).not.toHaveBeenCalled()
  })
})
