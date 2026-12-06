import styles from './ProgressBar.module.css'

function ProgressBar({
  label,
  value,
  target,
  unit = 'g',
  color = 'var(--color-forest)'
}) {
  const percentage = target > 0
    ? Math.min(100, Math.max(0, (value / target) * 100))
    : 0

  return (
    <div className={styles.container}>
      <div className={styles.labels}>
        <span>{label}</span>
        <span>{value} / {target}{unit}</span>
      </div>

      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percentage)}
        aria-valuetext={`${value} of ${target} ${unit}`}
      >
        <div
          className={styles.fill}
          style={{
            width: `${percentage}%`,
            backgroundColor: color
          }}
        />
      </div>
    </div>
  )
}

export default ProgressBar