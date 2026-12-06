import styles from './CalorieRing.module.css'

function CalorieRing({ consumed, target }) {
  const radius = 70
  const circumference = 2 * Math.PI * radius

  const progress = target > 0
    ? Math.min(1, Math.max(0, consumed / target))
    : 0

  const offset = circumference * (1 - progress)
  const remaining = target - consumed

  return (
    <article className={styles.card}>
      <h2>Daily calories</h2>

      <div className={styles.ringContainer}>
        <svg
          viewBox="0 0 180 180"
          className={styles.ring}
          aria-hidden="true"
        >
          <circle
            cx="90"
            cy="90"
            r={radius}
            className={styles.track}
          />

          <circle
            cx="90"
            cy="90"
            r={radius}
            className={styles.progress}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform="rotate(-90 90 90)"
          />
        </svg>

        <div className={styles.ringText}>
          <strong>{consumed.toLocaleString('en-GB')}</strong>
          <span>of {target.toLocaleString('en-GB')} kcal</span>
        </div>
      </div>

      <p className={styles.remaining}>
        {Math.abs(remaining).toLocaleString('en-GB')} kcal
        {remaining >= 0 ? ' remaining' : ' over target'}
      </p>
    </article>
  )
}

export default CalorieRing