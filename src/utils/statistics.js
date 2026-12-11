
import {
  getToday,
  getWeekStart,
  getWeekEnd,
  addDays,
  toDateKey,
  parseDateKey
} from './dates'

import {
  kgToPounds,
  formatWeight
} from './measurements'

// Calculate an average without treating missing
// values as zero.

export function calculateAverage(values) {
  const validValues = values
    .filter(value =>
      value !== null &&
      value !== undefined &&
      value !== '' &&
      Number.isFinite(Number(value))
    )
    .map(Number)

  if (validValues.length === 0) return null

  return validValues.reduce(
    (total, value) => total + value,
    0
  ) / validValues.length
}

// Work out the selected date range.

export function getStatisticsRange(
  period,
  anchorDate = getToday()
) {
  const date = parseDateKey(anchorDate)

  const year = date.getFullYear()
  const month = date.getMonth()

  switch (period) {
    case 'week':
      return {
        start: getWeekStart(anchorDate),
        end: getWeekEnd(anchorDate)
      }

    case 'month':
      return {
        start: toDateKey(
          new Date(year, month, 1)
        ),
        end: toDateKey(
          new Date(year, month + 1, 0)
        )
      }

    case 'threeMonths': {
      const start = new Date(
        year,
        month - 3,
        1
      )

      const lastDay = new Date(
        start.getFullYear(),
        start.getMonth() + 1,
        0
      ).getDate()

      start.setDate(
        Math.min(date.getDate(), lastDay)
      )

      return {
        start: toDateKey(start),
        end: anchorDate
      }
    }

    case 'year':
      return {
        start: toDateKey(
          new Date(year, 0, 1)
        ),
        end: toDateKey(
          new Date(year, 11, 31)
        )
      }

    default:
      return {
        start: null,
        end: getToday()
      }
  }
}

// Move backwards or forwards through periods.

export function moveStatisticsPeriod(
  period,
  anchorDate,
  direction
) {
  const date = parseDateKey(anchorDate)

  if (period === 'week') {
    return addDays(
      anchorDate,
      direction * 7
    )
  }

  if (period === 'month') {
    return toDateKey(
      new Date(
        date.getFullYear(),
        date.getMonth() + direction,
        1
      )
    )
  }

  if (period === 'threeMonths') {
    const next = new Date(
      date.getFullYear(),
      date.getMonth() + direction * 3,
      1
    )

    const lastDay = new Date(
      next.getFullYear(),
      next.getMonth() + 1,
      0
    ).getDate()

    next.setDate(
      Math.min(date.getDate(), lastDay)
    )

    return toDateKey(next)
  }

  if (period === 'year') {
    return toDateKey(
      new Date(
        date.getFullYear() + direction,
        0,
        1
      )
    )
  }

  return anchorDate
}

// Group recorded weights into Monday-Sunday weeks.

export function getWeeklyWeightAverages(logs) {
  const weeks = {}

  logs.forEach(log => {
    if (log.weight_kg == null) return

    const weekStart = getWeekStart(
      log.log_date
    )

    if (!weeks[weekStart]) {
      weeks[weekStart] = []
    }

    weeks[weekStart].push(
      Number(log.weight_kg)
    )
  })

  return Object.entries(weeks)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, weights]) => ({
      date,
      weight: calculateAverage(weights),
      count: weights.length
    }))
}

// Format weight differences.
// Stones are displayed as pounds for changes.

export function formatWeightChange(
  changeKg,
  unit = 'st'
) {
  if (changeKg == null) return '—'

  const value = unit === 'kg'
    ? Number(changeKg)
    : kgToPounds(changeKg)

  const rounded = Number(value.toFixed(1))

  const sign = rounded > 0
    ? '+'
    : rounded < 0
      ? '−'
      : ''

  const suffix = unit === 'kg'
    ? 'kg'
    : 'lb'

  return `${sign}${Math.abs(rounded)
    .toFixed(1)} ${suffix}`
}

// Convert chart axis values into the user's
// preferred weight measurement.

export function formatWeightAxis(
  weightKg,
  unit
) {
  return formatWeight(weightKg, unit)
}

// Short date labels for charts.

export function formatShortDate(dateKey) {
  return parseDateKey(dateKey)
    .toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short'
    })
}
