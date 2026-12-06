
import { useEffect, useRef, useState } from 'react'

import {
  X,
  Save,
  ChevronDown,
  ChevronUp
} from 'lucide-react'

import { updateFoodEntry } from '../lib/diary'
import { formatDate } from '../utils/dates'

import styles from './AddFoodModal.module.css'
import editStyles from './EditFoodModal.module.css'

const nutrients = [
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'Carbs' },
  { key: 'fibre', label: 'Fibre' },
  { key: 'fat', label: 'Fat' }
]

function EditFoodModal({
  userId,
  date,
  entry,
  targets,
  onClose,
  onUpdated
}) {
  const dialogRef = useRef(null)

  const [food, setFood] = useState({
    name: entry.name,
    meal_type: entry.meal_type,
    portion_description: entry.portion_description,
    quantity: String(entry.quantity),
    calories: String(entry.calories),
    protein: entry.protein ?? '',
    carbs: entry.carbs ?? '',
    fibre: entry.fibre ?? '',
    fat: entry.fat ?? ''
  })

  const [showExtra, setShowExtra] = useState(false)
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

  const enabledNutrients = nutrients.filter(
    nutrient => targets[`track_${nutrient.key}`]
  )

  const additionalNutrients = nutrients.filter(
    nutrient => !targets[`track_${nutrient.key}`]
  )

  function updateField(field, value) {
    setFood(previous => ({
      ...previous,
      [field]: value
    }))

    setError('')
  }

  function renderNutrientInput(nutrient) {
    return (
      <div
        className={styles.field}
        key={nutrient.key}
      >
        <label htmlFor={`edit-${nutrient.key}`}>
          {nutrient.label} (g)
        </label>

        <input
          id={`edit-${nutrient.key}`}
          type="number"
          inputMode="decimal"
          min="0"
          max="99999999.99"
          step="0.01"
          placeholder="Optional"
          value={food[nutrient.key]}
          onChange={event =>
            updateField(
              nutrient.key,
              event.target.value
            )
          }
          disabled={saving}
        />
      </div>
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (saving) return

    setError('')

    if (!food.name.trim()) {
      setError('Please enter a food name.')
      return
    }

    const quantity = Number(food.quantity)
    const calories = Number(food.calories)

    if (
      !Number.isFinite(quantity) ||
      quantity < 0.0001 ||
      quantity > 999999
    ) {
      setError('Please enter a valid quantity.')
      return
    }

    if (
      food.calories === '' ||
      !Number.isFinite(calories) ||
      calories < 0 ||
      calories > 99999999.99
    ) {
      setError('Please enter valid calories.')
      return
    }

    const updatedFood = {
      name: food.name.trim(),
      meal_type: food.meal_type,
      portion_description:
        food.portion_description.trim() || '1 portion',
      quantity,
      calories
    }

    for (const nutrient of nutrients) {
      const rawValue = food[nutrient.key]

      const value =
        rawValue === '' || rawValue == null
          ? null
          : Number(rawValue)

      if (
        value !== null &&
        (
          !Number.isFinite(value) ||
          value < 0 ||
          value > 99999999.99
        )
      ) {
        setError(
          'Please enter valid nutritional values.'
        )
        return
      }

      updatedFood[nutrient.key] = value
    }

    setSaving(true)

    try {
      await updateFoodEntry(
        userId,
        entry.id,
        updatedFood
      )

      onUpdated()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const quantity = Number(food.quantity) || 0

  const totalCalories =
    (Number(food.calories) || 0) * quantity

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="edit-food-title"
      onCancel={event => {
        event.preventDefault()

        if (!saving) onClose()
      }}
    >
      <div className={styles.modalContent}>

        <header className={styles.header}>
          <div>
            <h2 id="edit-food-title">Edit food</h2>
            <p>{formatDate(date)}</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close edit food"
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
          onSubmit={handleSubmit}
        >

          <div className={styles.field}>
            <label htmlFor="edit-name">
              Food name
            </label>

            <input
              id="edit-name"
              type="text"
              value={food.name}
              onChange={event =>
                updateField('name', event.target.value)
              }
              disabled={saving}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="edit-meal">Meal</label>

            <select
              id="edit-meal"
              className={editStyles.mealSelect}
              value={food.meal_type}
              onChange={event =>
                updateField(
                  'meal_type',
                  event.target.value
                )
              }
              disabled={saving}
            >
              <option value="breakfast">
                Breakfast
              </option>

              <option value="lunch">
                Lunch
              </option>

              <option value="dinner">
                Dinner
              </option>

              <option value="snacks">
                Snacks & drinks
              </option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="edit-portion">
              Portion description
            </label>

            <input
              id="edit-portion"
              type="text"
              value={food.portion_description}
              onChange={event =>
                updateField(
                  'portion_description',
                  event.target.value
                )
              }
              disabled={saving}
            />
          </div>

          <h3 className={styles.sectionTitle}>
            Nutrition per portion
          </h3>

          <div className={styles.field}>
            <label htmlFor="edit-calories">
              Calories (kcal)
            </label>

            <input
              id="edit-calories"
              type="number"
              inputMode="decimal"
              min="0"
              max="99999999.99"
              step="0.01"
              value={food.calories}
              onChange={event =>
                updateField(
                  'calories',
                  event.target.value
                )
              }
              disabled={saving}
              required
            />
          </div>

          {enabledNutrients.length > 0 && (
            <div className={styles.nutrientGrid}>
              {enabledNutrients.map(
                renderNutrientInput
              )}
            </div>
          )}

          {additionalNutrients.length > 0 && (
            <>
              <button
                type="button"
                className={styles.extraButton}
                aria-expanded={showExtra}
                onClick={() =>
                  setShowExtra(previous => !previous)
                }
                disabled={saving}
              >
                {showExtra
                  ? <ChevronUp size={17} />
                  : <ChevronDown size={17} />}

                Additional nutritional information
              </button>

              {showExtra && (
                <div className={styles.nutrientGrid}>
                  {additionalNutrients.map(
                    renderNutrientInput
                  )}
                </div>
              )}
            </>
          )}

          <p className={styles.note}>
            Leave nutritional values blank
            if you don't know them.
          </p>

          <div className={styles.quantitySection}>
            <div className={styles.field}>
              <label htmlFor="edit-quantity">
                Number of portions
              </label>

              <input
                id="edit-quantity"
                type="number"
                inputMode="decimal"
                min="0.0001"
                max="999999"
                step="0.0001"
                value={food.quantity}
                onChange={event =>
                  updateField(
                    'quantity',
                    event.target.value
                  )
                }
                disabled={saving}
                required
              />
            </div>
          </div>

          <div className={styles.preview}>
            <span>Total for this entry</span>

            <strong className={styles.previewCalories}>
              {Math.round(totalCalories)} kcal
            </strong>

            {enabledNutrients.length > 0 && (
              <div className={styles.previewNutrients}>
                {enabledNutrients.map(nutrient => {
                  const value = food[nutrient.key]

                  return (
                    <div key={nutrient.key}>
                      <span>{nutrient.label}</span>

                      <strong>
                        {value === '' || value == null
                          ? '—'
                          : `${(
                              Number(value) * quantity
                            ).toFixed(1)}g`}
                      </strong>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <p className={styles.note}>
            Changes only apply to this diary entry,
            not your saved food.
          </p>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={saving}
          >
            <Save size={19} />

            {saving
              ? 'Saving...'
              : 'Save changes'}
          </button>

        </form>
      </div>
    </dialog>
  )
}

export default EditFoodModal
