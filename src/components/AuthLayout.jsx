import styles from '../pages/Auth.module.css'

function AuthLayout({ title, children }) {
  return (
    <main className={styles.authPage}>
      <div className={styles.brand}>
        <span className={styles.mostly}>mostly</span>

        <div className={styles.logo}>
          healthy<span>(ish)</span>
        </div>

        <p className={styles.tagline}>
          eat some stuff.
          <br />
          do a bit of walking.
        </p>
      </div>

      <section className={styles.card}>
        <h1>{title}</h1>

        {children}
      </section>
    </main>
  )
}

export default AuthLayout