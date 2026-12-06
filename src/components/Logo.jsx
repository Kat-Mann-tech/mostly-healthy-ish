import styles from './Logo.module.css'

function Logo({ showTagline = false, compact = false }) {
  return (
    <div className={`${styles.logo} ${compact ? styles.compact : ''}`}>
      <span className={styles.mostly}>mostly</span>

      <span className={styles.wordmark}>
        healthy<span className={styles.accent}>(ish)</span>
      </span>

      {showTagline && (
        <p className={styles.tagline}>
          eat some stuff.<br />
          do a bit of walking.
        </p>
      )}
    </div>
  )
}

export default Logo