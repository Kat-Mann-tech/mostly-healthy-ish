import { NavLink } from 'react-router-dom'
import {
  House,
  BookOpen,
  CookingPot,
  ChartNoAxesCombined,
  UserRound
} from 'lucide-react'
import styles from './Navigation.module.css'

const navItems = [
  { label: 'Dashboard', path: '/', icon: House },
  { label: 'Diary', path: '/diary', icon: BookOpen },
  { label: 'Recipes', path: '/recipes', icon: CookingPot },
  { label: 'Statistics', path: '/statistics', icon: ChartNoAxesCombined },
  { label: 'Profile', path: '/profile', icon: UserRound }
]

function Navigation() {
  return (
    <nav className={styles.navigation} aria-label="Main navigation">
      {navItems.map(({ label, path, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          className={({ isActive }) =>
            `${styles.navLink} ${isActive ? styles.active : ''}`
          }
        >
          <Icon size={22} aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default Navigation