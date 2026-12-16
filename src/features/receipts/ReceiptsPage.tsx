import { EmptyState } from '../../components/EmptyState'
import styles from './ReceiptsPage.module.css'

export function ReceiptsPage() {
  return (
    <section className={styles.page} aria-labelledby="receipts-heading">
      <h1 id="receipts-heading" className={styles.heading}>
        Receipts
      </h1>
      <EmptyState
        title="No receipts yet"
        description="Submitted receipts and their review status will appear here."
      />
    </section>
  )
}
