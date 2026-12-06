import { Link } from 'react-router-dom'
import Logo from './Logo'
import styles from './Header.module.css'

function Header() {
  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })

  return (
    <header className={styles.header}>
      <Link to="/" aria-label="Go to dashboard">
        <Logo compact />
      </Link>

      <span className={styles.date}>{today}</span>
    </header>
  )
}

export default Header