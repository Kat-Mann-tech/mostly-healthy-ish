
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ShoppingBasket,
  CalendarDays,
  CookingPot,
  Minus,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

import {
  getOrCreateShoppingList,
  getShoppingListItems,
  addShoppingItem,
  updateShoppingItem,
  deleteShoppingItem,
  importShoppingItems,
  hasImportedWeek,
  clearShoppingList,
} from "../lib/shoppingList";

import { getMealPlan } from "../lib/mealPlanner";
import { getRecipesWithIngredients } from "../lib/recipes";

import {
  prepareShoppingSelections,
  generateShoppingItems,
  groupShoppingItems,
  formatShoppingListText,
} from "../utils/shoppingList";

import { shoppingCategories } from "../utils/recipes";

import {
  getToday,
  getWeekStart,
  addDays,
  parseDateKey,
} from "../utils/dates";

import styles from "./ShoppingList.module.css";

const emptyItem = {
  name: "",
  quantity: "",
  shopping_category: "other",
};

function formatWeek(weekStart) {
  const start = parseDateKey(weekStart);
  const end = parseDateKey(addDays(weekStart, 6));

  const options = {
    day: "numeric",
    month: "short",
  };

  return `${start.toLocaleDateString(
    "en-GB",
    options
  )} – ${end.toLocaleDateString(
    "en-GB",
    options
  )} ${end.getFullYear()}`;
}

function getInitialWeek(value) {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = parseDateKey(value);

    if (
      !Number.isNaN(date.getTime()) &&
      date.getFullYear() === Number(value.slice(0, 4)) &&
      date.getMonth() + 1 === Number(value.slice(5, 7)) &&
      date.getDate() === Number(value.slice(8, 10))
    ) {
      return getWeekStart(value);
    }
  }

  return getWeekStart(getToday());
}

export default function ShoppingList() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [list, setList] = useState(null);
  const [items, setItems] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [expandedItems, setExpandedItems] = useState([]);

  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({
    ...emptyItem,
  });

  const [showGenerator, setShowGenerator] = useState(false);

  const [weekStart, setWeekStart] = useState(() =>
    getInitialWeek(searchParams.get("week"))
  );

  const [recipeSelections, setRecipeSelections] = useState([]);
  const [foodSelections, setFoodSelections] = useState([]);

  const [generatorLoading, setGeneratorLoading] =
    useState(false);

  const [generatorError, setGeneratorError] =
    useState("");

  const [copied, setCopied] = useState(false);
  const [showClearConfirmation, setShowClearConfirmation] =
    useState(false);

  const groups = groupShoppingItems(items);

  const alreadyImported = hasImportedWeek(
    list,
    weekStart
  );

  const selectedCount =
    recipeSelections.filter((item) => item.selected).length +
    foodSelections.filter((item) => item.selected).length;

  // Load the ongoing shopping list
  useEffect(() => {
    if (!user?.id) return;

    let active = true;

    async function loadShoppingList() {
      setLoading(true);
      setLoadFailed(false);
      setError("");

      try {
        const shoppingList =
          await getOrCreateShoppingList(user.id);

        const shoppingItems =
          await getShoppingListItems(
            user.id,
            shoppingList.id
          );

        if (!active) return;

        setList(shoppingList);
        setItems(shoppingItems);
      } catch (err) {
        if (!active) return;

        setLoadFailed(true);
        setError(
          err.message ||
            "Unable to load your shopping list."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadShoppingList();

    return () => {
      active = false;
    };
  }, [user?.id, refreshKey]);

  // Load the selected week's meal plan
  useEffect(() => {
    if (!showGenerator || !user?.id) return;

    let active = true;

    async function loadMealSelections() {
      setGeneratorLoading(true);
      setGeneratorError("");
      setRecipeSelections([]);
      setFoodSelections([]);

      try {
        const [mealEntries, recipes] = await Promise.all([
          getMealPlan(
            user.id,
            weekStart,
            addDays(weekStart, 6)
          ),
          getRecipesWithIngredients(user.id),
        ]);

        if (!active) return;

        const selections = prepareShoppingSelections(
          mealEntries,
          recipes
        );

        setRecipeSelections(selections.recipes);
        setFoodSelections(selections.foods);
      } catch (err) {
        if (!active) return;

        setGeneratorError(
          err.message ||
            "Unable to load your meal plan."
        );
      } finally {
        if (active) {
          setGeneratorLoading(false);
        }
      }
    }

    loadMealSelections();

    return () => {
      active = false;
    };
  }, [showGenerator, weekStart, user?.id]);

  // Reset the copy button after a short delay
  useEffect(() => {
    if (!copied) return;

    const timeout = setTimeout(() => {
      setCopied(false);
    }, 2500);

    return () => clearTimeout(timeout);
  }, [copied]);

  function toggleExpanded(itemId) {
    setExpandedItems((previous) =>
      previous.includes(itemId)
        ? previous.filter((id) => id !== itemId)
        : [...previous, itemId]
    );
  }

  function openAddItem() {
    setEditingItem(null);
    setItemForm({ ...emptyItem });
    setError("");
    setShowGenerator(false);
    setShowClearConfirmation(false);
    setShowItemForm(true);
  }

  function openEditItem(item) {
    setEditingItem(item);

    setItemForm({
      name: item.name,
      quantity: item.quantity || "",
      shopping_category: item.shopping_category,
    });

    setError("");
    setShowGenerator(false);
    setShowClearConfirmation(false);
    setShowItemForm(true);
  }

  function closeItemForm() {
    setShowItemForm(false);
    setEditingItem(null);
    setItemForm({ ...emptyItem });
    setError("");
  }

  function updateItemField(field, value) {
    setItemForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSaveItem(event) {
    event.preventDefault();

    if (saving || !list) return;

    setSaving(true);
    setError("");

    try {
      if (editingItem) {
        const updatedItem = await updateShoppingItem(
          user.id,
          list.id,
          editingItem.id,
          itemForm
        );

        setItems((previous) =>
          previous.map((item) =>
            item.id === updatedItem.id
              ? updatedItem
              : item
          )
        );
      } else {
        const newItem = await addShoppingItem(
          user.id,
          list.id,
          {
            ...itemForm,
            sort_order: items.length,
          }
        );

        setItems((previous) => [
          ...previous,
          newItem,
        ]);
      }

      closeItemForm();
    } catch (err) {
      setError(
        err.message ||
          "Unable to save this shopping item."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteItem(item) {
    if (saving || !list) return;

    const confirmed = window.confirm(
      `Remove ${item.name} from your shopping list?`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");

    try {
      await deleteShoppingItem(
        user.id,
        list.id,
        item.id
      );

      setItems((previous) =>
        previous.filter(
          (existing) => existing.id !== item.id
        )
      );

      setExpandedItems((previous) =>
        previous.filter((id) => id !== item.id)
      );

      if (editingItem?.id === item.id) {
        closeItemForm();
      }
    } catch (err) {
      setError(
        err.message ||
          "Unable to remove this item."
      );
    } finally {
      setSaving(false);
    }
  }

  function openGenerator() {
    closeItemForm();
    setShowClearConfirmation(false);
    setGeneratorError("");
    setGeneratorLoading(true);
    setShowGenerator(true);
  }

  function changeWeek(amount) {
    if (saving) return;

    setGeneratorLoading(true);
    setRecipeSelections([]);
    setFoodSelections([]);

    setWeekStart((previous) =>
      addDays(previous, amount * 7)
    );
  }

  function updateRecipeSelection(id, changes) {
    setRecipeSelections((previous) =>
      previous.map((selection) =>
        selection.id === id
          ? { ...selection, ...changes }
          : selection
      )
    );
  }

  function updateFoodSelection(id, selected) {
    setFoodSelections((previous) =>
      previous.map((selection) =>
        selection.id === id
          ? { ...selection, selected }
          : selection
      )
    );
  }

  async function handleGenerate() {
    if (
      saving ||
      !list ||
      alreadyImported ||
      generatorLoading
    ) {
      return;
    }

    setSaving(true);
    setGeneratorError("");

    try {
      const generatedItems = generateShoppingItems(
        recipeSelections,
        foodSelections
      );

      if (generatedItems.length === 0) {
        throw new Error(
          "Please select something to add."
        );
      }

      const result = await importShoppingItems(
        user.id,
        list.id,
        weekStart,
        generatedItems
      );

      setList(result.list);
      setItems(result.items);
      setShowGenerator(false);
    } catch (err) {
      setGeneratorError(
        err.message ||
          "Unable to add your meal plan."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!items.length) return;

    setError("");

    try {
      await navigator.clipboard.writeText(
        formatShoppingListText(items)
      );

      setCopied(true);
    } catch {
      setError(
        "Unable to copy the list. Please check your browser permissions."
      );
    }
  }

  async function handleClearList() {
    if (saving || !list) return;

    setSaving(true);
    setError("");

    try {
      const result = await clearShoppingList(
        user.id,
        list.id
      );

      setList(result.list);
      setItems(result.items);
      setExpandedItems([]);
      setShowClearConfirmation(false);
      setShowGenerator(false);
      closeItemForm();
    } catch (err) {
      setError(
        err.message ||
          "Unable to clear your shopping list."
      );
    } finally {
      setSaving(false);
    }
  }

  function renderSources(item) {
    const sources = item.sources || [];

    return (
      <div className={styles.sources}>
        <span className={styles.sourceHeading}>
          Where it's from
        </span>

        {sources.length === 0 && (
          <p className={styles.sourceNote}>
            No source information available.
          </p>
        )}

        {sources.map((source, index) => (
          <div
            className={styles.sourceRow}
            key={index}
          >
            {source.type === "recipe" ? (
              <CookingPot size={17} />
            ) : source.type === "food" ? (
              <CalendarDays size={17} />
            ) : (
              <Pencil size={17} />
            )}

            <div className={styles.sourceDetails}>
              <strong>{source.name}</strong>

              {source.label && (
                <span>{source.label}</span>
              )}

              {source.meals?.map((meal, mealIndex) => (
                <span key={mealIndex}>
                  {meal.label}
                </span>
              ))}

              {source.cooking_portions != null && (
                <span>
                  {source.cooking_portions} cooking
                  {source.cooking_portions === 1
                    ? " portion"
                    : " portions"}
                </span>
              )}

              {source.notes && (
                <span>{source.notes}</span>
              )}
            </div>

            {source.quantity && (
              <span className={styles.sourceQuantity}>
                {source.quantity}
              </span>
            )}
          </div>
        ))}

        {item.is_edited &&
          item.source_type !== "manual" && (
            <p className={styles.sourceNote}>
              This item has been manually edited.
              Original source quantities are shown above.
            </p>
          )}
      </div>
    );
  }

  function renderItemForm() {
    return (
      <form
        className={styles.panel}
        onSubmit={handleSaveItem}
      >
        <div className={styles.panelHeader}>
          <h2>
            {editingItem ? "Edit item" : "Add item"}
          </h2>

          <button
            type="button"
            className={styles.iconButton}
            onClick={closeItemForm}
            disabled={saving}
            aria-label="Close form"
          >
            <X size={20} />
          </button>
        </div>

        <label className={styles.field}>
          Item name
          <input
            type="text"
            placeholder="e.g. Apples"
            value={itemForm.name}
            onChange={(event) =>
              updateItemField(
                "name",
                event.target.value
              )
            }
            required
            disabled={saving}
          />
        </label>

        <label className={styles.field}>
          Quantity (optional)
          <input
            type="text"
            placeholder="e.g. 500g or 1 pack"
            value={itemForm.quantity}
            onChange={(event) =>
              updateItemField(
                "quantity",
                event.target.value
              )
            }
            disabled={saving}
          />
        </label>

        <label className={styles.field}>
          Category
          <select
            value={itemForm.shopping_category}
            onChange={(event) =>
              updateItemField(
                "shopping_category",
                event.target.value
              )
            }
            disabled={saving}
          >
            {shoppingCategories.map((category) => (
              <option
                key={category.value}
                value={category.value}
              >
                {category.label}
              </option>
            ))}
          </select>
        </label>

        <div className={styles.formActions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={closeItemForm}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editingItem
                ? "Save changes"
                : "Add item"}
          </button>
        </div>
      </form>
    );
  }

  function renderGenerator() {
    return (
      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2>Generate from meal plan</h2>

          <button
            type="button"
            className={styles.iconButton}
            onClick={() => setShowGenerator(false)}
            disabled={saving}
            aria-label="Close meal plan import"
          >
            <X size={20} />
          </button>
        </div>

        <p className={styles.mutedText}>
          Add ingredients and foods to your existing
          shopping list.
        </p>

        <div className={styles.weekNavigation}>
          <button
            type="button"
            className={styles.navigationButton}
            onClick={() => changeWeek(-1)}
            disabled={saving}
            aria-label="Previous week"
          >
            <ChevronLeft size={22} />
          </button>

          <strong>{formatWeek(weekStart)}</strong>

          <button
            type="button"
            className={styles.navigationButton}
            onClick={() => changeWeek(1)}
            disabled={saving}
            aria-label="Next week"
          >
            <ChevronRight size={22} />
          </button>
        </div>

        {alreadyImported ? (
          <div className={styles.notice}>
            <CheckCircle2 size={20} />
            <p>
              This week's meal plan has already been
              added to your shopping list.
            </p>
          </div>
        ) : generatorLoading ? (
          <p className={styles.mutedText}>
            Loading meal plan...
          </p>
        ) : generatorError ? (
          <p className={styles.error} role="alert">
            {generatorError}
          </p>
        ) : recipeSelections.length === 0 &&
          foodSelections.length === 0 ? (
          <div className={styles.emptyState}>
            <CalendarDays size={30} />
            <h3>No meals planned</h3>
            <p>
              Add some meals to your planner first.
            </p>

            <Link
              to="/recipes/meal-planner"
              className={styles.secondaryButton}
            >
              Go to meal planner
            </Link>
          </div>
        ) : (
          <>
            {recipeSelections.length > 0 && (
              <div className={styles.selectionSection}>
                <h3>Recipes</h3>

                <p className={styles.mutedText}>
                  Choose how many portions you're
                  cooking.
                </p>

                {recipeSelections.map((selection) => (
                  <div
                    key={selection.id}
                    className={styles.selectionCard}
                  >
                    <label
                      className={styles.selectionLabel}
                    >
                      <input
                        type="checkbox"
                        checked={selection.selected}
                        disabled={saving}
                        onChange={(event) =>
                          updateRecipeSelection(
                            selection.id,
                            {
                              selected:
                                event.target.checked,
                            }
                          )
                        }
                      />

                      <CookingPot size={18} />

                      <strong>{selection.name}</strong>
                    </label>

                    <div className={styles.plannedMeals}>
                      {selection.meals.map((meal) => (
                        <span key={meal.entry_id}>
                          {meal.label}
                        </span>
                      ))}
                    </div>

                    {selection.selected && (
                      <div
                        className={styles.portionControls}
                      >
                        <span>Cooking portions</span>

                        <div
                          className={styles.portionButtons}
                        >
                          <button
                            type="button"
                            className={
                              styles.navigationButton
                            }
                            disabled={
                              saving ||
                              Number(
                                selection.portions
                              ) <= 1
                            }
                            onClick={() =>
                              updateRecipeSelection(
                                selection.id,
                                {
                                  portions: Math.max(
                                    1,
                                    Number(
                                      selection.portions
                                    ) - 1
                                  ),
                                }
                              )
                            }
                            aria-label="Reduce portions"
                          >
                            <Minus size={17} />
                          </button>

                          <input
                            type="number"
                            min="0.25"
                            step="any"
                            value={selection.portions}
                            disabled={saving}
                            aria-label={`Cooking portions for ${selection.name}`}
                            onChange={(event) =>
                              updateRecipeSelection(
                                selection.id,
                                {
                                  portions:
                                    event.target.value,
                                }
                              )
                            }
                          />

                          <button
                            type="button"
                            className={
                              styles.navigationButton
                            }
                            disabled={saving}
                            onClick={() =>
                              updateRecipeSelection(
                                selection.id,
                                {
                                  portions:
                                    Number(
                                      selection.portions
                                    ) + 1,
                                }
                              )
                            }
                            aria-label="Increase portions"
                          >
                            <Plus size={17} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {foodSelections.length > 0 && (
              <div className={styles.selectionSection}>
                <h3>Other planned foods</h3>

                <p className={styles.mutedText}>
                  Foods without ingredient lists.
                </p>

                {foodSelections.map((selection) => (
                  <div
                    className={styles.selectionCard}
                    key={selection.id}
                  >
                    <label
                      className={styles.selectionLabel}
                    >
                      <input
                        type="checkbox"
                        checked={selection.selected}
                        disabled={saving}
                        onChange={(event) =>
                          updateFoodSelection(
                            selection.id,
                            event.target.checked
                          )
                        }
                      />

                      <strong>{selection.name}</strong>
                    </label>

                    <div className={styles.plannedMeals}>
                      {selection.meals.map((meal) => (
                        <span key={meal.entry_id}>
                          {meal.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.notice}>
              <ShoppingBasket size={20} />
              <p>
                Your existing shopping items will be
                kept. You can edit the list afterwards.
              </p>
            </div>

            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleGenerate}
              disabled={saving || selectedCount === 0}
            >
              {saving
                ? "Adding items..."
                : `Add to shopping list (${selectedCount})`}
            </button>
          </>
        )}

        {generatorError && (
          <button
            type="button"
            className={styles.secondaryButton}
            disabled={saving}
            onClick={() => {
              setShowGenerator(false);
              setGeneratorError("");
            }}
          >
            Close and try again
          </button>
        )}
      </section>
    );
  }

  return (
    <main className={styles.page}>
      <Link
        to="/recipes"
        className={styles.backLink}
      >
        <ArrowLeft size={18} />
        Back to recipes
      </Link>

      <header className={styles.header}>
        <div>
          <h1>Shopping list</h1>
          <p>Stuff to buy.</p>
        </div>
      </header>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className={styles.mutedText}>
          Loading shopping list...
        </p>
      ) : loadFailed ? (
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() =>
            setRefreshKey((previous) => previous + 1)
          }
        >
          Try again
        </button>
      ) : (
        <>
          <button
            type="button"
            className={styles.generateButton}
            onClick={openGenerator}
            disabled={saving || showGenerator}
          >
            <CalendarDays size={20} />
            Generate from meal plan
          </button>

          <div className={styles.toolbar}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={openAddItem}
              disabled={saving}
            >
              <Plus size={19} />
              Add item
            </button>

            <button
              type="button"
              className={styles.secondaryButton}
              onClick={handleCopy}
              disabled={!items.length || saving}
            >
              {copied ? (
                <Check size={18} />
              ) : (
                <Copy size={18} />
              )}

              {copied ? "Copied!" : "Copy list"}
            </button>
          </div>

          {showGenerator && renderGenerator()}

          {showItemForm && renderItemForm()}

          <div className={styles.listHeading}>
            <h2>My shopping list</h2>

            <span>
              {items.length}{" "}
              {items.length === 1 ? "item" : "items"}
            </span>
          </div>

          {items.length === 0 ? (
            <div className={styles.emptyState}>
              <ShoppingBasket size={38} />

              <h3>Nothing to buy yet!</h3>

              <p>
                Add items as you need them, or generate
                a list from your meal plan.
              </p>
            </div>
          ) : (
            <div className={styles.categoryList}>
              {groups.map((group) => (
                <section
                  key={group.value}
                  className={styles.categoryCard}
                >
                  <div className={styles.categoryHeader}>
                    <h3>{group.label}</h3>

                    <span>
                      {group.items.length}
                    </span>
                  </div>

                  {group.items.map((item) => {
                    const expanded =
                      expandedItems.includes(item.id);

                    return (
                      <div
                        className={styles.itemContainer}
                        key={item.id}
                      >
                        <div className={styles.itemRow}>
                          <button
                            type="button"
                            className={styles.itemDetails}
                            onClick={() =>
                              toggleExpanded(item.id)
                            }
                            aria-expanded={expanded}
                          >
                            <span className={styles.itemName}>
                              {item.name}

                              {expanded ? (
                                <ChevronUp size={14} />
                              ) : (
                                <ChevronDown size={14} />
                              )}
                            </span>

                            {item.quantity && (
                              <span
                                className={
                                  styles.itemQuantity
                                }
                              >
                                {item.quantity}
                              </span>
                            )}
                          </button>

                          <div className={styles.itemActions}>
                            <button
                              type="button"
                              className={styles.iconButton}
                              onClick={() =>
                                openEditItem(item)
                              }
                              disabled={saving}
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              className={styles.deleteButton}
                              onClick={() =>
                                handleDeleteItem(item)
                              }
                              disabled={saving}
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>

                        {expanded && renderSources(item)}
                      </div>
                    );
                  })}
                </section>
              ))}
            </div>
          )}

          {showClearConfirmation ? (
            <section className={styles.panel}>
              <h2>Finished shopping?</h2>

              <p className={styles.mutedText}>
                This will clear everything from your
                shopping list so you can start again.
                Your recipes and meal plan won't be
                affected.
              </p>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.secondaryButton}
                  onClick={() =>
                    setShowClearConfirmation(false)
                  }
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className={styles.primaryButton}
                  onClick={handleClearList}
                  disabled={saving}
                >
                  {saving ? "Clearing..." : "Clear list"}
                </button>
              </div>
            </section>
          ) : (
            <button
              type="button"
              className={styles.finishButton}
              disabled={
                saving ||
                (
                  items.length === 0 &&
                  !list?.imported_weeks?.length
                )
              }
              onClick={() => {
                closeItemForm();
                setShowGenerator(false);
                setShowClearConfirmation(true);
              }}
            >
              <CheckCircle2 size={20} />
              Finished with list
            </button>
          )}

          <p className={styles.footerNote}>
            {saving
              ? "Saving changes..."
              : "Your shopping list is saved automatically."}
          </p>
        </>
      )}
    </main>
  );
}
