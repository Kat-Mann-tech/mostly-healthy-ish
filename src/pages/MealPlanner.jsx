
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Plus,
  Pencil,
  Trash2,
  CookingPot,
  ShoppingBasket,
  Search,
  Info,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { getRecipes } from "../lib/recipes";
import { getSavedFoods, saveFood } from "../lib/diary";

import {
  getMealPlan,
  savePlannedMeal,
  deletePlannedMeal,
} from "../lib/mealPlanner";

import {
  calculatePlannedNutrition,
  formatPlannedNutrition,
} from "../utils/mealPlanner";

import {
  getToday,
  getWeekStart,
  getWeekDates,
  addDays,
  parseDateKey,
} from "../utils/dates";

import styles from "./MealPlanner.module.css";

const mealTypes = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snacks", label: "Snacks" },
];

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" },
];

const emptyFood = {
  name: "",
  portion_description: "",
  calories: "",
  protein: "",
  carbs: "",
  fibre: "",
  fat: "",
};

function getMealLabel(value) {
  return (
    mealTypes.find((meal) => meal.value === value)?.label ||
    value
  );
}

function formatWeekDate(date) {
  return parseDateKey(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}

function optionalNumber(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  return Number(value);
}

function MealPlanner() {
  const { user } = useAuth();

  const [weekStart, setWeekStart] = useState(
    () => getWeekStart(getToday())
  );

  const [entries, setEntries] = useState([]);
  const [foods, setFoods] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [targets, setTargets] = useState(null);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [activeDate, setActiveDate] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);

  const [mealType, setMealType] = useState("breakfast");
  const [source, setSource] = useState("foods");

  const [search, setSearch] = useState("");
  const [selectedFood, setSelectedFood] = useState(null);

  const [food, setFood] = useState({ ...emptyFood });
  const [quantity, setQuantity] = useState("1");

  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [savedFoodId, setSavedFoodId] = useState(null);
  const [showExtra, setShowExtra] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  const weekDates = getWeekDates(weekStart);
  const weekEnd = addDays(weekStart, 6);

  const isCurrentWeek =
    weekStart === getWeekStart(getToday());

  // Load the meal plan, food library, recipes and targets
  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadPlanner() {
      setLoading(true);
      setLoadFailed(false);
      setError("");

      try {
        const [
          mealData,
          foodData,
          recipeData,
          targetResult,
        ] = await Promise.all([
          getMealPlan(
            user.id,
            weekStart,
            addDays(weekStart, 6)
          ),
          getSavedFoods(user.id),
          getRecipes(user.id),
          supabase
            .from("user_targets")
            .select("*")
            .eq("user_id", user.id)
            .single(),
        ]);

        if (targetResult.error) {
          throw targetResult.error;
        }

        if (active) {
          setEntries(mealData);
          setFoods(foodData);
          setRecipes(recipeData);
          setTargets(targetResult.data);
        }
      } catch (error) {
        if (active) {
          setError(
            error.message || "Unable to load your meal plan."
          );
          setLoadFailed(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPlanner();

    return () => {
      active = false;
    };
  }, [user?.id, weekStart, refreshKey]);

  // Combine saved foods and recipes
  const combinedFoods = [
    ...foods.map((item) => ({
      ...item,
      source: "food",
    })),

    ...recipes.map((item) => ({
      ...item,
      source: "recipe",
      portion_description: "1 portion",
    })),
  ].sort((a, b) => a.name.localeCompare(b.name));

  const filteredFoods = combinedFoods.filter((item) =>
    item.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const enabledNutrients = nutrients.filter(
    (nutrient) =>
      targets?.[`track_${nutrient.key}`] ?? true
  );

  const additionalNutrients = nutrients.filter(
    (nutrient) =>
      !(targets?.[`track_${nutrient.key}`] ?? true)
  );

  const previewFood =
    source === "new" ? food : selectedFood;

  const previewQuantity = Number(quantity);

  function getPreviewValue(key) {
    const value = previewFood?.[key];

    if (
      value == null ||
      value === "" ||
      !Number.isFinite(previewQuantity) ||
      previewQuantity <= 0
    ) {
      return null;
    }

    const total = Number(value) * previewQuantity;

    return Number.isFinite(total) ? total : null;
  }

  function resetFoodForm() {
    setSearch("");
    setSelectedFood(null);
    setFood({ ...emptyFood });
    setQuantity("1");
    setSaveToLibrary(false);
    setSavedFoodId(null);
    setShowExtra(false);
  }

  function closeForm() {
    setActiveDate(null);
    setEditingEntry(null);
    setMealType("breakfast");
    setSource("foods");
    setError("");
    resetFoodForm();
  }

  function changeWeek(nextWeek) {
    if (saving || nextWeek === weekStart) return;

    closeForm();
    setLoading(true);
    setEntries([]);
    setWeekStart(nextWeek);
  }

  function openAddMeal(date) {
    resetFoodForm();

    setEditingEntry(null);
    setActiveDate(date);
    setMealType("breakfast");
    setSource("foods");
    setError("");
  }

  function openEditMeal(entry) {
    resetFoodForm();

    setActiveDate(entry.plan_date);
    setEditingEntry(entry);
    setMealType(entry.meal_type);
    setQuantity(String(entry.portions ?? 1));
    setError("");

    const linkedFood = combinedFoods.find((item) =>
      item.source === "recipe"
        ? item.id === entry.recipe_id
        : item.id === entry.food_id
    );

    if (linkedFood) {
      setSource("foods");

      // Retain the nutrition originally saved in the plan.
      // Older entries without nutrition use the library values.
      const hasNutrition = [
        "calories",
        "protein",
        "carbs",
        "fibre",
        "fat",
      ].some((key) => entry[key] != null);

      setSelectedFood({
        ...linkedFood,
        name: entry.name,
        portion_description:
          entry.portion_description ||
          linkedFood.portion_description,

        calories: hasNutrition
          ? entry.calories
          : linkedFood.calories,

        protein: hasNutrition
          ? entry.protein
          : linkedFood.protein,

        carbs: hasNutrition
          ? entry.carbs
          : linkedFood.carbs,

        fibre: hasNutrition
          ? entry.fibre
          : linkedFood.fibre,

        fat: hasNutrition
          ? entry.fat
          : linkedFood.fat,
      });

      setSearch(linkedFood.name);
    } else {
      setSource("new");

      setFood({
        name: entry.name,
        portion_description:
          entry.portion_description || "",
        calories: entry.calories ?? "",
        protein: entry.protein ?? "",
        carbs: entry.carbs ?? "",
        fibre: entry.fibre ?? "",
        fat: entry.fat ?? "",
      });
    }
  }

  function changeSource(nextSource) {
    if (nextSource === source) return;

    setSource(nextSource);
    resetFoodForm();
    setError("");
  }

  function selectFood(item) {
    setSelectedFood(item);
    setQuantity("1");
    setError("");
  }

  function updateFood(field, value) {
    setFood((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSavedFoodId(null);
    setError("");
  }

  async function handleSave(event) {
    event.preventDefault();

    if (saving || !activeDate) return;

    setError("");

    const amount = Number(quantity);

    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > 999999
    ) {
      setError("Please enter a valid portion quantity.");
      return;
    }

    let foodData;
    let foodId = null;
    let recipeId = null;

    if (source === "foods") {
      if (!selectedFood) {
        setError("Please select a food or recipe.");
        return;
      }

      foodData = {
        name: selectedFood.name,
        portion_description:
          selectedFood.portion_description || "1 portion",
        calories: selectedFood.calories,
        protein: selectedFood.protein,
        carbs: selectedFood.carbs,
        fibre: selectedFood.fibre,
        fat: selectedFood.fat,
      };

      if (selectedFood.source === "recipe") {
        recipeId = selectedFood.id;
      } else {
        foodId = selectedFood.id;
      }
    } else {
      if (!food.name.trim()) {
        setError("Please enter a food name.");
        return;
      }

      foodData = {
        name: food.name.trim(),
        portion_description:
          food.portion_description.trim() || "1 portion",
        calories: optionalNumber(food.calories),
        protein: optionalNumber(food.protein),
        carbs: optionalNumber(food.carbs),
        fibre: optionalNumber(food.fibre),
        fat: optionalNumber(food.fat),
      };

      for (const key of [
        "calories",
        "protein",
        "carbs",
        "fibre",
        "fat",
      ]) {
        const value = foodData[key];

        if (
          value !== null &&
          (
            !Number.isFinite(value) ||
            value < 0 ||
            value > 99999999.99
          )
        ) {
          setError("Please enter valid nutritional values.");
          return;
        }
      }

      if (
        saveToLibrary &&
        foodData.calories === null
      ) {
        setError(
          "Please enter calories to save this food to your library."
        );
        return;
      }
    }

    setSaving(true);

    try {
      // Optionally save a new food to the reusable library
      if (source === "new" && saveToLibrary) {
        if (savedFoodId) {
          foodId = savedFoodId;
        } else {
          const savedFood = await saveFood(
            user.id,
            foodData
          );

          foodId = savedFood.id;
          setSavedFoodId(savedFood.id);

          setFoods((previous) =>
            [...previous, savedFood].sort((a, b) =>
              a.name.localeCompare(b.name)
            )
          );
        }
      }

      const dayEntries = entries.filter(
        (entry) => entry.plan_date === activeDate
      );

      const nextSortOrder =
        dayEntries.reduce(
          (highest, entry) =>
            Math.max(highest, entry.sort_order),
          -1
        ) + 1;

      await savePlannedMeal(
        user.id,
        {
          ...foodData,
          plan_date: activeDate,
          meal_type: mealType,
          food_id: foodId,
          recipe_id: recipeId,
          portions: amount,
          sort_order:
            editingEntry?.sort_order ?? nextSortOrder,
        },
        editingEntry?.id || null
      );

      closeForm();
      setLoading(true);
      setRefreshKey((previous) => previous + 1);
    } catch (error) {
      setError(
        error.message || "Unable to save your meal."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(entry) {
    if (saving) return;

    const confirmed = window.confirm(
      `Remove "${entry.name}" from your meal plan?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await deletePlannedMeal(user.id, entry.id);

      if (editingEntry?.id === entry.id) {
        closeForm();
      }

      setEntries((previous) =>
        previous.filter((item) => item.id !== entry.id)
      );
    } catch (error) {
      setError(
        error.message || "Unable to remove this meal."
      );
    } finally {
      setSaving(false);
    }
  }

  function getDayEntries(date) {
    return entries
      .filter((entry) => entry.plan_date === date)
      .sort((a, b) => {
        const first = mealTypes.findIndex(
          (meal) => meal.value === a.meal_type
        );

        const second = mealTypes.findIndex(
          (meal) => meal.value === b.meal_type
        );

        return (
          first - second ||
          a.sort_order - b.sort_order
        );
      });
  }

  function renderNutrientInput(nutrient) {
    return (
      <div
        className={styles.field}
        key={nutrient.key}
      >
        <label htmlFor={`planned-${nutrient.key}`}>
          {nutrient.label} (g)
        </label>

        <input
          id={`planned-${nutrient.key}`}
          type="number"
          inputMode="decimal"
          min="0"
          max="99999999.99"
          step="0.01"
          placeholder="Optional"
          value={food[nutrient.key]}
          onChange={(event) =>
            updateFood(
              nutrient.key,
              event.target.value
            )
          }
          disabled={saving}
        />
      </div>
    );
  }

  function renderFoodLibrary() {
    return (
      <>
        <div className={styles.searchWrapper}>
          <Search size={18} />

          <input
            type="search"
            placeholder="Search my foods..."
            aria-label="Search my foods"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            disabled={saving}
          />
        </div>

        <span className={styles.libraryCount}>
          {combinedFoods.length} saved{" "}
          {combinedFoods.length === 1
            ? "item"
            : "items"}
        </span>

        {filteredFoods.length === 0 ? (
          <div className={styles.emptyLibrary}>
            <p className={styles.emptyText}>
              {search
                ? "No matching foods or recipes."
                : "You haven't saved any foods yet."}
            </p>

            <button
              type="button"
              className={styles.addMealButton}
              onClick={() => changeSource("new")}
              disabled={saving}
            >
              <Plus size={16} />
              New food
            </button>
          </div>
        ) : (
          <div className={styles.foodList}>
            {filteredFoods.map((item) => {
              const isSelected =
                selectedFood?.id === item.id &&
                selectedFood?.source === item.source;

              return (
                <button
                  key={`${item.source}-${item.id}`}
                  type="button"
                  aria-pressed={isSelected}
                  className={`${styles.foodOption} ${
                    isSelected
                      ? styles.selectedFood
                      : ""
                  }`}
                  onClick={() => selectFood(item)}
                  disabled={saving}
                >
                  <div className={styles.foodOptionDetails}>
                    <div className={styles.mealName}>
                      <strong>{item.name}</strong>

                      {item.source === "recipe" && (
                        <CookingPot
                          size={15}
                          className={styles.recipeIcon}
                          aria-label="Recipe"
                        />
                      )}
                    </div>

                    <span>
                      {item.portion_description}
                    </span>
                  </div>

                  <strong className={styles.foodCalories}>
                    {item.calories == null
                      ? "—"
                      : `${Number(item.calories)} kcal`}
                  </strong>
                </button>
              );
            })}
          </div>
        )}
      </>
    );
  }

  function renderNewFood() {
    return (
      <>
        <div className={styles.field}>
          <label htmlFor="planned-food-name">
            Food name
          </label>

          <input
            id="planned-food-name"
            type="text"
            placeholder="e.g. Beans on toast"
            value={food.name}
            onChange={(event) =>
              updateFood("name", event.target.value)
            }
            disabled={saving}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="planned-portion">
            Portion description
          </label>

          <input
            id="planned-portion"
            type="text"
            placeholder="e.g. 1 slice, 30g or 1 portion"
            value={food.portion_description}
            onChange={(event) =>
              updateFood(
                "portion_description",
                event.target.value
              )
            }
            disabled={saving}
          />
        </div>

        <h3 className={styles.sectionTitle}>
          Nutrition per portion
        </h3>

        <div className={styles.field}>
          <label htmlFor="planned-calories">
            Calories (kcal)
          </label>

          <input
            id="planned-calories"
            type="number"
            inputMode="decimal"
            min="0"
            max="99999999.99"
            step="0.01"
            placeholder={
              saveToLibrary ? "Required" : "Optional"
            }
            value={food.calories}
            onChange={(event) =>
              updateFood(
                "calories",
                event.target.value
              )
            }
            required={saveToLibrary}
            disabled={saving}
          />
        </div>

        {enabledNutrients.length > 0 && (
          <div className={styles.nutrientGrid}>
            {enabledNutrients.map(renderNutrientInput)}
          </div>
        )}

        {additionalNutrients.length > 0 && (
          <>
            <button
              type="button"
              className={styles.extraButton}
              onClick={() =>
                setShowExtra((previous) => !previous)
              }
              aria-expanded={showExtra}
              disabled={saving}
            >
              {showExtra ? (
                <ChevronUp size={17} />
              ) : (
                <ChevronDown size={17} />
              )}

              Additional nutritional information
            </button>

            {showExtra && (
              <div className={styles.nutrientGrid}>
                {additionalNutrients.map(
                  renderNutrientInput
                )}
              </div>
            )}
          </>
        )}

        <p className={styles.note}>
          Leave nutritional values blank if you
          don't know them.
        </p>

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={saveToLibrary}
            onChange={(event) =>
              setSaveToLibrary(event.target.checked)
            }
            disabled={saving}
          />

          Save to my food library
        </label>

        {saveToLibrary && (
          <p className={styles.note}>
            Calories are required to save this food
            for future use.
          </p>
        )}
      </>
    );
  }

  function renderNutritionPreview() {
    const calories = getPreviewValue("calories");

    return (
      <>
        <div className={styles.field}>
          <label htmlFor="planned-quantity">
            Number of portions
          </label>

          <input
            id="planned-quantity"
            type="number"
            inputMode="decimal"
            min="0.0001"
            max="999999"
            step="0.0001"
            value={quantity}
            onChange={(event) =>
              setQuantity(event.target.value)
            }
            disabled={saving}
            required
          />
        </div>

        <p className={styles.note}>
          Use 0.5 for half a portion, or 2 for
          two portions.
        </p>

        <div className={styles.preview}>
          <span>Total for this meal</span>

          <strong className={styles.previewCalories}>
            {calories === null
              ? "—"
              : `${Math.round(calories)} kcal`}
          </strong>

          {enabledNutrients.length > 0 && (
            <div className={styles.previewNutrients}>
              {enabledNutrients.map((nutrient) => {
                const total = getPreviewValue(
                  nutrient.key
                );

                return (
                  <div key={nutrient.key}>
                    <span>{nutrient.label}</span>

                    <strong>
                      {total === null
                        ? "—"
                        : `${total.toFixed(1)}g`}
                    </strong>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </>
    );
  }

  function renderMealForm() {
    const canSave =
      source === "foods"
        ? Boolean(selectedFood)
        : Boolean(food.name.trim());

    return (
      <form
        className={styles.mealForm}
        onSubmit={handleSave}
      >
        <div className={styles.formHeader}>
          <h3>
            {editingEntry ? "Edit meal" : "Add meal"}
          </h3>

          <button
            type="button"
            className={styles.iconButton}
            onClick={closeForm}
            aria-label="Cancel editing meal"
            disabled={saving}
          >
            <X size={19} />
          </button>
        </div>

        <div className={styles.field}>
          <label htmlFor="planned-meal-type">
            Meal
          </label>

          <select
            id="planned-meal-type"
            value={mealType}
            onChange={(event) =>
              setMealType(event.target.value)
            }
            disabled={saving}
          >
            {mealTypes.map((meal) => (
              <option
                key={meal.value}
                value={meal.value}
              >
                {meal.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.sourceTabs}>
          <button
            type="button"
            aria-pressed={source === "foods"}
            className={
              source === "foods"
                ? styles.activeSource
                : ""
            }
            onClick={() => changeSource("foods")}
            disabled={saving}
          >
            My foods
          </button>

          <button
            type="button"
            aria-pressed={source === "new"}
            className={
              source === "new"
                ? styles.activeSource
                : ""
            }
            onClick={() => changeSource("new")}
            disabled={saving}
          >
            New food
          </button>
        </div>

        {source === "foods"
          ? renderFoodLibrary()
          : renderNewFood()}

        {(source === "new" || selectedFood) &&
          renderNutritionPreview()}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={closeForm}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={saving || !canSave}
          >
            {saving
              ? "Saving..."
              : editingEntry
                ? "Save changes"
                : "Add meal"}
          </button>
        </div>
      </form>
    );
  }

  function renderDailyNutrition(dayEntries) {
    if (dayEntries.length === 0) return null;

    const totals =
      calculatePlannedNutrition(dayEntries);

    const visibleKeys = [
      "calories",
      ...enabledNutrients.map(
        (nutrient) => nutrient.key
      ),
    ];

    const incomplete = visibleKeys.some(
      (key) => totals[key].incomplete
    );

    return (
      <div className={styles.dailyNutrition}>
        <span className={styles.summaryLabel}>
          Planned nutrition
        </span>

        <strong className={styles.dailyCalories}>
          {formatPlannedNutrition(
            totals.calories,
            0,
            "kcal"
          )}
        </strong>

        {enabledNutrients.length > 0 && (
          <div className={styles.dailyNutrients}>
            {enabledNutrients.map((nutrient) => (
              <div
                key={nutrient.key}
                className={styles.dailyNutrient}
              >
                <span>{nutrient.label}</span>

                <strong>
                  {formatPlannedNutrition(
                    totals[nutrient.key],
                    1,
                    "g"
                  )}
                </strong>
              </div>
            ))}
          </div>
        )}

        {incomplete && (
          <div className={styles.incompleteNote}>
            <Info size={14} />

            <span>
              Some nutritional information is missing.
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Link
        to="/recipes"
        className={styles.backLink}
      >
        <ArrowLeft size={18} />
        Back to recipes
      </Link>

      <header className={styles.header}>
        <div>
          <h1>Meal planner</h1>
          <p>What's for dinner?</p>
        </div>

        <Link
          to={`/recipes/shopping-list?week=${weekStart}`}
          className={styles.primaryButton}
        >
          <ShoppingBasket size={19} />
          Shopping list
        </Link>
      </header>

      <section className={styles.weekNavigation}>
        <button
          type="button"
          className={styles.navigationButton}
          onClick={() =>
            changeWeek(addDays(weekStart, -7))
          }
          aria-label="Previous week"
          disabled={saving}
        >
          <ChevronLeft size={23} />
        </button>

        <div className={styles.weekDetails}>
          <h2>
            {formatWeekDate(weekStart)}
            {" – "}
            {formatWeekDate(weekEnd)}
          </h2>

          <span>
            {isCurrentWeek
              ? "This week"
              : parseDateKey(weekEnd).getFullYear()}
          </span>
        </div>

        <button
          type="button"
          className={styles.navigationButton}
          onClick={() =>
            changeWeek(addDays(weekStart, 7))
          }
          aria-label="Next week"
          disabled={saving}
        >
          <ChevronRight size={23} />
        </button>
      </section>

      {!isCurrentWeek && (
        <button
          type="button"
          className={styles.todayButton}
          onClick={() =>
            changeWeek(getWeekStart(getToday()))
          }
          disabled={saving}
        >
          Back to this week
        </button>
      )}

      {error && !activeDate && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p role="status">
          Loading your meal plan...
        </p>
      ) : loadFailed ? (
        <button
          type="button"
          className={styles.cancelButton}
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
        >
          Try again
        </button>
      ) : (
        <div className={styles.daysGrid}>
          {weekDates.map((date) => {
            const dayEntries = getDayEntries(date);
            const isToday = date === getToday();

            return (
              <section
                key={date}
                className={styles.dayCard}
              >
                <header
                  className={`${styles.dayHeader} ${
                    isToday ? styles.todayHeader : ""
                  }`}
                >
                  <h2>
                    {parseDateKey(date).toLocaleDateString(
                      "en-GB",
                      { weekday: "long" }
                    )}
                  </h2>

                  <span>{formatWeekDate(date)}</span>
                </header>

                <div className={styles.dayContent}>
                  {dayEntries.length === 0 &&
                    activeDate !== date && (
                      <p className={styles.emptyText}>
                        Nothing planned yet.
                      </p>
                    )}

                  {dayEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className={styles.mealRow}
                    >
                      <div className={styles.mealDetails}>
                        <span className={styles.mealLabel}>
                          {getMealLabel(entry.meal_type)}
                        </span>

                        <div className={styles.mealName}>
                          <strong>{entry.name}</strong>

                          {entry.recipe_id && (
                            <CookingPot
                              size={15}
                              className={styles.recipeIcon}
                              aria-label="Recipe"
                            />
                          )}
                        </div>

                        <span className={styles.mealPortion}>
                          {Number(entry.portions)} ×{" "}
                          {entry.portion_description ||
                            "1 portion"}
                        </span>
                      </div>

                      <div className={styles.mealCalories}>
                        {entry.calories == null
                          ? "—"
                          : `${Math.round(
                              Number(entry.calories) *
                              Number(entry.portions)
                            )} kcal`}
                      </div>

                      <div className={styles.mealActions}>
                        <button
                          type="button"
                          className={styles.iconButton}
                          onClick={() =>
                            openEditMeal(entry)
                          }
                          aria-label={`Edit ${entry.name}`}
                          disabled={saving}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          className={`${styles.iconButton} ${styles.deleteButton}`}
                          onClick={() =>
                            handleDelete(entry)
                          }
                          aria-label={`Remove ${entry.name}`}
                          disabled={saving}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {activeDate === date ? (
                    renderMealForm()
                  ) : (
                    <button
                      type="button"
                      className={styles.addMealButton}
                      onClick={() => openAddMeal(date)}
                      disabled={saving}
                    >
                      <Plus size={18} />
                      Add meal
                    </button>
                  )}

                  {renderDailyNutrition(dayEntries)}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MealPlanner;
