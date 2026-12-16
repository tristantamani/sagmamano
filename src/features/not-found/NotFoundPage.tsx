import { Link } from 'react-router'
import styles from './NotFoundPage.module.css'

export function NotFoundPage() {
  return (
    <section className={styles.page} aria-labelledby="not-found-heading">
      <p className={styles.code}>404</p>
      <h1 id="not-found-heading" className={styles.heading}>
        Page not found
      </h1>
      <p className={styles.description}>
        The page you are looking for does not exist.
      </p>
      <Link className={styles.link} to="/products">
        Go to products
      </Link>
    </section>
  )
}
