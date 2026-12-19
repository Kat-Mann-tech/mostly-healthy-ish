import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ShoppingBasket,
  Plus,
  Search,
  Heart,
  ChevronRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

import {
  getRecipes,
  toggleRecipeFavourite
} from "../lib/recipes";

import {
  recipeCategories,
  getRecipeCategoryLabel
} from "../utils/recipes";

import styles from "./Recipes.module.css";

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" }
];

export default function Recipes() {
  const { user } = useAuth();

  const [recipes, setRecipes] = useState([]);
  const [targets, setTargets] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingFavourite, setSavingFavourite] = useState(null);

  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadRecipes() {
      setLoading(true);
      setError("");

      try {
        const [recipeData, targetResult] = await Promise.all([
          getRecipes(user.id),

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
          setRecipes(recipeData);
          setTargets(targetResult.data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load recipes.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRecipes();

    return () => {
      active = false;
    };
  }, [user?.id]);

  async function handleFavourite(recipe) {
    if (savingFavourite) return;

    setSavingFavourite(recipe.id);
    setError("");

    try {
      const updated = await toggleRecipeFavourite(
        user.id,
        recipe.id,
        !recipe.is_favourite
      );

      setRecipes((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update favourite.");
    } finally {
      setSavingFavourite(null);
    }
  }

  const enabledNutrients = nutrients.filter(
    (nutrient) => targets?.[`track_${nutrient.key}`] ?? true
  );

  const filteredRecipes = recipes.filter((recipe) => {
    const matchesSearch = recipe.name
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesCategory =
      category === "all" ||
      (category === "favourites" && recipe.is_favourite) ||
      recipe.category === category;

    return matchesSearch && matchesCategory;
  });

  const filters = [
    { value: "all", label: "All" },
    ...recipeCategories,
    { value: "favourites", label: "Favourites" }
  ];

  return (
    <div className={styles.recipesPage}>
      <header className={styles.pageHeader}>
        <div>
          <h1>My recipes</h1>
          <p>That's hot.</p>
        </div>

        <Link
          to="/recipes/new"
          className={styles.primaryButton}
        >
          <Plus size={18} />
          Add recipe
        </Link>
      </header>

      <div className={styles.quickLinks}>
        <Link
          to="/recipes/meal-planner"
          className={`${styles.quickLink} ${styles.matcha}`}
        >
          <div className={styles.quickLinkHeader}>
            <CalendarDays size={26} />
            <ChevronRight size={20} />
          </div>

          <div>
            <h2>Meal planner</h2>
          </div>
        </Link>

        <Link
          to="/recipes/shopping-list"
          className={`${styles.quickLink} ${styles.blush}`}
        >
          <div className={styles.quickLinkHeader}>
            <ShoppingBasket size={26} />
            <ChevronRight size={20} />
          </div>

          <div>
            <h2>Shopping list</h2>
          </div>
        </Link>
      </div>

      <section className={styles.library}>
        <div className={styles.sectionHeading}>
          <h2>Recipe book</h2>

          <span>
            {recipes.length}{" "}
            {recipes.length === 1 ? "recipe" : "recipes"}
          </span>
        </div>

        <div className={styles.searchBox}>
          <Search size={20} />

          <input
            type="search"
            placeholder="Search recipes..."
            aria-label="Search recipes"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className={styles.filters}>
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={category === filter.value}
              className={
                category === filter.value
                  ? styles.activeFilter
                  : styles.filterButton
              }
              onClick={() => setCategory(filter.value)}
            >
              {filter.value === "favourites" && (
                <Heart size={14} />
              )}

              {filter.label}
            </button>
          ))}
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {loading ? (
          <div className={styles.emptyState}>
            <p>Loading your recipes...</p>
          </div>
        ) : !error && recipes.length === 0 ? (
          <div className={styles.emptyState}>
            <BookOpen size={40} strokeWidth={1.5} />

            <h2>No recipes added yet.</h2>

            <Link
              to="/recipes/new"
              className={styles.primaryButton}
            >
              <Plus size={18} />
              Add your first recipe
            </Link>
          </div>
        ) : filteredRecipes.length === 0 && !error ? (
          <div className={styles.emptyState}>
            <Search size={32} strokeWidth={1.5} />
            <h2>No recipes found.</h2>
            <p>Try a different search or category.</p>
          </div>
        ) : (
          <div className={styles.recipeGrid}>
            {filteredRecipes.map((recipe) => (
              <article
                key={recipe.id}
                className={styles.recipeCard}
              >
                <div className={styles.recipeCardHeader}>
                  <div>
                    <span className={styles.categoryLabel}>
                      {getRecipeCategoryLabel(
                        recipe.category
                      )}
                    </span>

                    <Link
                      to={`/recipes/${recipe.id}`}
                      className={styles.recipeTitle}
                    >
                      <h3>{recipe.name}</h3>
                    </Link>
                  </div>

                  <button
                    type="button"
                    className={styles.favouriteButton}
                    aria-label={
                      recipe.is_favourite
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    aria-pressed={recipe.is_favourite}
                    disabled={savingFavourite !== null}
                    onClick={() => handleFavourite(recipe)}
                  >
                    <Heart
                      size={22}
                      fill={
                        recipe.is_favourite
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                </div>

                <p className={styles.calories}>
                  {Math.round(Number(recipe.calories))} kcal
                  <span> per portion</span>
                </p>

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

                <div className={styles.recipeCardFooter}>
                  <span>
                    Serves {recipe.servings}
                  </span>

                  <Link
                    to={`/recipes/${recipe.id}`}
                    className={styles.viewRecipe}
                  >
                    View recipe
                    <ChevronRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}