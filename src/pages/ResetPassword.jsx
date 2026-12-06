
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import styles from './Auth.module.css'

function ResetPassword() {
  const { updatePassword, signOut, user, loading } = useAuth()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await updatePassword(password)

      if (error) throw error

      setSuccess(true)

      const { error: signOutError } = await signOut()

      if (signOutError) {
        setError(
          'Your password was updated, but we could not log you out.'
        )
      }
    } catch (error) {
      setError(
        error.message || 'Unable to update your password.'
      )
    } finally {
      setSubmitting(false)
    }
  }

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

        <h1>
          {success ? 'Password updated' : 'Reset password'}
        </h1>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <p className={styles.subtitle}>
            Checking your session...
          </p>
        ) : success ? (
          <>
            <div className={styles.success} role="status">
              Your password has been updated successfully.
            </div>

            <p className={styles.footer}>
              <Link to="/login">Continue to login</Link>
            </p>
          </>
        ) : !user ? (
          <>
            <div className={styles.error} role="alert">
              Your password reset link is invalid or has expired.
              Please request a new one.
            </div>

            <p className={styles.footer}>
              <Link to="/forgot-password">
                Request a new link
              </Link>
            </p>
          </>
        ) : (
          <>
            <p className={styles.subtitle}>
              Choose a new password for your account.
            </p>

            <form
              className={styles.form}
              onSubmit={handleSubmit}
            >

              <div className={styles.field}>
                <label htmlFor="password">
                  New password
                </label>

                <div className={styles.passwordWrapper}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={event =>
                      setPassword(event.target.value)
                    }
                    minLength={8}
                    required
                  />

                  <button
                    type="button"
                    className={styles.passwordToggle}
                    onClick={() =>
                      setShowPassword(!showPassword)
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

              <div className={styles.field}>
                <label htmlFor="confirmPassword">
                  Confirm password
                </label>

                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChange={event =>
                    setConfirmPassword(event.target.value)
                  }
                  required
                />
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={submitting}
              >
                {submitting
                  ? 'Updating...'
                  : 'Update password'}
              </button>

            </form>
          </>
        )}

      </section>
    </main>
  )
}

export default ResetPassword
