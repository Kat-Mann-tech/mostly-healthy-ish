import { useState } from 'react'
import { Save } from 'lucide-react'

import Modal from './Modal'
import NutritionFields from './NutritionFields'

import { updateFoodEntry } from '../lib/diary'
import { formatDate } from '../utils/dates'

import {
  getEnabledNutrients,
  getAdditionalNutrients,
  isValidPortionQuantity,
  validateNutrition
} from '../utils/nutrition'

import styles from './AddFoodModal.module.css'
import editStyles from './EditFoodModal.module.css'

function EditFoodModal({
  userId,
  date,
  entry,
  targets,
  onClose,
  onUpdated
}) {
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

  const enabledNutrients = getEnabledNutrients(targets)
  const additionalNutrients = getAdditionalNutrients(targets)

  function updateField(field, value) {
    setFood(previous => ({
      ...previous,
      [field]: value
    }))

    setError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (saving) return

    setError('')

    if (!food.name.trim()) {
      setError('Please enter a food name.')
      return
    }

    if (!isValidPortionQuantity(food.quantity)) {
      setError('Please enter a valid quantity.')
      return
    }

    const nutrition = validateNutrition(food)

    if (nutrition.error) {
      setError(nutrition.error)
      return
    }

    const updatedFood = {
      name: food.name.trim(),
      meal_type: food.meal_type,
      portion_description:
        food.portion_description.trim() || '1 portion',
      quantity: Number(food.quantity),
      ...nutrition.values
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
    <Modal
      title="Edit food"
      subtitle={formatDate(date)}
      closeLabel="Close edit food"
      onClose={onClose}
      saving={saving}
      error={error}
    >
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

        <NutritionFields
          food={food}
          enabledNutrients={enabledNutrients}
          additionalNutrients={additionalNutrients}
          showExtra={showExtra}
          setShowExtra={setShowExtra}
          onChange={updateField}
          saving={saving}
          idPrefix="edit"
          styles={styles}
        />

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
    </Modal>
  )
}

export default EditFoodModal