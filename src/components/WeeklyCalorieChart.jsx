import { useState } from 'react'
import styles from './WeeklyCalorieChart.module.css'

function WeeklyCalorieChart({ data, target }) {
  const [activeDay, setActiveDay] = useState(null)

  const highestValue = Math.max(
    1,
    target,
    ...data.map(day => day.calories ?? 0)
  )

  const magnitude = 10 ** Math.floor(
    Math.log10(highestValue / 4)
  )

  const step = Math.ceil(
    highestValue / 4 / magnitude
  ) * magnitude

  const maximum = step * 4

  const ticks = Array.from(
    { length: 5 },
    (_, index) => index * step
  )

  const percentage = value =>
    (value / maximum) * 100

  const formatNumber = value =>
    Math.round(value).toLocaleString('en-GB')

  const describeDay = day =>
    day.calories == null
      ? `${day.day}: Not logged`
      : `${day.day}: ${formatNumber(day.calories)} kcal, ${
          day.complete ? 'Completed day' : 'Partial day'
        }`

  return (
    <div
      className={styles.chart}
      role="group"
      aria-label={`Weekly calories. Daily target: ${formatNumber(target)} kcal`}
    >
      <div className={styles.yAxis}>
        {ticks.map(tick => (
          <span
            key={tick}
            className={styles.tick}
            style={{ bottom: `${percentage(tick)}%` }}
          >
            {formatNumber(tick)}
          </span>
        ))}
      </div>

      <div className={styles.plot}>
        {ticks.map(tick => (
          <div
            key={tick}
            className={styles.gridLine}
            style={{ bottom: `${percentage(tick)}%` }}
            aria-hidden="true"
          />
        ))}

        <div
          className={styles.targetLine}
          style={{ bottom: `${percentage(target)}%` }}
          aria-hidden="true"
        />

        <div className={styles.columns}>
          {data.map(day => (
            <button
              key={day.date}
              type="button"
              className={styles.column}
              aria-label={describeDay(day)}
              aria-pressed={activeDay === day.date}
              onMouseEnter={() => setActiveDay(day.date)}
              onMouseLeave={() => setActiveDay(null)}
              onFocus={() => setActiveDay(day.date)}
              onBlur={() => setActiveDay(null)}
              onClick={() => setActiveDay(day.date)}
              onKeyDown={event => {
                if (event.key === 'Escape') {
                  setActiveDay(null)
                }
              }}
            >
              {day.calories != null && (
                <span
                  className={`${styles.bar} ${
                    day.complete
                      ? styles.complete
                      : styles.partial
                  }`}
                  style={{
                    height: `${percentage(day.calories)}%`
                  }}
                  aria-hidden="true"
                />
              )}

              <span className={styles.dayLabel}>
                {day.day}
              </span>

              {activeDay === day.date && (
                <span
                  className={styles.tooltip}
                  aria-hidden="true"
                >
                  <strong>{day.day}</strong>

                  <span>
                    {day.calories == null
                      ? 'Not logged'
                      : `${formatNumber(day.calories)} kcal`}
                  </span>

                  {day.calories != null && (
                    <small>
                      {day.complete
                        ? 'Completed day'
                        : 'Partial day'}
                    </small>
                  )}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default WeeklyCalorieChart