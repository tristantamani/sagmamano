import { EmptyState } from '../../components/EmptyState'
import styles from './ProductsPage.module.css'

export function ProductsPage() {
  return (
    <section className={styles.page} aria-labelledby="products-heading">
      <h1 id="products-heading" className={styles.heading}>
        Products
      </h1>
      <EmptyState
        title="No products yet"
        description="Products and their selling prices will appear here."
      />
    </section>
  )
}
