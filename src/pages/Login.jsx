
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'

import { useAuth } from '../context/AuthContext'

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
      const { error } = await signIn(email.trim(), password)

      if (error) throw error

      navigate('/', { replace: true })
    } catch (error) {
      setError(error.message || 'Unable to log in. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && user) {
    return <Navigate to="/" replace />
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
        <h1>Welcome back</h1>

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
            <label htmlFor="email">Email address</label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">Password</label>

            <div className={styles.passwordWrapper}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={event => setPassword(event.target.value)}
                required
              />

              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? 'Hide password' : 'Show password'
                }
              >
                {showPassword
                  ? <EyeOff size={19} />
                  : <Eye size={19} />
                }
              </button>
            </div>
          </div>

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
      </section>
    </main>
  )
}

export default Login
