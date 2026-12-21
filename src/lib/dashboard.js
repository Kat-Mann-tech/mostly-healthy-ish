import { supabase } from './supabase'
import { getWeekDates } from '../utils/dates'

export async function getDashboardData(userId, today) {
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
      .select('first_name, weight_unit, distance_unit')
      .eq('id', userId)
      .single(),

    supabase
      .from('user_targets')
      .select(`
        calories,
        protein,
        carbs,
        fibre,
        fat,
        steps,
        track_protein,
        track_carbs,
        track_fibre,
        track_fat
      `)
      .eq('user_id', userId)
      .single(),

    supabase
      .from('daily_logs')
      .select(`
        id,
        log_date,
        weight_kg,
        steps,
        rest_day,
        is_complete,
        food_entries (
          daily_log_id,
          quantity,
          calories,
          protein,
          carbs,
          fibre,
          fat
        ),
        exercise_entries (
          exercise_type,
          custom_name,
          distance_km
        )
      `)
      .eq('user_id', userId)
      .gte('log_date', weekStart)
      .lte('log_date', weekEnd)
      .eq('food_entries.user_id', userId)
      .eq('exercise_entries.user_id', userId)
      .order('log_date', { ascending: true })
      .order('created_at', {
        referencedTable: 'exercise_entries',
        ascending: true
      })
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

  const foodEntries = logs.flatMap(
    log => log.food_entries || []
  )

  const todayLog = logs.find(
    log => log.log_date === today
  )

  const exercises = todayLog?.exercise_entries || []

  const dailyLogs = logs.map(log => ({
    id: log.id,
    log_date: log.log_date,
    weight_kg: log.weight_kg,
    steps: log.steps,
    rest_day: log.rest_day,
    is_complete: log.is_complete
  }))

  return {
    profile: profileResult.data,
    targets: targetsResult.data,
    dailyLogs,
    foodEntries,
    exercises
  }
}