import { formatCentavos } from '../../lib/money'
import { getCapitalPerPiece, getProfitPerPiece } from './productCalculations'
import type { Product } from './productQueries'
import styles from './ProductDetails.module.css'

type ProductDetailsProps = {
  product: Product
}

export function ProductDetails({ product }: ProductDetailsProps) {
  const capitalPerPiece = getCapitalPerPiece(product)
  const profitPerPiece = getProfitPerPiece(product)

  return (
    <dl className={styles.details}>
      <div className={styles.item}>
        <dt>Capital</dt>
        <dd>
          {product.capital_centavos === null
            ? '—'
            : formatCentavos(product.capital_centavos)}
        </dd>
      </div>
      <div className={styles.item}>
        <dt>Quantity</dt>
        <dd>{product.quantity === null ? '—' : product.quantity}</dd>
      </div>
      <div className={styles.item}>
        <dt>Capital / piece</dt>
        <dd>
          {capitalPerPiece === null ? '—' : formatCentavos(capitalPerPiece)}
        </dd>
      </div>
      <div className={styles.item}>
        <dt>Profit / piece</dt>
        <dd
          className={
            profitPerPiece !== null && profitPerPiece < 0
              ? styles.loss
              : undefined
          }
        >
          {profitPerPiece === null ? '—' : formatCentavos(profitPerPiece)}
        </dd>
      </div>
    </dl>
  )
}
