import { Link, NavLink, Outlet } from 'react-router'
import { RouteErrorBoundary } from './RouteErrorBoundary'
import styles from './AppLayout.module.css'

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
}

export function AppLayout() {
  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#main-content">
        Skip to content
      </a>

      <header className={styles.header}>
        <Link className={styles.brand} to="/products">
          Sagmamano
        </Link>

        <nav className={styles.nav} aria-label="Main">
          <NavLink className={navLinkClassName} to="/products">
            Products
          </NavLink>
          <NavLink className={navLinkClassName} to="/receipts">
            Receipts
          </NavLink>
        </nav>
      </header>

      <main id="main-content" className={styles.main}>
        <RouteErrorBoundary>
          <Outlet />
        </RouteErrorBoundary>
      </main>
    </div>
  )
}
