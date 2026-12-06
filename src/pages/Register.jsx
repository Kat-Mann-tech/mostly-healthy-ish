
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'

import { useAuth } from '../context/AuthContext'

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
      const { error } = await signUp(
        email.trim(),
        password,
        firstName.trim()
      )

      if (error) throw error

      setSuccess(true)
    } catch (error) {
      setError(error.message || 'Unable to create your account.')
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

        <h1>{success ? 'Check your inbox' : 'Create an account'}</h1>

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
            <p className={styles.subtitle}>
              A little bit healthier. Nothing too serious.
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
                <label htmlFor="firstName">First name</label>

                <input
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  placeholder="Enter your first name"
                  value={firstName}
                  onChange={event => setFirstName(event.target.value)}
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
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    minLength={8}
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
                  : 'Create account'
                }
              </button>

            </form>

            <p className={styles.footer}>
              Already have an account?{' '}
              <Link to="/login">Log in</Link>
            </p>
          </>
        )}
      </section>
    </main>
  )
}

export default Register
