
import { useEffect, useRef, useState } from 'react'

import {
  X,
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowLeft,
  Save,
  Utensils,
  ChevronDown,
  ChevronUp
} from 'lucide-react'

import {
  getSavedFoods,
  saveFood,
  updateSavedFood,
  deleteSavedFood
} from '../lib/diary'

import styles from './AddFoodModal.module.css'
import manageStyles from './ManageFoodsModal.module.css'

const nutrients = [
  { key: 'protein', label: 'Protein' },
  { key: 'carbs', label: 'Carbs' },
  { key: 'fibre', label: 'Fibre' },
  { key: 'fat', label: 'Fat' }
]

const emptyFood = {
  name: '',
  portion_description: '',
  calories: '',
  protein: '',
  carbs: '',
  fibre: '',
  fat: ''
}

function ManageFoodsModal({
  userId,
  targets,
  onClose
}) {
  const dialogRef = useRef(null)

  const [foods, setFoods] = useState([])
  const [search, setSearch] = useState('')
  const [view, setView] = useState('library')
  const [editingId, setEditingId] = useState(null)
  const [food, setFood] = useState({ ...emptyFood })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showExtra, setShowExtra] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current

    dialog.showModal()

    return () => {
      dialog.close()
    }
  }, [])

  useEffect(() => {
    let active = true

    async function loadFoods() {
      try {
        const data = await getSavedFoods(userId)

        if (active) setFoods(data)
      } catch (error) {
        if (active) setError(error.message)
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFoods()

    return () => {
      active = false
    }
  }, [userId])

  const filteredFoods = foods.filter(item =>
    item.name.toLowerCase().includes(
      search.trim().toLowerCase()
    )
  )

  const enabledNutrients = nutrients.filter(
    nutrient => targets[`track_${nutrient.key}`]
  )

  const additionalNutrients = nutrients.filter(
    nutrient => !targets[`track_${nutrient.key}`]
  )

  function returnToLibrary() {
    setView('library')
    setEditingId(null)
    setFood({ ...emptyFood })
    setError('')
    setShowExtra(false)
  }

  function startNewFood() {
    setFood({ ...emptyFood })
    setEditingId(null)
    setShowExtra(false)
    setError('')
    setSuccess('')
    setView('form')
  }

  function startEditing(item) {
    setEditingId(item.id)

    setFood({
      name: item.name,
      portion_description: item.portion_description,
      calories: item.calories,
      protein: item.protein ?? '',
      carbs: item.carbs ?? '',
      fibre: item.fibre ?? '',
      fat: item.fat ?? ''
    })

    setShowExtra(false)
    setError('')
    setSuccess('')
    setView('form')
  }

  function updateField(field, value) {
    setFood(previous => ({
      ...previous,
      [field]: value
    }))

    setError('')
  }

  async function handleSave(event) {
    event.preventDefault()

    if (saving) return

    setError('')
    setSuccess('')

    if (!food.name.trim()) {
      setError('Please enter a food name.')
      return
    }

    const calories = Number(food.calories)

    if (
      food.calories === '' ||
      !Number.isFinite(calories) ||
      calories < 0 ||
      calories > 99999999.99
    ) {
      setError('Please enter valid calories.')
      return
    }

    const foodData = {
      name: food.name.trim(),
      portion_description:
        food.portion_description.trim() || '1 portion',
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
        setError('Please enter valid nutritional values.')
        return
      }

      foodData[nutrient.key] = value
    }

    setSaving(true)

    try {
      if (editingId) {
        const updated = await updateSavedFood(
          userId,
          editingId,
          foodData
        )

        setFoods(previous =>
          previous
            .map(item =>
              item.id === editingId ? updated : item
            )
            .sort((a, b) =>
              a.name.localeCompare(b.name)
            )
        )

        setSuccess('Saved food updated.')
      } else {
        const created = await saveFood(
          userId,
          foodData
        )

        setFoods(previous =>
          [...previous, created].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        )

        setSuccess('New food added to your library.')
      }

      setSearch('')
      returnToLibrary()
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (saving) return

    const confirmed = window.confirm(
      `Delete "${item.name}" from your food library? ` +
      'Previous diary entries will not be affected.'
    )

    if (!confirmed) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await deleteSavedFood(userId, item.id)

      setFoods(previous =>
        previous.filter(food => food.id !== item.id)
      )

      setSuccess('Food removed from your library.')
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  function renderNutrientInput(nutrient) {
    return (
      <div
        className={styles.field}
        key={nutrient.key}
      >
        <label htmlFor={`manage-${nutrient.key}`}>
          {nutrient.label} (g)
        </label>

        <input
          id={`manage-${nutrient.key}`}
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

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="manage-foods-title"
      onCancel={event => {
        event.preventDefault()

        if (!saving) onClose()
      }}
    >
      <div className={styles.modalContent}>

        <header className={styles.header}>
          <div>
            <h2 id="manage-foods-title">
              {view === 'library'
                ? 'Manage foods'
                : editingId
                  ? 'Edit saved food'
                  : 'New saved food'}
            </h2>

            <p>Your personal food library</p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close food library"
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

        {success && (
          <div
            className={manageStyles.success}
            role="status"
          >
            {success}
          </div>
        )}

        {/* Food library */}

        {view === 'library' && (
          <>
            <button
              type="button"
              className={styles.submitButton}
              onClick={startNewFood}
              disabled={saving || loading}
            >
              <Plus size={19} />
              New food
            </button>

            <div className={styles.searchWrapper}>
              <Search size={19} />

              <input
                type="search"
                aria-label="Search saved foods"
                placeholder="Search foods..."
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <p className={manageStyles.foodCount}>
              {filteredFoods.length}
              {filteredFoods.length === 1
                ? ' saved food'
                : ' saved foods'}
            </p>

            {loading ? (
              <p role="status">Loading your foods...</p>
            ) : filteredFoods.length === 0 ? (
              <div className={styles.emptyState}>
                <Utensils size={32} />

                <h3>
                  {search
                    ? 'No matching foods'
                    : 'No saved foods yet'}
                </h3>

                <p>
                  {search
                    ? 'Try searching for something else.'
                    : 'Create a food to get started.'}
                </p>
              </div>
            ) : (
              <div className={manageStyles.libraryList}>

                {filteredFoods.map(item => (
                  <div
                    className={manageStyles.libraryItem}
                    key={item.id}
                  >
                    <div className={manageStyles.foodInfo}>
                      <strong>{item.name}</strong>

                      <span>
                        {Number(item.calories)} kcal
                        {' · '}
                        {item.portion_description}
                      </span>
                    </div>

                    <div className={manageStyles.actions}>

                      <button
                        type="button"
                        className={manageStyles.editButton}
                        aria-label={`Edit ${item.name}`}
                        title="Edit saved food"
                        onClick={() => startEditing(item)}
                        disabled={saving}
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        type="button"
                        className={manageStyles.deleteButton}
                        aria-label={`Delete ${item.name}`}
                        title="Delete saved food"
                        onClick={() => handleDelete(item)}
                        disabled={saving}
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>
                  </div>
                ))}

              </div>
            )}
          </>
        )}

        {/* Create or edit a saved food */}

        {view === 'form' && (
          <>
            <button
              type="button"
              className={manageStyles.backButton}
              onClick={returnToLibrary}
              disabled={saving}
            >
              <ArrowLeft size={17} />
              Back to my foods
            </button>

            <form
              className={styles.form}
              onSubmit={handleSave}
            >

              <div className={styles.field}>
                <label htmlFor="manage-name">
                  Food name
                </label>

                <input
                  id="manage-name"
                  type="text"
                  placeholder="e.g. Greek yoghurt"
                  value={food.name}
                  onChange={event =>
                    updateField('name', event.target.value)
                  }
                  disabled={saving}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="manage-portion">
                  Portion description
                </label>

                <input
                  id="manage-portion"
                  type="text"
                  placeholder="e.g. 100g or 1 slice"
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
                <label htmlFor="manage-calories">
                  Calories (kcal)
                </label>

                <input
                  id="manage-calories"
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

              <div className={manageStyles.infoBox}>
                {editingId
                  ? 'Changes will apply to future food entries. Previous diary entries will not change.'
                  : 'This food will be saved to your library without being added to your diary.'}
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={saving}
              >
                <Save size={19} />

                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save changes'
                    : 'Save food'}
              </button>

            </form>
          </>
        )}

      </div>
    </dialog>
  )
}

export default ManageFoodsModal
