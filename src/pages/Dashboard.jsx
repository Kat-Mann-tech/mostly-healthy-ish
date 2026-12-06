
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Plus,
  Scale,
  Footprints,
  Activity,
  Wallet
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell
} from 'recharts'

import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { getExerciseEntries } from '../lib/diary'

import {
  getToday,
  getWeekDates,
  formatDate,
  parseDateKey
} from '../utils/dates'

import {
  formatWeight,
  formatDistance
} from '../utils/measurements'

import {
  getExerciseLabel
} from '../utils/exercise'

import CalorieRing from '../components/CalorieRing'
import ProgressBar from '../components/ProgressBar'
import StatCard from '../components/StatCard'

import styles from './Dashboard.module.css'

const nutrients = [
  {
    key: 'protein',
    label: 'Protein',
    color: 'var(--color-forest)'
  },
  {
    key: 'carbs',
    label: 'Carbohydrates',
    color: 'var(--color-cherry)'
  },
  {
    key: 'fibre',
    label: 'Fibre',
    color: '#9BAE63'
  },
  {
    key: 'fat',
    label: 'Fat',
    color: '#D98B9B'
  }
]

function calculateTotal(entries, field) {
  return entries.reduce((total, entry) => {
    return total +
      Number(entry[field] ?? 0) *
      Number(entry.quantity)
  }, 0)
}

function roundNumber(value) {
  return Math.round(value).toLocaleString('en-GB')
}

function Dashboard() {
  const { user } = useAuth()

  const [profile, setProfile] = useState(null)
  const [targets, setTargets] = useState(null)
  const [dailyLogs, setDailyLogs] = useState([])
  const [foodEntries, setFoodEntries] = useState([])
  const [exercises, setExercises] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const today = getToday()

  useEffect(() => {
    if (!user?.id) return

    let active = true

    async function loadDashboard() {
      setLoading(true)
      setError('')

      try {
        const weekDates = getWeekDates(today)

        const weekStart = weekDates[0]
        const weekEnd = weekDates[6]

        const [
          profileResult,
          targetsResult,
          logsResult
        ] = await Promise.all([
          supabase
            .from('profiles')
            .select(
              'first_name, weight_unit, distance_unit'
            )
            .eq('id', user.id)
            .single(),

          supabase
            .from('user_targets')
            .select('*')
            .eq('user_id', user.id)
            .single(),

          supabase
            .from('daily_logs')
            .select('*')
            .eq('user_id', user.id)
            .gte('log_date', weekStart)
            .lte('log_date', weekEnd)
            .order('log_date', { ascending: true })
        ])

        if (profileResult.error) {
          throw profileResult.error
        }

        if (targetsResult.error) {
          throw targetsResult.error
        }

        if (logsResult.error) {
          throw logsResult.error
        }

        const logs = logsResult.data || []

        let entries = []
        let todayExercises = []

        if (logs.length > 0) {
          const logIds = logs.map(log => log.id)

          const { data, error } = await supabase
            .from('food_entries')
            .select('*')
            .eq('user_id', user.id)
            .in('daily_log_id', logIds)

          if (error) throw error

          entries = data || []

          const todayLog = logs.find(
            log => log.log_date === today
          )

          if (todayLog) {
            todayExercises = await getExerciseEntries(
              user.id,
              todayLog.id
            )
          }
        }

        if (active) {
          setProfile(profileResult.data)
          setTargets(targetsResult.data)
          setDailyLogs(logs)
          setFoodEntries(entries)
          setExercises(todayExercises)
        }

      } catch (error) {
        if (active) {
          setError(
            error.message ||
            'Unable to load your dashboard.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      active = false
    }
  }, [user?.id, today])

  if (loading) {
    return (
      <section className={styles.dashboard}>
        <p role="status">
          Loading your dashboard...
        </p>
      </section>
    )
  }

  if (error || !targets || !profile) {
    return (
      <section className={styles.dashboard}>
        <div className={styles.error} role="alert">
          {error || 'Unable to load your dashboard.'}
        </div>

        <Link
          to="/profile"
          className={styles.textLink}
        >
          Go to your profile
        </Link>
      </section>
    )
  }

  // Today's diary

  const todayLog = dailyLogs.find(
    log => log.log_date === today
  )

  const todayEntries = foodEntries.filter(
    entry => entry.daily_log_id === todayLog?.id
  )

  const dailyCalories = calculateTotal(
    todayEntries,
    'calories'
  )

  const calorieTarget = Number(targets.calories)

  const enabledNutrients = nutrients.filter(
    nutrient => targets[`track_${nutrient.key}`]
  )

  const hasNutrition = enabledNutrients.length > 0

  // Today's exercise

  let exerciseValue = 'Not logged'
  let exerciseDescription = "Today's activity"

  if (todayLog?.rest_day) {
    exerciseValue = 'Rest day'
  } else if (exercises.length === 1) {
    const exercise = exercises[0]

    exerciseValue = getExerciseLabel(
      exercise.exercise_type,
      exercise.custom_name
    )

    if (exercise.distance_km != null) {
      exerciseDescription =
        exercise.exercise_type === 'swimming'
          ? `${Math.round(
              Number(exercise.distance_km) * 1000
            )} m`
          : formatDistance(
              exercise.distance_km,
              profile.distance_unit
            )
    }
  } else if (exercises.length > 1) {
    exerciseValue = `${exercises.length} activities`

    exerciseDescription = exercises
      .map(exercise =>
        getExerciseLabel(
          exercise.exercise_type,
          exercise.custom_name
        )
      )
      .join(', ')
  }

  // Weekly diary: Monday to Sunday

  const weeklyData = getWeekDates(today).map(date => {
    const log = dailyLogs.find(
      item => item.log_date === date
    )

    const entries = foodEntries.filter(
      entry => entry.daily_log_id === log?.id
    )

    return {
      date,
      day: parseDateKey(date).toLocaleDateString(
        'en-GB',
        { weekday: 'short' }
      ),
      calories: entries.length > 0
        ? calculateTotal(entries, 'calories')
        : null,
      complete: Boolean(log?.is_complete)
    }
  })

  // Only completed days contribute to the bank

  const completedDays = weeklyData.filter(
    day =>
      day.complete &&
      day.calories !== null &&
      day.date <= today
  )

  const calorieBank = completedDays.reduce(
    (total, day) =>
      total + calorieTarget - day.calories,
    0
  )

  const weeklyBudget = calorieTarget * 7

  const weeklyConsumed = weeklyData.reduce(
    (total, day) => total + (day.calories ?? 0),
    0
  )

  const weeklyRemaining =
    weeklyBudget - weeklyConsumed

  return (
    <section className={styles.dashboard}>

      {/* Page heading */}

      <div className={styles.pageHeader}>
        <div>
          <h1>
            {profile.first_name
              ? `Hello, ${profile.first_name}!`
              : 'Dashboard'}
          </h1>

          <p className={styles.date}>
            {formatDate(today)}
          </p>
        </div>

        <Link
          to="/diary"
          className={styles.addButton}
        >
          <Plus size={20} aria-hidden="true" />
          Add food
        </Link>
      </div>

      {/* Daily calories and nutrition */}

      <div
        className={`${styles.overviewGrid} ${
          !hasNutrition ? styles.caloriesOnly : ''
        }`}
      >

        <CalorieRing
          consumed={Math.round(dailyCalories)}
          target={calorieTarget}
        />

        {hasNutrition && (
          <article className={styles.nutritionCard}>
            <h2>Nutrition</h2>

            {enabledNutrients.map(nutrient => {
              const total = calculateTotal(
                todayEntries,
                nutrient.key
              )

              const value = Number(total.toFixed(1))

              const hasMissingValues =
                todayEntries.some(
                  entry => entry[nutrient.key] == null
                )

              const hasKnownValues =
                todayEntries.some(
                  entry => entry[nutrient.key] != null
                )

              const allMissing =
                hasMissingValues && !hasKnownValues

              return (
                <div key={nutrient.key}>

                  {allMissing ? (
                    <div className={styles.noTarget}>
                      <span>{nutrient.label}</span>
                      <strong>—</strong>
                      <small>Not recorded</small>
                    </div>
                  ) : targets[nutrient.key] > 0 ? (
                    <ProgressBar
                      label={nutrient.label}
                      value={value}
                      target={targets[nutrient.key]}
                      color={nutrient.color}
                    />
                  ) : (
                    <div className={styles.noTarget}>
                      <span>{nutrient.label}</span>
                      <strong>{value}g</strong>
                      <small>No target set</small>
                    </div>
                  )}

                  {hasMissingValues && !allMissing && (
                    <small
                      className={styles.incompleteNutrition}
                    >
                      Incomplete data
                    </small>
                  )}

                </div>
              )
            })}
          </article>
        )}

      </div>

      {/* Daily tracking cards */}

      <div className={styles.statsGrid}>

        <StatCard
          title="Weight"
          value={formatWeight(
            todayLog?.weight_kg,
            profile.weight_unit
          )}
          description="Morning weigh-in"
          icon={Scale}
          variant="blush"
        />

        <StatCard
          title="Steps"
          value={
            todayLog?.steps == null
              ? 'Not logged'
              : Number(todayLog.steps)
                  .toLocaleString('en-GB')
          }
          description={
            `of ${Number(targets.steps)
              .toLocaleString('en-GB')} steps`
          }
          icon={Footprints}
          variant="matcha"
        />

        <StatCard
          title="Exercise"
          value={exerciseValue}
          description={exerciseDescription}
          icon={Activity}
          variant="white"
        />

        <StatCard
          title="Calorie bank"
          value={
            completedDays.length === 0
              ? '0 kcal'
              : `${calorieBank >= 0 ? '+' : '−'}${
                  roundNumber(Math.abs(calorieBank))
                } kcal`
          }
          description="From completed days this week"
          icon={Wallet}
          variant="cherry"
        />

      </div>

      {/* Weekly overview */}

      <article className={styles.weeklyCard}>

        <div className={styles.weeklyHeader}>
          <h2>This week</h2>

          <Link
            to="/statistics"
            className={styles.textLink}
          >
            View statistics
          </Link>
        </div>

        <div className={styles.weeklyTotals}>

          <div>
            <span>Weekly budget</span>
            <strong>
              {roundNumber(weeklyBudget)}
            </strong>
          </div>

          <div>
            <span>Consumed</span>
            <strong>
              {roundNumber(weeklyConsumed)}
            </strong>
          </div>

          <div>
            <span>Remaining</span>
            <strong>
              {roundNumber(weeklyRemaining)}
            </strong>
          </div>

        </div>

        <div className={styles.chart}>

          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={weeklyData}
              margin={{
                top: 15,
                right: 10,
                left: -15,
                bottom: 5
              }}
            >

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E5E7DC"
              />

              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: '#40543A',
                  fontSize: 12
                }}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{
                  fill: '#697762',
                  fontSize: 12
                }}
              />

              <Tooltip
                cursor={{ fill: '#F5F4DF' }}
                formatter={(value, name, item) => [
                  `${roundNumber(value)} kcal`,
                  item.payload.complete
                    ? 'Completed day'
                    : 'Partial day'
                ]}
              />

              <ReferenceLine
                y={calorieTarget}
                stroke="#B83346"
                strokeDasharray="5 5"
                ifOverflow="extendDomain"
              />

              <Bar
                dataKey="calories"
                radius={[6, 6, 0, 0]}
                maxBarSize={55}
              >
                {weeklyData.map(day => (
                  <Cell
                    key={day.date}
                    fill={
                      day.complete
                        ? '#C7D49A'
                        : '#F4B7C2'
                    }
                  />
                ))}
              </Bar>

            </BarChart>
          </ResponsiveContainer>

        </div>

        <div className={styles.legend}>

          <span>
            <i className={styles.completeLegend} />
            Completed day
          </span>

          <span>
            <i className={styles.partialLegend} />
            Partial day
          </span>

          <span>
            <i className={styles.targetLegend} />
            Daily target
          </span>

        </div>

        <p className={styles.weeklyNote}>
          {completedDays.length} of 7 days completed.
          Unlogged days do not contribute to your
          calorie bank.
        </p>

      </article>

    </section>
  )
}

export default Dashboard
