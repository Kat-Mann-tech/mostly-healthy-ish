
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useAuth } from '../context/AuthContext'

import styles from './Auth.module.css'

function ForgotPassword() {
  const { resetPassword } = useAuth()

  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const { error } = await resetPassword(email.trim())

      if (error) throw error

      setSuccess(true)
    } catch (error) {
      setError(
        error.message || 'Unable to send reset email.'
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
          {success ? 'Check your inbox' : 'Forgot password?'}
        </h1>

        {success ? (
          <div className={styles.success} role="status">
            If an account exists with this email address,
            you'll receive a link to reset your password.
          </div>
        ) : (
          <>
            <p className={styles.subtitle}>
              Enter your email address and we'll send you
              a password reset link.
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
                  onChange={event =>
                    setEmail(event.target.value)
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
                  ? 'Sending...'
                  : 'Send reset link'}
              </button>

            </form>
          </>
        )}

        <p className={styles.footer}>
          <Link to="/login">Back to login</Link>
        </p>

      </section>
    </main>
  )
}

export default ForgotPassword
