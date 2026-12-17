
import { supabase } from './supabase'

// Get a user's saved food library
export async function getSavedFoods(userId) {
  const { data, error } = await supabase
    .from('foods')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true })

  if (error) throw error

  return data || []
}

// Get or create a daily log
export async function getOrCreateDailyLog(userId, date) {
  const { data: existingLog, error: lookupError } =
    await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('log_date', date)
      .maybeSingle()

  if (lookupError) throw lookupError

  if (existingLog) return existingLog

  const { data, error } = await supabase
    .from('daily_logs')
    .upsert(
      {
        user_id: userId,
        log_date: date
      },
      {
        onConflict: 'user_id,log_date',
        ignoreDuplicates: true
      }
    )
    .select('*')
    .maybeSingle()

  if (error) throw error

  if (data) return data

  // Retrieve the record if it was created elsewhere
  const { data: log, error: logError } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .single()

  if (logError) throw logError

  return log
}

// Save a reusable food
export async function saveFood(userId, food) {
  const { data, error } = await supabase
    .from('foods')
    .insert({
      user_id: userId,
      name: food.name,
      portion_description: food.portion_description,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fibre: food.fibre,
      fat: food.fat
    })
    .select('*')
    .single()

  if (error) throw error

  return data
}

// Add a food or recipe to the diary
export async function addFoodEntry({
  userId,
  date,
  mealType,
  food,
  quantity = 1,
  foodId = null,
  recipeId = null
}) {
  const dailyLog = await getOrCreateDailyLog(
    userId,
    date
  )

  if (dailyLog.is_complete) {
    throw new Error(
      'Please reopen this day before adding more food.'
    )
  }

  if (foodId && recipeId) {
    throw new Error(
      'An entry cannot be linked to both a food and a recipe.'
    )
  }

  const { data, error } = await supabase
    .from('food_entries')
    .insert({
      user_id: userId,
      daily_log_id: dailyLog.id,
      food_id: foodId,
      recipe_id: recipeId,
      meal_type: mealType,
      name: food.name,
      portion_description: food.portion_description,
      quantity,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fibre: food.fibre,
      fat: food.fat
    })
    .select('*')
    .single()

  if (error) throw error

  return data
}


// Update an existing diary entry
export async function updateFoodEntry(
  userId,
  entryId,
  food
) {
  const { data, error } = await supabase
    .from('food_entries')
    .update({
      name: food.name,
      meal_type: food.meal_type,
      portion_description: food.portion_description,
      quantity: food.quantity,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fibre: food.fibre,
      fat: food.fat,
      updated_at: new Date().toISOString()
    })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  return data
}

// Delete an individual diary entry
export async function deleteFoodEntry(userId, entryId) {
  const { error } = await supabase
    .from('food_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId)
    .select('id')
    .single()

  if (error) throw error
}


// Update a saved food in the food library
export async function updateSavedFood(
  userId,
  foodId,
  food
) {
  const { data, error } = await supabase
    .from('foods')
    .update({
      name: food.name,
      portion_description: food.portion_description,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fibre: food.fibre,
      fat: food.fat,
      updated_at: new Date().toISOString()
    })
    .eq('id', foodId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  return data
}

// Delete a saved food from the food library
export async function deleteSavedFood(userId, foodId) {
  const { error } = await supabase
    .from('foods')
    .delete()
    .eq('id', foodId)
    .eq('user_id', userId)
    .select('id')
    .single()

  if (error) throw error
}


async function updateDailyMeasurement(
  userId,
  date,
  measurement,
  value
) {
  const dailyLog = await getOrCreateDailyLog(
    userId,
    date
  )

  if (dailyLog.is_complete) {
    throw new Error(
      'Please reopen this day before making changes.'
    )
  }

  const { data, error } = await supabase
    .from('daily_logs')
    .update({
      [measurement]: value,
      updated_at: new Date().toISOString()
    })
    .eq('id', dailyLog.id)
    .eq('user_id', userId)
    .eq('is_complete', false)
    .select('*')
    .single()

  if (error) throw error

  return data
}

// Save or remove weight
export async function saveWeight(
  userId,
  date,
  weightKg
) {
  return updateDailyMeasurement(
    userId,
    date,
    'weight_kg',
    weightKg
  )
}

// Save or remove steps
export async function saveSteps(
  userId,
  date,
  steps
) {
  return updateDailyMeasurement(
    userId,
    date,
    'steps',
    steps
  )
}

export async function getExerciseEntries(userId, dailyLogId) {
  const { data, error } = await supabase
    .from("exercise_entries")
    .select("*")
    .eq("user_id", userId)
    .eq("daily_log_id", dailyLogId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data || [];
}

export async function saveExercise({ userId, date, exercise, entryId = null }) {
  const dailyLog = await getOrCreateDailyLog(userId, date);

  if (dailyLog.is_complete) {
    throw new Error("Please reopen this day before making changes.");
  }

  if (dailyLog.rest_day) {
    throw new Error("Please unmark this rest day before adding exercise.");
  }

  const values = {
    exercise_type: exercise.exercise_type,
    custom_name: exercise.custom_name,
    distance_km: exercise.distance_km,
    duration_seconds: exercise.duration_seconds,
    notes: exercise.notes,
    updated_at: new Date().toISOString(),
  };

  if (entryId) {
    const { data, error } = await supabase
      .from("exercise_entries")
      .update(values)
      .eq("id", entryId)
      .eq("user_id", userId)
      .eq("daily_log_id", dailyLog.id)
      .select("*")
      .single();

    if (error) throw error;

    return data;
  }

  const { data, error } = await supabase
    .from("exercise_entries")
    .insert({
      ...values,
      user_id: userId,
      daily_log_id: dailyLog.id,
    })
    .select("*")
    .single();

  if (error) throw error;

  return data;
}

export async function deleteExercise(userId, date, entryId) {
  const dailyLog = await getOrCreateDailyLog(userId, date);

  if (dailyLog.is_complete) {
    throw new Error("Please reopen this day before making changes.");
  }

  const { error } = await supabase
    .from("exercise_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", userId)
    .eq("daily_log_id", dailyLog.id)
    .select("id")
    .single();

  if (error) throw error;
}

export async function saveRestDay(userId, date, restDay) {
  const dailyLog = await getOrCreateDailyLog(userId, date);

  if (dailyLog.is_complete) {
    throw new Error("Please reopen this day before making changes.");
  }

  if (restDay) {
    const exercises = await getExerciseEntries(userId, dailyLog.id);

    if (exercises.length > 0) {
      throw new Error(
        "Remove your exercise entries before marking this as a rest day.",
      );
    }
  }

  const { data, error } = await supabase
    .from("daily_logs")
    .update({
      rest_day: restDay,
      updated_at: new Date().toISOString(),
    })
    .eq("id", dailyLog.id)
    .eq("user_id", userId)
    .eq("is_complete", false)
    .select("*")
    .single();

  if (error) throw error;

  return data;
}


export async function setDayComplete(
  userId,
  date,
  isComplete
) {
  const dailyLog = await getOrCreateDailyLog(
    userId,
    date
  )

  const { data, error } = await supabase
    .from('daily_logs')
    .update({
      is_complete: isComplete,
      updated_at: new Date().toISOString()
    })
    .eq('id', dailyLog.id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw error

  return data
}




