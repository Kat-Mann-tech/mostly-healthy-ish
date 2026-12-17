import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams
} from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Trash2,
  Save
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getRecipe, saveRecipe } from "../lib/recipes";

import {
  recipeCategories,
  shoppingCategories,
  ingredientUnits
} from "../utils/recipes";

import styles from "./RecipeForm.module.css";

const emptyRecipe = {
  name: "",
  category: "dinner",
  servings: "2",
  source_url: "",
  instructions: "",
  calories: "",
  protein: "",
  carbs: "",
  fibre: "",
  fat: ""
};

function createIngredient() {
  return {
    localId: crypto.randomUUID(),
    name: "",
    quantity: "",
    unit: "g",
    shopping_category: "other",
    notes: ""
  };
}

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" }
];

export default function RecipeForm() {
  const { user } = useAuth();
  const { recipeId } = useParams();
  const navigate = useNavigate();

  const isEditing = Boolean(recipeId);

  const [recipe, setRecipe] = useState({
    ...emptyRecipe
  });

  const [ingredients, setIngredients] = useState(
    () => [createIngredient()]
  );

  const [loading, setLoading] = useState(isEditing);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    setError("");
    setLoadFailed(false);

    if (!recipeId) {
      setRecipe({ ...emptyRecipe });
      setIngredients([createIngredient()]);
      setLoading(false);
      return;
    }

    async function loadRecipe() {
      setLoading(true);

      try {
        const data = await getRecipe(
          user.id,
          recipeId
        );

        if (!active) return;

        setRecipe({
          name: data.name,
          category: data.category,
          servings: String(data.servings),
          source_url: data.source_url ?? "",
          instructions: data.instructions ?? "",
          calories: String(data.calories),
          protein: String(data.protein ?? ""),
          carbs: String(data.carbs ?? ""),
          fibre: String(data.fibre ?? ""),
          fat: String(data.fat ?? "")
        });

        setIngredients(
          data.ingredients.length > 0
            ? data.ingredients.map((ingredient) => ({
                localId: ingredient.id,
                name: ingredient.name,
                quantity: String(
                  ingredient.quantity ?? ""
                ),
                unit: ingredient.unit,
                shopping_category:
                  ingredient.shopping_category,
                notes: ingredient.notes ?? ""
              }))
            : [createIngredient()]
        );
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load recipe."
          );
          setLoadFailed(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecipe();

    return () => {
      active = false;
    };
  }, [user?.id, recipeId]);

  function updateRecipe(field, value) {
    setRecipe((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  function updateIngredient(id, field, value) {
    setIngredients((previous) =>
      previous.map((ingredient) =>
        ingredient.localId === id
          ? { ...ingredient, [field]: value }
          : ingredient
      )
    );
  }

  function addIngredient() {
    setIngredients((previous) => [
      ...previous,
      createIngredient()
    ]);
  }

  function removeIngredient(id) {
    setIngredients((previous) =>
      previous.length > 1
        ? previous.filter(
            (ingredient) => ingredient.localId !== id
          )
        : previous
    );
  }

  function optionalNumber(value) {
    return value === "" ? null : Number(value);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving || !user?.id || loadFailed) return;

    setError("");

    const servings = Number(recipe.servings);
    const calories = Number(recipe.calories);

    if (!recipe.name.trim()) {
      setError("Please enter a recipe name.");
      return;
    }

    if (!Number.isInteger(servings) || servings < 1) {
      setError("Please enter a valid number of servings.");
      return;
    }

    if (
      recipe.calories === "" ||
      !Number.isFinite(calories) ||
      calories < 0
    ) {
      setError("Please enter calories per portion.");
      return;
    }

    for (const nutrient of nutrients) {
      const value = optionalNumber(
        recipe[nutrient.key]
      );

      if (
        value !== null &&
        (!Number.isFinite(value) || value < 0)
      ) {
        setError(
          `Please enter a valid ${nutrient.label.toLowerCase()} value.`
        );
        return;
      }
    }

    if (recipe.source_url.trim()) {
      try {
        const url = new URL(
          recipe.source_url.trim()
        );

        if (
          !["http:", "https:"].includes(url.protocol)
        ) {
          throw new Error("Invalid protocol");
        }
      } catch {
        setError(
          "Please enter a valid recipe website link."
        );
        return;
      }
    }

    if (
      ingredients.some(
        (ingredient) => !ingredient.name.trim()
      )
    ) {
      setError(
        "Please enter a name for every ingredient or remove unused rows."
      );
      return;
    }

    for (const ingredient of ingredients) {
      const quantity = optionalNumber(
        ingredient.quantity
      );

      if (
        quantity !== null &&
        (!Number.isFinite(quantity) || quantity <= 0)
      ) {
        setError(
          `Please enter a valid quantity for ${ingredient.name}.`
        );
        return;
      }
    }

    const recipeData = {
      name: recipe.name.trim(),
      category: recipe.category,
      servings,
      source_url: recipe.source_url.trim() || null,
      instructions:
        recipe.instructions.trim() || null,
      calories,
      protein: optionalNumber(recipe.protein),
      carbs: optionalNumber(recipe.carbs),
      fibre: optionalNumber(recipe.fibre),
      fat: optionalNumber(recipe.fat)
    };

    const ingredientData = ingredients.map(
      (ingredient) => ({
        name: ingredient.name.trim(),
        quantity: optionalNumber(
          ingredient.quantity
        ),
        unit:
          ingredient.quantity === ""
            ? ""
            : ingredient.unit,
        shopping_category:
          ingredient.shopping_category,
        notes: ingredient.notes.trim() || null
      })
    );

    setSaving(true);

    try {
      await saveRecipe(
        recipeData,
        ingredientData,
        recipeId ?? null
      );

      navigate("/recipes");
    } catch (err) {
      setError(
        err.message || "Unable to save recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p>Loading recipe...</p>;
  }

  if (loadFailed) {
    return (
      <div className={styles.formPage}>
        <Link
          to="/recipes"
          className={styles.backLink}
        >
          <ArrowLeft size={18} />
          Back to recipes
        </Link>

        <p className={styles.error} role="alert">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className={styles.formPage}>
      <Link
        to="/recipes"
        className={styles.backLink}
      >
        <ArrowLeft size={18} />
        Back to recipes
      </Link>

      <header className={styles.pageHeader}>
        <h1>
          {isEditing ? "Edit recipe" : "Add recipe"}
        </h1>
      </header>

      <form
        className={styles.recipeForm}
        onSubmit={handleSubmit}
      >
        <fieldset
          className={styles.formFields}
          disabled={saving}
        >
          {/* Recipe details */}

          <section className={styles.formCard}>
            <h2>Recipe details</h2>

            <label className={styles.field}>
              Recipe name

              <input
                type="text"
                value={recipe.name}
                placeholder="e.g. Chicken fajitas"
                onChange={(event) =>
                  updateRecipe(
                    "name",
                    event.target.value
                  )
                }
                required
              />
            </label>

            <div className={styles.twoColumns}>
              <label className={styles.field}>
                Category

                <select
                  value={recipe.category}
                  onChange={(event) =>
                    updateRecipe(
                      "category",
                      event.target.value
                    )
                  }
                >
                  {recipeCategories.map((category) => (
                    <option
                      key={category.value}
                      value={category.value}
                    >
                      {category.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                Servings

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={recipe.servings}
                  onChange={(event) =>
                    updateRecipe(
                      "servings",
                      event.target.value
                    )
                  }
                  required
                />
              </label>
            </div>

            <label className={styles.field}>
              Original recipe link (optional)

              <input
                type="url"
                placeholder="https://..."
                value={recipe.source_url}
                onChange={(event) =>
                  updateRecipe(
                    "source_url",
                    event.target.value
                  )
                }
              />
            </label>
          </section>

          {/* Ingredients */}

          <section className={styles.formCard}>
            <div className={styles.sectionHeading}>
              <h2>Ingredients</h2>

              <p>
                Enter ingredient quantities for all{" "}
                {recipe.servings || "your"}{" "}
                {Number(recipe.servings) === 1
                  ? "serving"
                  : "servings"}.
              </p>
            </div>

            <div className={styles.ingredientList}>
              {ingredients.map((ingredient, index) => (
                <div
                  key={ingredient.localId}
                  className={styles.ingredientCard}
                >
                  <div
                    className={styles.ingredientHeader}
                  >
                    <span>
                      Ingredient {index + 1}
                    </span>

                    <button
                      type="button"
                      className={styles.removeButton}
                      disabled={ingredients.length === 1}
                      aria-label={`Remove ingredient ${index + 1}`}
                      onClick={() =>
                        removeIngredient(
                          ingredient.localId
                        )
                      }
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <label className={styles.field}>
                    Ingredient name

                    <input
                      type="text"
                      placeholder="e.g. Chicken breast"
                      value={ingredient.name}
                      onChange={(event) =>
                        updateIngredient(
                          ingredient.localId,
                          "name",
                          event.target.value
                        )
                      }
                      required
                    />
                  </label>

                  <div className={styles.twoColumns}>
                    <label className={styles.field}>
                      Quantity

                      <input
                        type="number"
                        min="0.0001"
                        step="0.0001"
                        placeholder="Optional"
                        value={ingredient.quantity}
                        onChange={(event) =>
                          updateIngredient(
                            ingredient.localId,
                            "quantity",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label className={styles.field}>
                      Unit

                      <select
                        value={ingredient.unit}
                        onChange={(event) =>
                          updateIngredient(
                            ingredient.localId,
                            "unit",
                            event.target.value
                          )
                        }
                      >
                        {ingredientUnits.map((unit) => (
                          <option
                            key={unit.value}
                            value={unit.value}
                          >
                            {unit.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className={styles.field}>
                    Shopping category

                    <select
                      value={
                        ingredient.shopping_category
                      }
                      onChange={(event) =>
                        updateIngredient(
                          ingredient.localId,
                          "shopping_category",
                          event.target.value
                        )
                      }
                    >
                      {shoppingCategories.map(
                        (category) => (
                          <option
                            key={category.value}
                            value={category.value}
                          >
                            {category.label}
                          </option>
                        )
                      )}
                    </select>
                  </label>

                  <label className={styles.field}>
                    Notes (optional)

                    <input
                      type="text"
                      placeholder="e.g. Finely chopped, to taste"
                      value={ingredient.notes}
                      onChange={(event) =>
                        updateIngredient(
                          ingredient.localId,
                          "notes",
                          event.target.value
                        )
                      }
                    />
                  </label>
                </div>
              ))}
            </div>

            <button
              type="button"
              className={styles.outlineButton}
              onClick={addIngredient}
            >
              <Plus size={18} />
              Add ingredient
            </button>
          </section>

          {/* Instructions */}

          <section className={styles.formCard}>
            <h2>Instructions</h2>

            <label className={styles.field}>
              Cooking instructions (optional)

              <textarea
                rows="8"
                placeholder="Enter or paste your cooking instructions here..."
                value={recipe.instructions}
                onChange={(event) =>
                  updateRecipe(
                    "instructions",
                    event.target.value
                  )
                }
              />
            </label>
          </section>

          {/* Nutrition */}

          <section
            className={`${styles.formCard} ${styles.nutritionCard}`}
          >
            <div className={styles.sectionHeading}>
              <h2>Nutrition</h2>

              <p>
                Enter nutritional values for one
                portion, not the whole recipe.
              </p>
            </div>

            <label className={styles.field}>
              Calories (kcal)

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0"
                value={recipe.calories}
                onChange={(event) =>
                  updateRecipe(
                    "calories",
                    event.target.value
                  )
                }
                required
              />
            </label>

            <div className={styles.twoColumns}>
              {nutrients.map((nutrient) => (
                <label
                  key={nutrient.key}
                  className={styles.field}
                >
                  {nutrient.label} (g)

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Optional"
                    value={recipe[nutrient.key]}
                    onChange={(event) =>
                      updateRecipe(
                        nutrient.key,
                        event.target.value
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </section>
        </fieldset>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.formActions}>
          <Link
            to="/recipes"
            className={styles.cancelButton}
          >
            Cancel
          </Link>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={saving}
          >
            <Save size={18} />

            {saving
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Save recipe"}
          </button>
        </div>
      </form>
    </div>
  );
}