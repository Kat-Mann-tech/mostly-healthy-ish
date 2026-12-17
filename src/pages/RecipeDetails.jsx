import { useEffect, useState } from "react";
import {
  Link,
  useParams,
  useNavigate
} from "react-router-dom";

import {
  ArrowLeft,
  Heart,
  Pencil,
  Trash2,
  Minus,
  Plus,
  ExternalLink,
  Users
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

import {
  getRecipe,
  toggleRecipeFavourite,
  deleteRecipe
} from "../lib/recipes";

import {
  getRecipeCategoryLabel,
  scaleRecipeIngredients,
  formatIngredientQuantity
} from "../utils/recipes";

import styles from "./RecipeDetails.module.css";

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" }
];

export default function RecipeDetails() {
  const { user } = useAuth();
  const { recipeId } = useParams();
  const navigate = useNavigate();

  const [recipe, setRecipe] = useState(null);
  const [targets, setTargets] = useState(null);
  const [portions, setPortions] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user?.id || !recipeId) return;

    let active = true;

    async function loadRecipe() {
      setLoading(true);
      setError("");

      try {
        const [recipeData, targetResult] =
          await Promise.all([
            getRecipe(user.id, recipeId),

            supabase
              .from("user_targets")
              .select("*")
              .eq("user_id", user.id)
              .single()
          ]);

        if (targetResult.error) {
          throw targetResult.error;
        }

        if (active) {
          setRecipe(recipeData);
          setTargets(targetResult.data);
          setPortions(recipeData.servings);
        }
      } catch (err) {
        if (active) {
          setRecipe(null);
          setError(
            err.message || "Unable to load recipe."
          );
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

  async function handleFavourite() {
    if (saving || !recipe) return;

    setSaving(true);
    setError("");

    try {
      const updated = await toggleRecipeFavourite(
        user.id,
        recipe.id,
        !recipe.is_favourite
      );

      setRecipe((previous) => ({
        ...previous,
        is_favourite: updated.is_favourite
      }));
    } catch (err) {
      setError(
        err.message || "Unable to update favourite."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (saving || !recipe) return;

    const confirmed = window.confirm(
      `Delete "${recipe.name}"? Your previous diary entries will not be affected.`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await deleteRecipe(user.id, recipe.id);
      navigate("/recipes", { replace: true });
    } catch (err) {
      setError(
        err.message || "Unable to delete recipe."
      );
    } finally {
      setSaving(false);
    }
  }

  function getSafeSourceUrl(value) {
    if (!value) return null;

    try {
      const url = new URL(value);

      return ["http:", "https:"].includes(url.protocol)
        ? url.href
        : null;
    } catch {
      return null;
    }
  }

  if (loading) {
    return <p>Loading recipe...</p>;
  }

  if (!recipe) {
    return (
      <div className={styles.detailsPage}>
        <Link
          to="/recipes"
          className={styles.backLink}
        >
          <ArrowLeft size={18} />
          Back to recipes
        </Link>

        <p className={styles.error} role="alert">
          {error || "Recipe not found."}
        </p>
      </div>
    );
  }

  const enabledNutrients = nutrients.filter(
    (nutrient) =>
      targets?.[`track_${nutrient.key}`] ?? true
  );

  const scaledIngredients = scaleRecipeIngredients(
    recipe,
    portions
  );

  const sourceUrl = getSafeSourceUrl(
    recipe.source_url
  );

  return (
    <div className={styles.detailsPage}>
      <Link
        to="/recipes"
        className={styles.backLink}
      >
        <ArrowLeft size={18} />
        Back to recipes
      </Link>

      {/* Recipe header */}

      <header className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <span className={styles.categoryLabel}>
            {getRecipeCategoryLabel(recipe.category)}
          </span>

          <h1>{recipe.name}</h1>

          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.sourceLink}
            >
              Original recipe
              <ExternalLink size={14} />
            </a>
          )}
        </div>

        <button
          type="button"
          className={styles.favouriteButton}
          onClick={handleFavourite}
          disabled={saving}
          aria-label={
            recipe.is_favourite
              ? "Remove from favourites"
              : "Add to favourites"
          }
          aria-pressed={recipe.is_favourite}
        >
          <Heart
            size={26}
            fill={
              recipe.is_favourite
                ? "currentColor"
                : "none"
            }
          />
        </button>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {/* Nutrition */}

      <section className={styles.nutritionCard}>
        <div className={styles.sectionHeading}>
          <h2>Nutrition</h2>
          <p>Per portion</p>
        </div>

        <div className={styles.calories}>
          {Math.round(Number(recipe.calories))}
          <span> kcal</span>
        </div>

        {enabledNutrients.length > 0 && (
          <div className={styles.nutrients}>
            {enabledNutrients.map((nutrient) => (
              <div key={nutrient.key}>
                <span>{nutrient.label}</span>

                <strong>
                  {recipe[nutrient.key] == null
                    ? "—"
                    : `${Number(
                        Number(
                          recipe[nutrient.key]
                        ).toFixed(1)
                      )}g`}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Ingredients and portion scaling */}

      <section className={styles.card}>
        <h2>Ingredients</h2>

        <div className={styles.portionSelector}>
          <div className={styles.portionLabel}>
            <Users size={22} />

            <div>
              <strong>Cooking for</strong>
              <p>Adjust your portions</p>
            </div>
          </div>

          <div className={styles.portionControls}>
            <button
              type="button"
              aria-label="Decrease portions"
              disabled={portions <= 1}
              onClick={() =>
                setPortions((previous) =>
                  Math.max(1, previous - 1)
                )
              }
            >
              <Minus size={18} />
            </button>

            <strong aria-live="polite">
              {portions}
            </strong>

            <button
              type="button"
              aria-label="Increase portions"
              onClick={() =>
                setPortions((previous) => previous + 1)
              }
            >
              <Plus size={18} />
            </button>
          </div>
        </div>

        {portions !== recipe.servings && (
          <button
            type="button"
            className={styles.resetButton}
            onClick={() =>
              setPortions(recipe.servings)
            }
          >
            Reset to original {recipe.servings}{" "}
            {recipe.servings === 1
              ? "portion"
              : "portions"}
          </button>
        )}

        <ul className={styles.ingredientList}>
          {scaledIngredients.map((ingredient) => (
            <li key={ingredient.id}>
              <div className={styles.ingredientName}>
                <span>{ingredient.name}</span>

                {ingredient.notes && (
                  <small>{ingredient.notes}</small>
                )}
              </div>

              <strong className={styles.quantity}>
                {formatIngredientQuantity(
                  ingredient.quantity,
                  ingredient.unit
                )}
              </strong>
            </li>
          ))}
        </ul>
      </section>

      {/* Cooking instructions */}

      <section className={styles.card}>
        <h2>Instructions</h2>

        {recipe.instructions ? (
          <div className={styles.instructions}>
            {recipe.instructions}
          </div>
        ) : (
          <p className={styles.muted}>
            No cooking instructions added yet.
          </p>
        )}

        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.sourceLink}
          >
            View original recipe
            <ExternalLink size={14} />
          </a>
        )}
      </section>

      {/* Edit and delete */}

      <div className={styles.actions}>
        <Link
          to={`/recipes/${recipe.id}/edit`}
          className={styles.editButton}
        >
          <Pencil size={18} />
          Edit recipe
        </Link>

        <button
          type="button"
          className={styles.deleteButton}
          onClick={handleDelete}
          disabled={saving}
        >
          <Trash2 size={18} />
          Delete recipe
        </button>
      </div>
    </div>
  );
}