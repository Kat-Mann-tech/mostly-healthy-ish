
import { useEffect, useRef, useState } from 'react'
import { X, Save } from 'lucide-react'

import { saveExercise } from '../lib/diary'
import { formatDate } from '../utils/dates'

import {
  milesToKm,
  kmToMiles
} from '../utils/measurements'

import {
  exerciseTypes,
  distanceTypes,
  paceTypes,
  formatPace
} from '../utils/exercise'

import styles from './AddFoodModal.module.css'
import exerciseStyles from './ExerciseModal.module.css'

function ExerciseModal({
  userId,
  date,
  unit = 'mi',
  entry = null,
  onClose,
  onSaved
}) {
  const dialogRef = useRef(null)

  const [type, setType] = useState(
    entry?.exercise_type || 'outdoor_run'
  )

  const [customName, setCustomName] = useState(
    entry?.custom_name || ''
  )

  const [distance, setDistance] = useState(() => {
    if (entry?.distance_km == null) return ''

    if (entry.exercise_type === 'swimming') {
      return Math.round(Number(entry.distance_km) * 1000)
    }

    return unit === 'mi'
      ? Number(kmToMiles(entry.distance_km).toFixed(4))
      : Number(entry.distance_km)
  })

  const initialDuration = Number(
    entry?.duration_seconds || 0
  )

  const [hours, setHours] = useState(
    Math.floor(initialDuration / 3600)
  )

  const [minutes, setMinutes] = useState(
    Math.floor((initialDuration % 3600) / 60)
  )

  const [seconds, setSeconds] = useState(
    initialDuration % 60
  )

  const [notes, setNotes] = useState(
    entry?.notes || ''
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

  const showDistance = distanceTypes.includes(type)

  const distanceUnit = type === 'swimming'
    ? 'metres'
    : unit === 'mi'
      ? 'miles'
      : 'km'

  const duration =
    Number(hours) * 3600 +
    Number(minutes) * 60 +
    Number(seconds)

  function getDistanceKm() {
    if (!showDistance || distance === '') {
      return null
    }

    const value = Number(distance)

    if (type === 'swimming') {
      return value / 1000
    }

    return unit === 'mi'
      ? milesToKm(value)
      : value
  }

  const distanceKm = getDistanceKm()

  const pace = paceTypes.includes(type)
    ? formatPace(distanceKm, duration, unit)
    : null

  function changeType(nextType) {
    setType(nextType)
    setDistance('')
    setError('')
  }

  async function handleSave(event) {
    event.preventDefault()

    if (saving) return

    setError('')

    if (type === 'other' && !customName.trim()) {
      setError('Please enter an exercise name.')
      return
    }

    if (
      !Number.isInteger(Number(hours)) ||
      !Number.isInteger(Number(minutes)) ||
      !Number.isInteger(Number(seconds)) ||
      Number(hours) < 0 ||
      Number(minutes) < 0 ||
      Number(minutes) > 59 ||
      Number(seconds) < 0 ||
      Number(seconds) > 59 ||
      duration < 0 ||
      duration > 2147483647
    ) {
      setError('Please enter a valid duration.')
      return
    }

    if (
      distanceKm !== null &&
      (
        !Number.isFinite(distanceKm) ||
        distanceKm <= 0 ||
        distanceKm > 999999.9999 ||
        Number(distanceKm.toFixed(4)) <= 0
      )
    ) {
      setError('Please enter a valid distance.')
      return
    }

    setSaving(true)

    try {
      await saveExercise({
        userId,
        date,
        entryId: entry?.id || null,
        exercise: {
          exercise_type: type,
          custom_name: type === 'other'
            ? customName.trim()
            : null,
          distance_km: distanceKm === null
            ? null
            : Number(distanceKm.toFixed(4)),
          duration_seconds: duration > 0 ? duration : null,
          notes: notes.trim() || null
        }
      })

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
      aria-labelledby="exercise-title"
      onCancel={event => {
        event.preventDefault()

        if (!saving) onClose()
      }}
    >
      <div className={styles.modalContent}>

        <header className={styles.header}>
          <div>
            <h2 id="exercise-title">
              {entry ? 'Edit exercise' : 'Log exercise'}
            </h2>

            <p>{formatDate(date)}</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close exercise form"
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
            <label htmlFor="exercise-type">
              Exercise type
            </label>

            <select
              id="exercise-type"
              className={exerciseStyles.select}
              value={type}
              onChange={event =>
                changeType(event.target.value)
              }
              disabled={saving}
            >
              {exerciseTypes.map(item => (
                <option
                  key={item.key}
                  value={item.key}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {type === 'other' && (
            <div className={styles.field}>
              <label htmlFor="exercise-name">
                Exercise name
              </label>

              <input
                id="exercise-name"
                type="text"
                value={customName}
                onChange={event =>
                  setCustomName(event.target.value)
                }
                disabled={saving}
                required
              />
            </div>
          )}

          {showDistance && (
            <div className={styles.field}>
              <label htmlFor="exercise-distance">
                Distance ({distanceUnit})
              </label>

              <input
                id="exercise-distance"
                type="number"
                inputMode="decimal"
                min={type === 'swimming' ? '1' : '0.0001'}
                step={type === 'swimming' ? '1' : '0.0001'}
                value={distance}
                onChange={event =>
                  setDistance(event.target.value)
                }
                disabled={saving}
              />

              <p className={styles.note}>
                Optional
              </p>
            </div>
          )}

          <h3 className={styles.sectionTitle}>
            Duration (optional)
          </h3>

          <div className={exerciseStyles.durationGrid}>

            <div className={styles.field}>
              <label htmlFor="exercise-hours">
                Hours
              </label>

              <input
                id="exercise-hours"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={hours}
                onChange={event =>
                  setHours(event.target.value)
                }
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="exercise-minutes">
                Minutes
              </label>

              <input
                id="exercise-minutes"
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                step="1"
                value={minutes}
                onChange={event =>
                  setMinutes(event.target.value)
                }
                disabled={saving}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="exercise-seconds">
                Seconds
              </label>

              <input
                id="exercise-seconds"
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                step="1"
                value={seconds}
                onChange={event =>
                  setSeconds(event.target.value)
                }
                disabled={saving}
              />
            </div>

          </div>

          {pace && (
            <div className={styles.preview}>
              <span>Average pace</span>

              <strong className={styles.previewCalories}>
                {pace}
              </strong>
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="exercise-notes">
              Notes (optional)
            </label>

            <textarea
              id="exercise-notes"
              className={exerciseStyles.textarea}
              rows={3}
              value={notes}
              onChange={event =>
                setNotes(event.target.value)
              }
              disabled={saving}
            />
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={saving}
          >
            <Save size={19} />

            {saving ? 'Saving...' : 'Save exercise'}
          </button>

        </form>
      </div>
    </dialog>
  )
}

export default ExerciseModal
