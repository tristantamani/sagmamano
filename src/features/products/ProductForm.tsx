import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  centavosToPesoInput,
  formatCentavos,
  MAX_SELLING_PRICE_CENTAVOS,
  parsePesoInput,
} from '../../lib/money'
import { ProductDetails } from './ProductDetails'
import type { Product, ProductInput } from './productQueries'
import styles from './ProductForm.module.css'

type ProductFormProps = {
  product: Product | null
  isSaving: boolean
  disabled: boolean
  onSubmit: (input: ProductInput) => void
  onCancel: () => void
}

type FormErrors = {
  name?: string
  price?: string
}

export function ProductForm({
  product,
  isSaving,
  disabled,
  onSubmit,
  onCancel,
}: ProductFormProps) {
  const [name, setName] = useState(product?.name ?? '')
  const [price, setPrice] = useState(
    product ? centavosToPesoInput(product.selling_price_centavos) : '',
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const formRef = useRef<HTMLFormElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    formRef.current?.scrollIntoView?.({ block: 'start' })
    nameInputRef.current?.focus({ preventScroll: true })
  }, [])

  const title = product ? 'Edit product' : 'Add product'
  const submitLabel = product ? 'Save changes' : 'Save product'

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    const nextErrors: FormErrors = {}

    if (!trimmedName) {
      nextErrors.name = 'Enter a product name.'
    } else if (trimmedName.length > 100) {
      nextErrors.name = 'Use 100 characters or fewer.'
    }

    const parsedPrice = parsePesoInput(price)

    if (!parsedPrice.ok) {
      nextErrors.price = parsedPrice.message
    }

    if (nextErrors.name || nextErrors.price || !parsedPrice.ok) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    onSubmit({
      name: trimmedName,
      sellingPriceCentavos: parsedPrice.centavos,
    })
  }

  return (
    <form
      ref={formRef}
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className={styles.headingRow}>
        <h2 className={styles.heading}>{title}</h2>
        <button
          type="button"
          className={styles.cancelLink}
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancel
        </button>
      </div>

      <div className={styles.field}>
        <label htmlFor="product-name">Product name</label>
        <input
          ref={nameInputRef}
          id="product-name"
          name="name"
          type="text"
          value={name}
          maxLength={100}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'product-name-error' : undefined}
          disabled={disabled || isSaving}
        />
        {errors.name ? (
          <p id="product-name-error" className={styles.error}>
            {errors.name}
          </p>
        ) : null}
      </div>

      <div className={styles.field}>
        <label htmlFor="product-price">Selling price (₱)</label>
        <input
          id="product-price"
          name="sellingPrice"
          type="text"
          inputMode="decimal"
          value={price}
          placeholder="0.00"
          autoComplete="off"
          onChange={(event) => setPrice(event.target.value)}
          aria-invalid={errors.price ? true : undefined}
          aria-describedby={
            errors.price
              ? 'product-price-error product-price-hint'
              : 'product-price-hint'
          }
          disabled={disabled || isSaving}
        />
        <p id="product-price-hint" className={styles.hint}>
          Enter pesos, for example 25.50. Saved as whole centavos. Maximum{' '}
          {formatCentavos(MAX_SELLING_PRICE_CENTAVOS)}.
        </p>
        {errors.price ? (
          <p id="product-price-error" className={styles.error}>
            {errors.price}
          </p>
        ) : null}
      </div>

      {product ? (
        <div className={styles.readOnly}>
          <h3 className={styles.readOnlyHeading}>From reviewed receipts</h3>
          <ProductDetails product={product} />
          <p className={styles.hint}>
            Capital, quantity and profit are read-only. They change only when a
            receipt is reviewed.
          </p>
        </div>
      ) : (
        <p className={styles.hint}>
          Capital, quantity and profit are read-only. They appear after a
          receipt is reviewed.
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="submit"
          className={styles.primaryButton}
          disabled={disabled || isSaving}
        >
          {isSaving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
