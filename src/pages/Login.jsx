import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useAuth } from '../hooks/useAuth'
import AuthLayout from '../components/AuthLayout'
import PasswordField from '../components/PasswordField'

import styles from './Auth.module.css'

function Login() {
  const { signIn, user, loading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const { error } = await signIn(
        email.trim(),
        password
      )

      if (error) throw error

      navigate('/', { replace: true })
    } catch (error) {
      setError(
        error.message ||
        'Unable to log in. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  return (
    <AuthLayout title="Welcome back">
      <p className={styles.subtitle}>
        Log in to your account.
      </p>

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
          <label htmlFor="email">
            Email address
          </label>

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
          autoComplete="current-password"
          placeholder="Enter your password"
        />

        <Link
          to="/forgot-password"
          className={styles.forgotPassword}
        >
          Forgot password?
        </Link>

        <button
          type="submit"
          className={styles.submitButton}
          disabled={submitting || loading}
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>

      <p className={styles.footer}>
        Don't have an account?{' '}
        <Link to="/register">Sign up</Link>
      </p>
    </AuthLayout>
  )
}

export default Login