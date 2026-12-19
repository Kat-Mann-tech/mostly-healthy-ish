import { useState } from 'react'
import { Save, Trash2 } from 'lucide-react'

import Modal from './Modal'

import { saveWeight } from '../lib/diary'
import { formatDate } from '../utils/dates'

import {
  stoneToKg,
  poundsToKg,
  kgToPounds,
  kgToStone,
  formatWeight
} from '../utils/measurements'

import styles from './AddFoodModal.module.css'
import weightStyles from './WeightModal.module.css'

function WeightModal({
  userId,
  date,
  weight,
  unit = 'st',
  onClose,
  onSaved
}) {
  const hasWeight = weight != null

  const initialStone = hasWeight
    ? kgToStone(Number(weight))
    : { stone: '', pounds: '' }

  const [stone, setStone] = useState(
    initialStone.stone
  )

  const [pounds, setPounds] = useState(
    initialStone.pounds
  )

  const [weightValue, setWeightValue] = useState(
    hasWeight
      ? unit === 'lb'
        ? kgToPounds(Number(weight)).toFixed(1)
        : Number(weight).toFixed(1)
      : ''
  )

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function getWeightKg() {
    if (unit === 'st') {
      if (stone === '' || pounds === '') return null

      const st = Number(stone)
      const lb = Number(pounds)

      if (
        !Number.isInteger(st) ||
        st < 0 ||
        !Number.isFinite(lb) ||
        lb < 0 ||
        lb >= 14
      ) {
        return null
      }

      return stoneToKg(st, lb)
    }

    if (weightValue === '') return null

    const value = Number(weightValue)

    if (!Number.isFinite(value) || value <= 0) {
      return null
    }

    return unit === 'lb'
      ? poundsToKg(value)
      : value
  }

  const previewWeight = getWeightKg()

  async function handleSave(event) {
    event.preventDefault()

    if (saving) return

    setError('')

    const weightKg = getWeightKg()

    if (
      weightKg == null ||
      !Number.isFinite(weightKg) ||
      weightKg <= 0 ||
      weightKg > 9999.9999
    ) {
      setError('Please enter a valid weight.')
      return
    }

    setSaving(true)

    try {
      await saveWeight(
        userId,
        date,
        Number(weightKg.toFixed(4))
      )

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
      'Remove the weight recorded for this day?'
    )

    if (!confirmed) return

    setSaving(true)
    setError('')

    try {
      await saveWeight(userId, date, null)

      onSaved()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      title="Log weight"
      subtitle={formatDate(date)}
      closeLabel="Close weight form"
      onClose={onClose}
      saving={saving}
      error={error}
    >
      <form
        className={styles.form}
        onSubmit={handleSave}
      >
        {unit === 'st' ? (
          <>
            <div className={weightStyles.weightGrid}>
              <div className={styles.field}>
                <label htmlFor="weight-stone">
                  Stone
                </label>

                <input
                  id="weight-stone"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={stone}
                  onChange={event =>
                    setStone(event.target.value)
                  }
                  disabled={saving}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="weight-pounds">
                  Pounds
                </label>

                <input
                  id="weight-pounds"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="13.9"
                  step="0.1"
                  value={pounds}
                  onChange={event =>
                    setPounds(event.target.value)
                  }
                  disabled={saving}
                  required
                />
              </div>
            </div>

            <p className={styles.note}>
              Enter pounds as a decimal.
              For example, 10st and 8.6lbs.
            </p>
          </>
        ) : (
          <div className={styles.field}>
            <label htmlFor="weight-value">
              Weight ({unit === 'kg' ? 'kg' : 'lb'})
            </label>

            <input
              id="weight-value"
              type="number"
              inputMode="decimal"
              min="0.1"
              step="0.1"
              value={weightValue}
              onChange={event =>
                setWeightValue(event.target.value)
              }
              disabled={saving}
              required
            />
          </div>
        )}

        <div className={styles.preview}>
          <span>Weight to be recorded</span>

          <strong className={styles.previewCalories}>
            {previewWeight != null &&
            previewWeight > 0
              ? formatWeight(previewWeight, unit)
              : '—'}
          </strong>
        </div>

        <p className={styles.note}>
          You can change your preferred weight
          measurement in Profile.
        </p>

        <button
          type="submit"
          className={styles.submitButton}
          disabled={saving}
        >
          <Save size={19} />

          {saving ? 'Saving...' : 'Save weight'}
        </button>

        {hasWeight && (
          <button
            type="button"
            className={weightStyles.removeButton}
            onClick={handleRemove}
            disabled={saving}
          >
            <Trash2 size={16} />
            Remove weight entry
          </button>
        )}
      </form>
    </Modal>
  )
}

export default WeightModal
