
import {
  shoppingCategories,
  scaleRecipeIngredients,
  formatIngredientQuantity,
} from "./recipes";

import { parseDateKey } from "./dates";

// Normalise names for ingredient matching
function normaliseName(name) {
  return String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// Convert compatible units into a common unit
function normaliseQuantity(quantity, unit = "") {
  const cleanUnit = unit.trim().toLowerCase();

  if (quantity == null || quantity === "") {
    return {
      quantity: null,
      unit: cleanUnit,
    };
  }

  const amount = Number(quantity);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid ingredient quantity.");
  }

  switch (cleanUnit) {
    case "kg":
      return {
        quantity: amount * 1000,
        unit: "g",
      };

    case "l":
      return {
        quantity: amount * 1000,
        unit: "ml",
      };

    default:
      return {
        quantity: amount,
        unit: cleanUnit,
      };
  }
}

// Format quantities for the shopping list
function formatShoppingQuantity(quantity, unit) {
  if (quantity == null) return "";

  if (unit === "g" && quantity >= 1000) {
    return formatIngredientQuantity(
      quantity / 1000,
      "kg"
    );
  }

  if (unit === "ml" && quantity >= 1000) {
    return formatIngredientQuantity(
      quantity / 1000,
      "l"
    );
  }

  return formatIngredientQuantity(quantity, unit);
}

// Check that a shopping category is valid
function getValidCategory(category) {
  return shoppingCategories.some(
    (item) => item.value === category
  )
    ? category
    : "other";
}

// Format the day and meal for ingredient sources
export function formatMealSource(entry) {
  const day = parseDateKey(
    entry.plan_date
  ).toLocaleDateString("en-GB", {
    weekday: "long",
  });

  const mealLabels = {
    breakfast: "Breakfast",
    lunch: "Lunch",
    dinner: "Dinner",
    snacks: "Snacks",
  };

  return `${day} – ${
    mealLabels[entry.meal_type] || entry.meal_type
  }`;
}

// Prepare the generation review screen
export function prepareShoppingSelections(
  mealEntries,
  recipes
) {
  const recipeSelections = new Map();
  const foodSelections = new Map();

  const recipesById = new Map(
    recipes.map((recipe) => [recipe.id, recipe])
  );

  for (const entry of mealEntries) {
    const recipe = recipesById.get(entry.recipe_id);

    if (recipe) {
      if (!recipeSelections.has(recipe.id)) {
        recipeSelections.set(recipe.id, {
          id: recipe.id,
          recipe,
          name: recipe.name,
          selected: true,
          portions: 0,
          meals: [],
        });
      }

      const selection = recipeSelections.get(recipe.id);

      selection.portions += Number(entry.portions ?? 1);

      selection.meals.push({
        entry_id: entry.id,
        name: entry.name,
        date: entry.plan_date,
        meal_type: entry.meal_type,
        label: formatMealSource(entry),
        portions: Number(entry.portions ?? 1),
      });
    } else {
      const key = entry.food_id
        ? `food-${entry.food_id}`
        : `name-${normaliseName(entry.name)}`;

      if (!foodSelections.has(key)) {
        foodSelections.set(key, {
          id: key,
          name: entry.name,
          selected: true,
          meals: [],
        });
      }

      foodSelections.get(key).meals.push({
        entry_id: entry.id,
        name: entry.name,
        date: entry.plan_date,
        meal_type: entry.meal_type,
        label: formatMealSource(entry),
        portions: Number(entry.portions ?? 1),
        portion_description:
          entry.portion_description || "1 portion",
      });
    }
  }

  return {
    recipes: [...recipeSelections.values()],
    foods: [...foodSelections.values()],
  };
}

// Generate shopping list items
export function generateShoppingItems(
  recipeSelections,
  foodSelections
) {
  const ingredients = new Map();

  for (const selection of recipeSelections) {
    if (!selection.selected) continue;

    const portions = Number(selection.portions);

    if (!Number.isFinite(portions) || portions <= 0) {
      throw new Error(
        `Please enter valid cooking portions for ${selection.name}.`
      );
    }

    const scaledIngredients = scaleRecipeIngredients(
      selection.recipe,
      portions
    );

    for (const ingredient of scaledIngredients) {
      const category = getValidCategory(
        ingredient.shopping_category
      );

      const normalised = normaliseQuantity(
        ingredient.quantity,
        ingredient.unit || ""
      );

      const notes = ingredient.notes?.trim() || "";

      // Only combine compatible ingredients.
      // Unknown quantities remain separate from known ones.
      const key = JSON.stringify([
        normaliseName(ingredient.name),
        normalised.unit,
        category,
        normaliseName(notes),
        normalised.quantity === null
          ? "unknown"
          : "known",
      ]);

      if (!ingredients.has(key)) {
        ingredients.set(key, {
          name: ingredient.name.trim(),
          quantity: normalised.quantity,
          unit: normalised.unit,
          shopping_category: category,
          source_type: "recipe",
          sources: [],
          is_edited: false,
        });
      } else if (normalised.quantity !== null) {
        ingredients.get(key).quantity +=
          normalised.quantity;
      }

      ingredients.get(key).sources.push({
        type: "recipe",
        recipe_id: selection.recipe.id,
        name: selection.recipe.name,
        quantity: formatShoppingQuantity(
          normalised.quantity,
          normalised.unit
        ),
        cooking_portions: portions,
        meals: selection.meals,
        notes,
      });
    }
  }

  const recipeItems = [...ingredients.values()].map(
    (ingredient) => ({
      name: ingredient.name,

      quantity: formatShoppingQuantity(
        ingredient.quantity,
        ingredient.unit
      ),

      shopping_category:
        ingredient.shopping_category,

      source_type: "recipe",
      sources: ingredient.sources,
      is_edited: false,
    })
  );

  // Foods without ingredient lists are added individually.
  // Do not assume shopping pack sizes from diary portions.
  const foodItems = foodSelections
    .filter((selection) => selection.selected)
    .map((selection) => ({
      name: selection.name,
      quantity: "",
      shopping_category: "other",
      source_type: "food",
      is_edited: false,

      sources: selection.meals.map((meal) => ({
        type: "food",
        name: meal.name,
        date: meal.date,
        meal_type: meal.meal_type,
        label: meal.label,
        portions: meal.portions,
        portion_description: meal.portion_description,
      })),
    }));

  return [...recipeItems, ...foodItems].map(
    (item, index) => ({
      ...item,
      sort_order: index,
    })
  );
}

// Group items in supermarket category order
export function groupShoppingItems(items) {
  return shoppingCategories
    .map((category) => ({
      ...category,

      items: items
        .filter(
          (item) =>
            getValidCategory(
              item.shopping_category
            ) === category.value
        )
        .sort((a, b) =>
          a.name.localeCompare(b.name, "en-GB")
        ),
    }))
    .filter((category) => category.items.length > 0);
}

// Create a plain text shopping list for copying
export function formatShoppingListText(items) {
  const groups = groupShoppingItems(items);

  return groups
    .map((group) => {
      const lines = group.items.map((item) =>
        item.quantity?.trim()
          ? `${item.name} – ${item.quantity.trim()}`
          : item.name
      );

      return [
        group.label.toUpperCase(),
        ...lines,
      ].join("\n");
    })
    .join("\n\n");
}
