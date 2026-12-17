import { supabase } from "./supabase";

// Get all saved recipes
export async function getRecipes(userId) {
  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (error) throw error;

  return data ?? [];
}

// Get a single recipe and its ingredients
export async function getRecipe(userId, recipeId) {
  const [recipeResult, ingredientsResult] = await Promise.all([
    supabase
      .from("recipes")
      .select("*")
      .eq("user_id", userId)
      .eq("id", recipeId)
      .single(),

    supabase
      .from("recipe_ingredients")
      .select("*")
      .eq("user_id", userId)
      .eq("recipe_id", recipeId)
      .order("sort_order", { ascending: true })
  ]);

  if (recipeResult.error) throw recipeResult.error;
  if (ingredientsResult.error) throw ingredientsResult.error;

  return {
    ...recipeResult.data,
    ingredients: ingredientsResult.data ?? []
  };
}

// Get all recipes with their ingredients
export async function getRecipesWithIngredients(userId) {
  const { data, error } = await supabase
    .from("recipes")
    .select("*, ingredients:recipe_ingredients(*)")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((recipe) => ({
    ...recipe,
    ingredients: (recipe.ingredients ?? []).sort(
      (a, b) => a.sort_order - b.sort_order
    )
  }));
}

// Update favourite status
export async function toggleRecipeFavourite(
  userId,
  recipeId,
  isFavourite
) {
  const { data, error } = await supabase
    .from("recipes")
    .update({
      is_favourite: isFavourite,
      updated_at: new Date().toISOString()
    })
    .eq("user_id", userId)
    .eq("id", recipeId)
    .select()
    .single();

  if (error) throw error;

  return data;
}

// Delete a recipe
export async function deleteRecipe(userId, recipeId) {
  const { error } = await supabase
    .from("recipes")
    .delete()
    .eq("user_id", userId)
    .eq("id", recipeId);

  if (error) throw error;
}

// Create or update a recipe and its ingredients
export async function saveRecipe(
  recipe,
  ingredients,
  recipeId = null
) {
  const { data, error } = await supabase.rpc(
    "save_recipe",
    {
      p_recipe_id: recipeId,
      p_recipe: recipe,
      p_ingredients: ingredients
    }
  );

  if (error) throw error;

  return data;
}