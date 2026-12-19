import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'
import { validateNewPassword } from '../utils/authValidation'

import styles from './Auth.module.css'

function Register() {
  const { signUp, user, loading } = useAuth()

  const [firstName, setFirstName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!firstName.trim()) {
      setError('Please enter your first name.')
      return
    }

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
      const { error } = await signUp(
        email.trim(),
        password,
        firstName.trim()
      )

      if (error) throw error

      setSuccess(true)
    } catch (error) {
      setError(
        error.message || 'Unable to create your account.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  return (
    <AuthLayout
      title={success ? 'Check your inbox' : 'Create an account'}
    >
      {success ? (
        <>
          <div className={styles.success} role="status">
            If your registration was successful, you'll
            receive a confirmation email. Follow the link
            in the email to verify your account.
          </div>

          <p className={styles.footer}>
            <Link to="/login">Back to login</Link>
          </p>
        </>
      ) : (
        <>
          <form
            className={styles.form}
            onSubmit={handleSubmit}
          >
            {error && (
              <div className={styles.error} role="alert">
                {error}
              </div>
            )}

            <div className={styles.field}>
              <label htmlFor="firstName">First name</label>

              <input
                id="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="Enter your first name"
                value={firstName}
                onChange={event =>
                  setFirstName(event.target.value)
                }
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="email">Email address</label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={email}
                onChange={event =>
                  setEmail(event.target.value)
                }
                required
              />
            </div>

            <PasswordField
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
              disabled={submitting || loading}
            >
              {submitting
                ? 'Creating account...'
                : 'Create account'}
            </button>
          </form>

          <p className={styles.footer}>
            Already have an account?{' '}
            <Link to="/login">Log in</Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}

export default Register