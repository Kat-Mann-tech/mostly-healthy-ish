
import { useEffect, useRef, useState } from 'react'
import { X, Save, Trash2 } from 'lucide-react'

import { saveSteps } from '../lib/diary'
import { formatDate } from '../utils/dates'

import styles from './AddFoodModal.module.css'
import stepStyles from './StepsModal.module.css'
import weightStyles from './WeightModal.module.css'

function StepsModal({
  userId,
  date,
  steps,
  target,
  onClose,
  onSaved
}) {
  const dialogRef = useRef(null)

  const [stepCount, setStepCount] = useState(
    steps ?? ''
  )

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      dialog.close()

      document.body.style.overflow =
        previousOverflow
    }
  }, [])

  const currentSteps = Math.max(
    0,
    Number(stepCount) || 0
  )

  const stepTarget = Number(target) || 0

  const progress = stepTarget > 0
    ? Math.min(100, currentSteps / stepTarget * 100)
    : 0

  const remaining = Math.max(
    0,
    stepTarget - currentSteps
  )

  async function handleSave(event) {
    event.preventDefault()

    if (saving) return

    setError('')

    const value = Number(stepCount)

    if (
      stepCount === '' ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > 2147483647
    ) {
      setError(
        'Please enter a valid whole number of steps.'
      )
      return
    }

    setSaving(true)

    try {
      await saveSteps(userId, date, value)

      onSaved()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleRemove() {
    if (saving) return

    const confirmed = window.confirm(
      'Remove the steps recorded for this day?'
    )

    if (!confirmed) return

    setSaving(true)
    setError('')

    try {
      await saveSteps(userId, date, null)

      onSaved()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="steps-title"
      onCancel={event => {
        event.preventDefault()

        if (!saving) onClose()
      }}
    >
      <div className={styles.modalContent}>

        <header className={styles.header}>
          <div>
            <h2 id="steps-title">Log steps</h2>
            <p>{formatDate(date)}</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close steps form"
            onClick={onClose}
            disabled={saving}
          >
            <X size={23} />
          </button>
        </header>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <form
          className={styles.form}
          onSubmit={handleSave}
        >

          <div className={styles.field}>
            <label htmlFor="step-count">
              Number of steps
            </label>

            <input
              id="step-count"
              type="number"
              inputMode="numeric"
              min="0"
              max="2147483647"
              step="1"
              placeholder="e.g. 8000"
              value={stepCount}
              onChange={event =>
                setStepCount(event.target.value)
              }
              disabled={saving}
              required
            />
          </div>

          <div className={styles.preview}>
            <span>Steps to be recorded</span>

            <strong className={styles.previewCalories}>
              {stepCount === ''
                ? '—'
                : currentSteps.toLocaleString('en-GB')}
            </strong>

            {stepTarget > 0 && (
              <>
                <p className={stepStyles.target}>
                  Daily target:{' '}
                  {stepTarget.toLocaleString('en-GB')}
                  {' steps'}
                </p>

                <div
                  className={stepStyles.progressTrack}
                  role="progressbar"
                  aria-label="Daily step target"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                >
                  <div
                    className={stepStyles.progressFill}
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className={stepStyles.progressText}>
                  {currentSteps >= stepTarget
                    ? 'Daily target reached!'
                    : `${remaining.toLocaleString(
                        'en-GB'
                      )} steps remaining`}
                </p>
              </>
            )}
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={saving}
          >
            <Save size={19} />

            {saving ? 'Saving...' : 'Save steps'}
          </button>

          {steps != null && (
            <button
              type="button"
              className={weightStyles.removeButton}
              onClick={handleRemove}
              disabled={saving}
            >
              <Trash2 size={16} />
              Remove steps entry
            </button>
          )}

        </form>
      </div>
    </dialog>
  )
}

export default StepsModal
