export const recipeCategories = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snacks", label: "Snacks" },
  { value: "other", label: "Other" }
];

export const shoppingCategories = [
  { value: "fruit_veg", label: "Fruits and veg" },
  { value: "meat_fish", label: "Meats and fish" },
  { value: "dairy_eggs", label: "Dairy and eggs" },
  { value: "chilled", label: "Chilled" },
  { value: "cupboard", label: "Cupboard" },
  { value: "drinks", label: "Drinks" },
  { value: "bakery", label: "Bakery" },
  { value: "confectionery", label: "Confectionery" },
  { value: "frozen", label: "Frozen" },
  { value: "toiletries", label: "Toiletries" },
  { value: "cleaning", label: "Cleaning" },
  { value: "other", label: "Other" },
];

export const ingredientUnits = [
  { value: "", label: "No unit" },
  { value: "g", label: "g" },
  { value: "kg", label: "kg" },
  { value: "ml", label: "ml" },
  { value: "l", label: "litres" },
  { value: "tsp", label: "tsp" },
  { value: "tbsp", label: "tbsp" },
  { value: "pinch", label: "Pinch" },
  { value: "handful", label: "Handful" },
  { value: "clove", label: "Clove" },
  { value: "tin", label: "Tin" },
  { value: "pack", label: "Pack" },
  { value: "slice", label: "Slice" },
  { value: "sprig", label: "Sprig" },
  { value: "bunch", label: "Bunch" },
  { value: "rash", label: "Rash" },
  { value: "scoop", label: "Scoop" }
];

// Get a readable recipe category
export function getRecipeCategoryLabel(value) {
  return (
    recipeCategories.find(
      (category) => category.value === value
    )?.label ?? "Other"
  );
}

// Get a readable shopping category
export function getShoppingCategoryLabel(value) {
  return (
    shoppingCategories.find(
      (category) => category.value === value
    )?.label ?? "Other"
  );
}

// Scale an ingredient to the requested servings
export function scaleIngredient(
  quantity,
  originalServings,
  requestedServings
) {
  if (quantity === null || quantity === undefined || quantity === "") {
    return null;
  }

  const original = Number(originalServings);
  const requested = Number(requestedServings);
  const amount = Number(quantity);

  if (
    !Number.isFinite(original) ||
    !Number.isFinite(requested) ||
    !Number.isFinite(amount) ||
    original <= 0 ||
    requested <= 0 ||
    amount <= 0
  ) {
    return null;
  }

  return (amount / original) * requested;
}

// Scale all ingredients in a recipe
export function scaleRecipeIngredients(
  recipe,
  requestedServings
) {
  return (recipe.ingredients ?? []).map((ingredient) => ({
    ...ingredient,
    quantity: scaleIngredient(
      ingredient.quantity,
      recipe.servings,
      requestedServings
    )
  }));
}

// Format ingredient quantities for display
export function formatIngredientQuantity(quantity, unit = "") {
  if (quantity === null || quantity === undefined || quantity === "") {
    return "";
  }

  const amount = Number(quantity);

  if (!Number.isFinite(amount)) return "";

  const formatted = Number(amount.toFixed(4));

  return `${formatted} ${unit}`.trim();
}