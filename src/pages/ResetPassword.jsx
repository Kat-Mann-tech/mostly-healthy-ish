import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import { validateNewPassword } from '../utils/authValidation'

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

    const passwordError = validateNewPassword(
      password,
      confirmPassword
    )

    if (passwordError) {
      setError(passwordError)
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
    <AuthLayout
      title={success ? 'Password updated' : 'Reset password'}
    >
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
            <PasswordField
              label="New password"
              value={password}
              onChange={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              minLength={8}
            />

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
    </AuthLayout>
  )
}

export default ResetPassword