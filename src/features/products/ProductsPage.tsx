import { useEffect, useState } from 'react'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { useOnlineStatus } from '../../lib/useOnlineStatus'
import { ProductCard } from './ProductCard'
import { ProductForm } from './ProductForm'
import { filterProducts, sortProductsByName } from './productCalculations'
import {
  addProduct,
  listProducts,
  softDeleteProduct,
  updateProduct,
  type Product,
  type ProductInput,
} from './productQueries'
import styles from './ProductsPage.module.css'

type FormMode = 'closed' | 'add' | 'edit'

type Notice =
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string }
  | { kind: 'stale'; message: string }

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [search, setSearch] = useState('')
  const [formMode, setFormMode] = useState<FormMode>('closed')
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const isOnline = useOnlineStatus()

  useEffect(() => {
    let cancelled = false

    if (!isOnline) {
      return () => {
        cancelled = true
      }
    }

    async function load() {
      setStatus('loading')

      try {
        const loadedProducts = await listProducts()

        if (!cancelled) {
          setProducts(loadedProducts)
          setStatus('ready')
        }
      } catch (error) {
        console.error('Could not load products', error)

        if (!cancelled) {
          setStatus('error')
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [isOnline, refreshKey])

  const visibleProducts = filterProducts(products, search)
  const visibleStatus = !isOnline && status === 'loading' ? 'ready' : status

  function closeForm() {
    setFormMode('closed')
    setEditingProduct(null)
  }

  function handleRefresh() {
    setNotice(null)
    closeForm()
    setRefreshKey((key) => key + 1)
  }

  function handleAdd() {
    setNotice(null)
    setEditingProduct(null)
    setFormMode('add')
  }

  function handleEdit(product: Product) {
    setNotice(null)
    setEditingProduct(product)
    setFormMode('edit')
  }

  async function handleSubmit(input: ProductInput) {
    if (!isOnline) {
      setNotice({
        kind: 'error',
        message: 'You are offline. Reconnect before saving changes.',
      })
      return
    }

    setIsSaving(true)
    setNotice(null)

    try {
      if (formMode === 'edit' && editingProduct) {
        const result = await updateProduct(
          editingProduct.id,
          input,
          editingProduct.updated_at,
        )

        if (result.status === 'stale') {
          setNotice({
            kind: 'stale',
            message:
              'This product changed since you opened it. Refresh the list before saving again.',
          })
          return
        }

        setProducts((current) =>
          sortProductsByName(
            current.map((product) =>
              product.id === result.product.id ? result.product : product,
            ),
          ),
        )
        setNotice({ kind: 'success', message: 'Product updated.' })
      } else {
        const addedProduct = await addProduct(input)
        setProducts((current) => sortProductsByName([...current, addedProduct]))
        setNotice({ kind: 'success', message: 'Product added.' })
      }

      closeForm()
    } catch (error) {
      console.error('Could not save product', error)
      setNotice({
        kind: 'error',
        message:
          'Could not save the product. Check your connection and try again.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(product: Product) {
    if (!isOnline) {
      setNotice({
        kind: 'error',
        message: 'You are offline. Reconnect before deleting products.',
      })
      return
    }

    setDeletingId(product.id)
    setNotice(null)

    try {
      const result = await softDeleteProduct(product.id, product.updated_at)

      if (result === 'stale') {
        setNotice({
          kind: 'stale',
          message:
            'This product changed since you loaded it. Refresh the list before deleting again.',
        })
        return
      }

      setProducts((current) => current.filter((item) => item.id !== product.id))
      setNotice({ kind: 'success', message: 'Product deleted.' })
    } catch (error) {
      console.error('Could not delete product', error)
      setNotice({
        kind: 'error',
        message:
          'Could not delete the product. Check your connection and try again.',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const isFormOpen = formMode !== 'closed'

  return (
    <section className={styles.page} aria-labelledby="products-heading">
      <div className={styles.headerRow}>
        <h1 id="products-heading" className={styles.heading}>
          Products
        </h1>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={handleAdd}
          disabled={!isOnline || isFormOpen}
        >
          Add product
        </button>
      </div>

      {!isOnline ? (
        <div className={styles.offline} role="status">
          <strong>You are offline.</strong> Showing the last loaded products.
          Changes are unavailable until you reconnect.
        </div>
      ) : null}

      {notice ? (
        <div
          className={`${styles.notice} ${
            notice.kind === 'success'
              ? styles.noticeSuccess
              : notice.kind === 'stale'
                ? styles.noticeStale
                : styles.noticeError
          }`}
          role={notice.kind === 'success' ? 'status' : 'alert'}
          aria-atomic="true"
        >
          <p>{notice.message}</p>
          <div className={styles.noticeActions}>
            {notice.kind === 'stale' ? (
              <button
                type="button"
                className={styles.noticeButton}
                onClick={handleRefresh}
              >
                Refresh list
              </button>
            ) : null}
            <button
              type="button"
              className={styles.noticeDismiss}
              onClick={() => setNotice(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}

      {isFormOpen ? (
        <ProductForm
          key={editingProduct?.id ?? 'new'}
          product={formMode === 'edit' ? editingProduct : null}
          isSaving={isSaving}
          disabled={!isOnline}
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      ) : null}

      <div className={styles.search}>
        <label htmlFor="product-search">Search products</label>
        <input
          id="product-search"
          type="search"
          value={search}
          placeholder="Search by name"
          autoComplete="off"
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {visibleStatus === 'loading' ? (
        <LoadingState label="Loading products…" />
      ) : null}

      {visibleStatus === 'error' ? (
        <ErrorState
          title="Could not load products"
          description="Check your connection and try again."
          action={
            <button type="button" onClick={handleRefresh}>
              Try again
            </button>
          }
        />
      ) : null}

      {visibleStatus === 'ready' && products.length === 0 ? (
        <EmptyState
          title={isOnline ? 'No products yet' : 'Products unavailable offline'}
          description={
            isOnline
              ? 'Add the first product to start tracking selling prices.'
              : 'Reconnect to load products from the store.'
          }
        />
      ) : null}

      {visibleStatus === 'ready' &&
      products.length > 0 &&
      visibleProducts.length === 0 ? (
        <EmptyState
          title="No matching products"
          description={`No products match “${search.trim()}”.`}
        />
      ) : null}

      {visibleStatus === 'ready' && visibleProducts.length > 0 ? (
        <>
          <p className={styles.resultCount} aria-live="polite">
            {visibleProducts.length}{' '}
            {visibleProducts.length === 1 ? 'product' : 'products'}
          </p>
          <ul className={styles.list}>
            {visibleProducts.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  isDeleting={deletingId === product.id}
                  disabled={!isOnline}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  )
}
