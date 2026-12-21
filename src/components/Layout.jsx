import { Suspense } from 'react'
import { Outlet, Link } from 'react-router-dom'

import Header from './Header'
import Navigation from './Navigation'
import Logo from './Logo'
import PageLoader from './PageLoader'

import styles from './Layout.module.css'

function Layout() {
  return (
    <div className={styles.layout}>
      <Header />

      <aside className={styles.sidebar}>
        <div className={styles.sidebarBrand}>
          <Link to="/" aria-label="Go to dashboard">
            <Logo compact />
          </Link>
        </div>

        <Navigation />

        <div className={styles.sidebarFooter}>
          <p>eat some stuff.</p>
          <p>do a bit of walking.</p>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.content}>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}

export default Layout