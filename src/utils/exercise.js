
import { kmToMiles } from './measurements'

export const exerciseTypes = [
  { key: 'outdoor_run', label: 'Outdoor run' },
  { key: 'treadmill_run', label: 'Treadmill run' },
  { key: 'outdoor_walk', label: 'Outdoor walk' },
  { key: 'treadmill_walk', label: 'Treadmill walk' },
  { key: 'cycling', label: 'Cycling' },
  { key: 'swimming', label: 'Swimming' },
  { key: 'strength_training', label: 'Strength training' },
  { key: 'pilates', label: 'Pilates' },
  { key: 'yoga', label: 'Yoga' },
  { key: 'hiit', label: 'HIIT' },
  { key: 'other', label: 'Other' }
]

export const runningTypes = [
  'outdoor_run',
  'treadmill_run'
]

export const walkingTypes = [
  'outdoor_walk',
  'treadmill_walk'
]

export const paceTypes = [
  ...runningTypes,
  ...walkingTypes
]

export const distanceTypes = [
  ...paceTypes,
  'cycling',
  'swimming',
  'other'
]

export function getExerciseLabel(type, customName) {
  if (type === 'other' && customName) {
    return customName
  }

  return exerciseTypes.find(
    item => item.key === type
  )?.label || 'Exercise'
}

export function formatDuration(totalSeconds) {
  const seconds = Math.round(Number(totalSeconds) || 0)

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainder = seconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
  }

  return `${minutes}:${String(remainder).padStart(2, '0')}`
}

export function formatPace(
  distanceKm,
  durationSeconds,
  unit = 'mi'
) {
  const distance = unit === 'mi'
    ? kmToMiles(Number(distanceKm))
    : Number(distanceKm)

  if (distance <= 0 || !durationSeconds) {
    return null
  }

  const paceSeconds = Math.round(
    Number(durationSeconds) / distance
  )

  const minutes = Math.floor(paceSeconds / 60)
  const seconds = paceSeconds % 60

  return `${minutes}:${String(seconds).padStart(2, '0')} min/${unit}`
}
