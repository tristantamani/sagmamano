import { useState } from 'react'
import { formatCentavos } from '../../lib/money'
import { ProductDetails } from './ProductDetails'
import type { Product } from './productQueries'
import styles from './ProductCard.module.css'

type ProductCardProps = {
  product: Product
  isDeleting: boolean
  disabled: boolean
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

export function ProductCard({
  product,
  isDeleting,
  disabled,
  onEdit,
  onDelete,
}: ProductCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const headingId = `product-${product.id}`

  return (
    <article className={styles.card} aria-labelledby={headingId}>
      <div className={styles.summary}>
        <h2 id={headingId} className={styles.name}>
          {product.name}
        </h2>
        <p className={styles.price}>
          {formatCentavos(product.selling_price_centavos)}
        </p>
      </div>

      <ProductDetails product={product} />

      {isDeleting ? (
        <div className={styles.actions}>
          <button type="button" className={styles.secondaryButton} disabled>
            Edit
          </button>
          <button type="button" className={styles.dangerButton} disabled>
            Deleting…
          </button>
        </div>
      ) : confirmingDelete ? (
        <div className={styles.confirm} role="alert">
          <p>Delete {product.name}? It will be hidden from the product list.</p>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.dangerButton}
              onClick={() => {
                setConfirmingDelete(false)
                onDelete(product)
              }}
              disabled={disabled || isDeleting}
            >
              {isDeleting ? 'Deleting…' : 'Yes, delete'}
            </button>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={() => setConfirmingDelete(false)}
              disabled={isDeleting}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => onEdit(product)}
            disabled={disabled}
            aria-label={`Edit ${product.name}`}
          >
            Edit
          </button>
          <button
            type="button"
            className={styles.dangerButton}
            onClick={() => setConfirmingDelete(true)}
            disabled={disabled}
            aria-label={`Delete ${product.name}`}
          >
            Delete
          </button>
        </div>
      )}
    </article>
  )
}
