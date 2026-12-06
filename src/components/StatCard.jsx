import styles from './StatCard.module.css'

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  variant = 'white'
}) {
  return (
    <article className={`${styles.card} ${styles[variant]}`}>
      <div className={styles.header}>
        <h2>{title}</h2>
        {Icon && <Icon size={22} aria-hidden="true" />}
      </div>

      <div className={styles.value}>{value}</div>

      {description && (
        <p className={styles.description}>
          {description}
        </p>
      )}
    </article>
  )
}

export default StatCard