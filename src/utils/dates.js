
// Format a date using the user's local timezone
export function toDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Convert a date key into a local date
export function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)

  return new Date(year, month - 1, day)
}

// Get today's date
export function getToday() {
  return toDateKey()
}

// Move forwards or backwards by days
export function addDays(dateKey, amount) {
  const date = parseDateKey(dateKey)

  date.setDate(date.getDate() + amount)

  return toDateKey(date)
}

// Get the Monday of a given week
export function getWeekStart(dateKey = getToday()) {
  const date = parseDateKey(dateKey)
  const day = date.getDay()

  const offset = (day + 6) % 7

  date.setDate(date.getDate() - offset)

  return toDateKey(date)
}

// Get the Sunday of a given week
export function getWeekEnd(dateKey = getToday()) {
  return addDays(getWeekStart(dateKey), 6)
}

// Get all seven dates in a week
export function getWeekDates(dateKey = getToday()) {
  const monday = getWeekStart(dateKey)

  return Array.from(
    { length: 7 },
    (_, index) => addDays(monday, index)
  )
}

// Display a date in a readable UK format
export function formatDate(dateKey) {
  return parseDateKey(dateKey).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}
