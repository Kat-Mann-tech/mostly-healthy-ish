import { supabase } from "./supabase";

// Retrieve planned meals for a selected week
export async function getMealPlan(userId, startDate, endDate) {
  const { data, error } = await supabase
    .from("meal_plan_entries")
    .select("*")
    .eq("user_id", userId)
    .gte("plan_date", startDate)
    .lte("plan_date", endDate)
    .order("plan_date", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data || [];
}

// Validate optional nutritional values
function optionalNutrition(value, label) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0 ||
    number > 99999999.99
  ) {
    throw new Error(`Please enter valid ${label}.`);
  }

  return number;
}

// Add or update a planned meal
export async function savePlannedMeal(
  userId,
  meal,
  entryId = null
) {
  if (!meal.name?.trim()) {
    throw new Error("Please enter a meal name.");
  }

  const validMealTypes = [
    "breakfast",
    "lunch",
    "dinner",
    "snacks",
  ];

  if (!validMealTypes.includes(meal.meal_type)) {
    throw new Error("Please select a meal type.");
  }

  const portions = Number(meal.portions ?? 1);

  if (
    !Number.isFinite(portions) ||
    portions <= 0 ||
    portions > 999999
  ) {
    throw new Error(
      "Please enter a valid portion quantity."
    );
  }

  if (meal.food_id && meal.recipe_id) {
    throw new Error(
      "A meal cannot be linked to both a food and a recipe."
    );
  }

  const values = {
    plan_date: meal.plan_date,
    meal_type: meal.meal_type,
    name: meal.name.trim(),

    food_id: meal.food_id || null,
    recipe_id: meal.recipe_id || null,

    portion_description:
      meal.portion_description?.trim() || "1 portion",

    portions,

    calories: optionalNutrition(
      meal.calories,
      "calories"
    ),

    protein: optionalNutrition(
      meal.protein,
      "protein"
    ),

    carbs: optionalNutrition(
      meal.carbs,
      "carbohydrates"
    ),

    fibre: optionalNutrition(
      meal.fibre,
      "fibre"
    ),

    fat: optionalNutrition(
      meal.fat,
      "fat"
    ),

    sort_order: meal.sort_order ?? 0,

    updated_at: new Date().toISOString(),
  };

  // Update an existing planned meal
  if (entryId) {
    const { data, error } = await supabase
      .from("meal_plan_entries")
      .update(values)
      .eq("id", entryId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) throw error;

    return data;
  }

  // Create a new planned meal
  const { data, error } = await supabase
    .from("meal_plan_entries")
    .insert({
      ...values,
      user_id: userId,
    })
    .select("*")
    .single();

  if (error) throw error;

  return data;
}

// Remove an individual planned meal
export async function deletePlannedMeal(
  userId,
  entryId
) {
  const { error } = await supabase
    .from("meal_plan_entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", userId)
    .select("id")
    .single();

  if (error) throw error;
}