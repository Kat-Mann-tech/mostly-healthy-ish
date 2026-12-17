import { useEffect, useRef, useState } from "react";

import {
  X,
  Search,
  Plus,
  ChevronDown,
  ChevronUp,
  Utensils,
  CookingPot,
  Settings,
} from "lucide-react";

import { getSavedFoods, saveFood, addFoodEntry } from "../lib/diary";
import { getRecipes } from "../lib/recipes";

import { formatDate } from "../utils/dates";

import styles from "./AddFoodModal.module.css";
import ManageFoodsModal from "./ManageFoodsModal";

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" },
];

const mealLabels = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks & drinks",
};

const emptyFood = {
  name: "",
  portion_description: "",
  calories: "",
  protein: "",
  carbs: "",
  fibre: "",
  fat: "",
};

function optionalNumber(value) {
  if (value === "" || value == null) return null;

  return Number(value);
}

function AddFoodModal({ userId, date, mealType, targets, onClose, onAdded }) {
  const dialogRef = useRef(null);

  const [tab, setTab] = useState("foods");
  const [foods, setFoods] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [recipesLoading, setRecipesLoading] = useState(false);
  const [recipesError, setRecipesError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedFood, setSelectedFood] = useState(null);

  const [food, setFood] = useState({ ...emptyFood });
  const [quantity, setQuantity] = useState("1");

  const [saveToLibrary, setSaveToLibrary] = useState(true);

  const [savedFoodId, setSavedFoodId] = useState(null);

  const [showExtra, setShowExtra] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showManageFoods, setShowManageFoods] = useState(false);

  const [libraryRefresh, setLibraryRefresh] = useState(0);

  // Open the native modal
  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Retrieve the user's food library
  useEffect(() => {
    let active = true;

    async function loadFoods() {
      setLoading(true);
      try {
        const data = await getSavedFoods(userId);

        if (active) {
          setFoods(data);
        }
      } catch (error) {
        if (active) setError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadFoods();

    return () => {
      active = false;
    };
  }, [userId, libraryRefresh]);
  // Retrieve the user's saved recipes
  useEffect(() => {
    let active = true;

    async function loadRecipes() {
      setRecipesLoading(true);
      setRecipesError("");

      try {
        const data = await getRecipes(userId);

        if (active) {
          setRecipes(data);
        }
      } catch (error) {
        if (active) {
          setRecipesError(error.message || "Unable to load recipes.");
        }
      } finally {
        if (active) {
          setRecipesLoading(false);
        }
      }
    }

    loadRecipes();

    return () => {
      active = false;
    };
  }, [userId]);

  const enabledNutrients = nutrients.filter(
    (nutrient) => targets[`track_${nutrient.key}`],
  );

  const additionalNutrients = nutrients.filter(
    (nutrient) => !targets[`track_${nutrient.key}`],
  );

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
    item.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const previewFood = tab === "new" ? food : selectedFood;

  const previewQuantity = Number(quantity);

  const previewCalories = Number(previewFood?.calories || 0) * previewQuantity;

  function changeTab(nextTab) {
    setTab(nextTab);
    setSelectedFood(null);
    setQuantity("1");
    setSearch("");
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

  function selectFood(item) {
    setSelectedFood(item);
    setQuantity("1");
    setError("");
  }

  function renderNutrientInput(nutrient) {
    return (
      <div className={styles.field} key={nutrient.key}>
        <label htmlFor={`food-${nutrient.key}`}>{nutrient.label} (g)</label>

        <input
          id={`food-${nutrient.key}`}
          type="number"
          inputMode="decimal"
          min="0"
          max="99999999.99"
          step="0.01"
          placeholder="Optional"
          value={food[nutrient.key]}
          onChange={(event) => updateFood(nutrient.key, event.target.value)}
          disabled={saving}
        />
      </div>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    setError("");

    const amount = Number(quantity);

    if (!Number.isFinite(amount) || amount <= 0 || amount > 999999) {
      setError("Please enter a valid portion quantity.");
      return;
    }

    let foodData;
    let foodId = null;
    let recipeId = null;

    if (tab === "foods") {
      if (!selectedFood) {
        setError("Please select a food.");
        return;
      }

      foodData = selectedFood;

      if (selectedFood.source === "recipe") {
        recipeId = selectedFood.id;
      } else {
        foodId = selectedFood.id;
      }
    } else if (tab === "new") {
    } else if (tab === "new") {
      if (!food.name.trim()) {
        setError("Please enter a food name.");
        return;
      }

      if (
        food.calories === "" ||
        !Number.isFinite(Number(food.calories)) ||
        Number(food.calories) < 0
      ) {
        setError("Please enter valid calories.");
        return;
      }

      foodData = {
        name: food.name.trim(),
        portion_description: food.portion_description.trim() || "1 portion",
        calories: Number(food.calories),
        protein: optionalNumber(food.protein),
        carbs: optionalNumber(food.carbs),
        fibre: optionalNumber(food.fibre),
        fat: optionalNumber(food.fat),
      };

      for (const nutrient of nutrients) {
        const value = foodData[nutrient.key];

        if (value !== null && (!Number.isFinite(value) || value < 0)) {
          setError("Please enter valid nutritional values.");
          return;
        }
      }
    } else {
      return;
    }

    setSaving(true);

    try {
      if (tab === "new" && saveToLibrary) {
        if (savedFoodId) {
          foodId = savedFoodId;
        } else {
          const savedFood = await saveFood(userId, foodData);

          foodId = savedFood.id;

          setSavedFoodId(savedFood.id);

          setFoods((previous) =>
            [...previous, savedFood].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
          );
        }
      }

      await addFoodEntry({
        userId,
        date,
        mealType,
        food: foodData,
        quantity: amount,
        foodId,
        recipeId,
      });

      onAdded();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="add-food-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!saving) onClose();
      }}
    >
      <div className={styles.modalContent}>
        <header className={styles.header}>
          <div>
            <h2 id="add-food-title">Add food</h2>

            <p>
              {mealLabels[mealType]}
              {" · "}
              {formatDate(date)}
            </p>
          </div>

          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close add food"
            onClick={onClose}
            disabled={saving}
          >
            <X size={23} />
          </button>
        </header>

        <div className={styles.tabs}>
          {[
            ["foods", "My foods"],
            ["new", "New food"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              className={`${styles.tab} ${tab === key ? styles.activeTab : ""}`}
              onClick={() => changeTab(key)}
              disabled={saving}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          {/* Saved food library */}
          {tab === "foods" && (
            <>
              <div className={styles.searchWrapper}>
                <Search size={19} />

                <input
                  type="search"
                  aria-label="Search my foods"
                  placeholder="Search my foods..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  disabled={saving}
                />
              </div>

              <div className={styles.libraryToolbar}>
                <span>
                  {combinedFoods.length}
                  {combinedFoods.length === 1 ? " saved item" : " saved items"}
                </span>

                <button
                  type="button"
                  className={styles.manageFoodsButton}
                  onClick={() => {
                    setSelectedFood(null);
                    setError("");
                    setShowManageFoods(true);
                  }}
                  disabled={saving || loading}
                >
                  <Settings size={16} />
                  Manage foods
                </button>
              </div>

              {loading || recipesLoading ? (
                <p role="status">Loading your foods...</p>
              ) : recipesError ? (
                <div className={styles.error} role="alert">
                  {recipesError}
                </div>
              ) : filteredFoods.length === 0 ? (
                <div className={styles.emptyState}>
                  <Utensils size={32} />

                  <h3>{search ? "No matching foods" : "No saved foods yet"}</h3>

                  <p>Add a food to start building your personal library.</p>

                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => changeTab("new")}
                  >
                    <Plus size={17} />
                    Create a food
                  </button>
                </div>
              ) : (
                <div className={styles.foodList}>
                  {filteredFoods.map((item) => (
                    <button
                      key={`${item.source}-${item.id}`}
                      type="button"
                      aria-pressed={
                        selectedFood?.id === item.id &&
                        selectedFood?.source === item.source
                      }
                      className={`${styles.foodOption} ${
                        selectedFood?.id === item.id &&
                        selectedFood?.source === item.source
                          ? styles.selectedFood
                          : ""
                      }`}
                      onClick={() => selectFood(item)}
                      disabled={saving}
                    >
                      <div>
                        <strong>
                          {item.name}

                          {item.source === "recipe" && (
                            <CookingPot
                              size={15}
                              className={styles.recipeIcon}
                              aria-label="Recipe"
                            />
                          )}
                        </strong>

                        <span>{item.portion_description}</span>
                      </div>

                      <strong>{Number(item.calories)} kcal</strong>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Create a new food */}
          {tab === "new" && (
            <>
              <div className={styles.field}>
                <label htmlFor="food-name">Food name</label>

                <input
                  id="food-name"
                  type="text"
                  placeholder="e.g. Egg & avocado toast"
                  value={food.name}
                  onChange={(event) => updateFood("name", event.target.value)}
                  disabled={saving}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="food-portion">Portion description</label>

                <input
                  id="food-portion"
                  type="text"
                  placeholder="e.g. 1 slice, 30g or 1 mug (optional)"
                  value={food.portion_description}
                  onChange={(event) =>
                    updateFood("portion_description", event.target.value)
                  }
                  disabled={saving}
                />
              </div>

              <h3 className={styles.sectionTitle}>Nutrition per portion</h3>

              <div className={styles.field}>
                <label htmlFor="food-calories">Calories (kcal)</label>

                <input
                  id="food-calories"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="99999999.99"
                  step="0.01"
                  placeholder="0"
                  value={food.calories}
                  onChange={(event) =>
                    updateFood("calories", event.target.value)
                  }
                  disabled={saving}
                  required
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
                    onClick={() => setShowExtra((previous) => !previous)}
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
                      {additionalNutrients.map(renderNutrientInput)}
                    </div>
                  )}
                </>
              )}

              <p className={styles.note}>
                Leave nutritional values blank if you don't know them.
              </p>

              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(event) => setSaveToLibrary(event.target.checked)}
                  disabled={saving}
                />
                Save to my food library
              </label>
            </>
          )}

          {/* Quantity and nutrition preview */}
          {(tab === "new" ||
            (tab === "foods" &&
              selectedFood &&
              !loading &&
              !recipesLoading &&
              !recipesError)) && (
            <>
              <div className={styles.quantitySection}>
                <div className={styles.field}>
                  <label htmlFor="food-quantity">Number of portions</label>

                  <input
                    id="food-quantity"
                    type="number"
                    inputMode="decimal"
                    min="0.0001"
                    max="999999"
                    step="0.0001"
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    disabled={saving}
                    required
                  />
                </div>

                <p className={styles.note}>
                  Use 0.5 for half a portion, or 2 for two portions.
                </p>
              </div>

              <div className={styles.preview}>
                <span>Total for this entry</span>

                <strong className={styles.previewCalories}>
                  {Math.round(previewCalories || 0)} kcal
                </strong>

                {enabledNutrients.length > 0 && (
                  <div className={styles.previewNutrients}>
                    {enabledNutrients.map((nutrient) => {
                      const value = previewFood?.[nutrient.key];

                      const total =
                        value == null || value === ""
                          ? null
                          : Number(value) * previewQuantity;

                      return (
                        <div key={nutrient.key}>
                          <span>{nutrient.label}</span>

                          <strong>
                            {total === null ? "—" : `${total.toFixed(1)}g`}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className={styles.submitButton}
                disabled={saving}
              >
                <Plus size={19} />

                {saving
                  ? "Adding food..."
                  : `Add to ${mealLabels[mealType].toLowerCase()}`}
              </button>
            </>
          )}
        </form>
      </div>

      {showManageFoods && (
        <ManageFoodsModal
          userId={userId}
          targets={targets}
          onClose={() => {
            setShowManageFoods(false);
            setSelectedFood(null);
            setLibraryRefresh((previous) => previous + 1);
          }}
        />
      )}
    </dialog>
  );
}

export default AddFoodModal;
