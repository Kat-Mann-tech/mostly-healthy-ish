import { Eye, EyeOff } from 'lucide-react'

import styles from '../pages/Auth.module.css'

function PasswordField({
  id = 'password',
  label = 'Password',
  value,
  onChange,
  showPassword,
  setShowPassword,
  autoComplete = 'new-password',
  placeholder = 'At least 8 characters',
  minLength
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>

      <div className={styles.passwordWrapper}>
        <input
          id={id}
          type={showPassword ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={event =>
            onChange(event.target.value)
          }
          minLength={minLength}
          required
        />

        <button
          type="button"
          className={styles.passwordToggle}
          onClick={() =>
            setShowPassword(previous => !previous)
          }
          aria-label={
            showPassword
              ? 'Hide password'
              : 'Show password'
          }
        >
          {showPassword
            ? <EyeOff size={19} />
            : <Eye size={19} />
          }
        </button>
      </div>
    </div>
  )
}

export default PasswordField