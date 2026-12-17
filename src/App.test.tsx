import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { describe, expect, test, vi } from 'vitest'
import { AppRoutes } from './App'

vi.mock('./features/products/productQueries', () => ({
  listProducts: vi.fn().mockResolvedValue([]),
  addProduct: vi.fn(),
  updateProduct: vi.fn(),
  softDeleteProduct: vi.fn(),
}))

function LocationDisplay() {
  const location = useLocation()

  return <div data-testid="location">{location.pathname}</div>
}

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
      <LocationDisplay />
    </MemoryRouter>,
  )
}

describe('app shell', () => {
  test('redirects / to /products', async () => {
    renderApp('/')

    expect(
      await screen.findByRole('heading', { name: 'Products' }),
    ).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe('/products')
  })

  test('navigates between pages and marks the current page', async () => {
    renderApp('/products')

    expect(
      screen
        .getByRole('link', { name: 'Products' })
        .getAttribute('aria-current'),
    ).toBe('page')
    expect(
      screen
        .getByRole('link', { name: 'Receipts' })
        .getAttribute('aria-current'),
    ).toBeNull()

    fireEvent.click(screen.getByRole('link', { name: 'Receipts' }))

    expect(
      await screen.findByRole('heading', { name: 'Receipts' }),
    ).toBeTruthy()
    expect(screen.getByTestId('location').textContent).toBe('/receipts')
    expect(
      screen
        .getByRole('link', { name: 'Receipts' })
        .getAttribute('aria-current'),
    ).toBe('page')
    expect(
      screen
        .getByRole('link', { name: 'Products' })
        .getAttribute('aria-current'),
    ).toBeNull()
  })

  test('shows the not-found page for unknown routes', async () => {
    renderApp('/missing')

    expect(
      await screen.findByRole('heading', { name: 'Page not found' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Go to products' }).getAttribute('href'),
    ).toBe('/products')
  })
})
