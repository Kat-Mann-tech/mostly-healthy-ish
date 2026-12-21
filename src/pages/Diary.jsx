import { lazy, Suspense, useEffect, useMemo, useState } from "react";

import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Plus,
  Scale,
  Footprints,
  Activity,
  CheckCircle2,
  Coffee,
  Sandwich,
  Utensils,
  Apple,
  EllipsisVertical,
  Pencil,
  Trash2,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../hooks/useAuth";
import {
  deleteFoodEntry,
  deleteExercise,
  saveRestDay,
  setDayComplete,
} from "../lib/diary";

import { getToday, addDays, formatDate } from "../utils/dates";

import { formatWeight, formatDistance } from "../utils/measurements";

import {
  getExerciseLabel,
  formatDuration,
  formatPace,
  paceTypes,
} from "../utils/exercise";

import { calculateNutritionTotals, getEnabledNutrients } from "../utils/nutrition";

import styles from "./Diary.module.css";

import PageLoader from "../components/PageLoader";

const EditFoodModal = lazy(() => import("../components/EditFoodModal"));
const WeightModal = lazy(() => import("../components/WeightModal"));
const StepsModal = lazy(() => import("../components/StepsModal"));
const ExerciseModal = lazy(() => import("../components/ExerciseModal"));
const AddFoodModal = lazy(() => import("../components/AddFoodModal"));

const meals = [
  {
    key: "breakfast",
    label: "Breakfast",
    icon: Coffee,
  },
  {
    key: "lunch",
    label: "Lunch",
    icon: Sandwich,
  },
  {
    key: "dinner",
    label: "Dinner",
    icon: Utensils,
  },
  {
    key: "snacks",
    label: "Snacks & drinks",
    icon: Apple,
  },
];

function Diary() {
  const { user } = useAuth();
  const userId = user?.id;

  const [selectedDate, setSelectedDate] = useState(getToday);

  const [targets, setTargets] = useState(null);
  const [profile, setProfile] = useState(null);
  const [dailyLog, setDailyLog] = useState(null);
  const [entries, setEntries] = useState([]);

  const [loading, setLoading] = useState(true);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsError, setSettingsError] = useState("");
  const [error, setError] = useState("");
  const [activeMeal, setActiveMeal] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [openMenu, setOpenMenu] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [deletingEntry, setDeletingEntry] = useState(null);
  const [actionError, setActionError] = useState("");
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showStepsModal, setShowStepsModal] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [showExerciseModal, setShowExerciseModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [exerciseSaving, setExerciseSaving] = useState(false);
  const [daySaving, setDaySaving] = useState(false);

  // Preferences only need to be loaded when entering the diary or changing user.
  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function loadSettings() {
      setSettingsLoading(true);
      setSettingsError("");
      try {
        const [targetsResult, profileResult] = await Promise.all([
          supabase.from("user_targets")
            .select("calories, protein, carbs, fibre, fat, steps, track_protein, track_carbs, track_fibre, track_fat")
            .eq("user_id", userId).single(),
          supabase.from("profiles")
            .select("weight_unit, distance_unit")
            .eq("id", userId).single(),
        ]);
        if (targetsResult.error) throw targetsResult.error;
        if (profileResult.error) throw profileResult.error;
        if (active) {
          setTargets(targetsResult.data);
          setProfile(profileResult.data);
        }
      } catch (error) {
        if (active) setSettingsError(error.message || "Unable to load preferences.");
      } finally {
        if (active) setSettingsLoading(false);
      }
    }

    loadSettings();
    return () => { active = false; };
  }, [userId]);

  // Reload the selected day after navigation or a successful save.
  useEffect(() => {
    if (!userId) return;
    let active = true;

    async function loadDiary() {
      setLoading(true);
      setError("");
      try {
        const { data, error } = await supabase
          .from("daily_logs")
          .select("*, food_entries(*), exercise_entries(*)")
          .eq("user_id", userId)
          .eq("log_date", selectedDate)
          .eq("food_entries.user_id", userId)
          .eq("exercise_entries.user_id", userId)
          .order("created_at", { referencedTable: "food_entries", ascending: true })
          .order("created_at", { referencedTable: "exercise_entries", ascending: true })
          .maybeSingle();

        if (error) throw error;
        if (active) {
          const { food_entries = [], exercise_entries = [], ...log } = data || {};
          setDailyLog(data ? log : null);
          setEntries(food_entries);
          setExercises(exercise_entries);
        }
      } catch (error) {
        if (active) setError(error.message || "Unable to load your diary.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDiary();
    return () => { active = false; };
  }, [userId, selectedDate, refreshKey]);

  function refreshDiary() {
    setOpenMenu(null);
    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  }

  async function handleDelete(entry) {
    if (dailyLog?.is_complete || deletingEntry) return;

    setOpenMenu(null);

    const confirmed = window.confirm(`Delete "${entry.name}" from your diary?`);

    if (!confirmed) return;

    setDeletingEntry(entry.id);
    setActionError("");

    try {
      await deleteFoodEntry(user.id, entry.id);

      refreshDiary();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setDeletingEntry(null);
    }
  }

  function openExerciseModal(entry = null) {
    setEditingExercise(entry);
    setActionError("");
    setShowExerciseModal(true);
  }

  function closeExerciseModal() {
    setShowExerciseModal(false);
    setEditingExercise(null);
  }

  async function handleDeleteExercise(entry) {
    if (dailyLog?.is_complete || exerciseSaving) return;

    const confirmed = window.confirm(
      `Delete "${getExerciseLabel(
        entry.exercise_type,
        entry.custom_name,
      )}" from your diary?`,
    );

    if (!confirmed) return;

    setExerciseSaving(true);
    setActionError("");

    try {
      await deleteExercise(user.id, selectedDate, entry.id);

      refreshDiary();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setExerciseSaving(false);
    }
  }

  async function handleRestDay() {
    if (dailyLog?.is_complete || exerciseSaving) return;

    setExerciseSaving(true);
    setActionError("");

    try {
      await saveRestDay(user.id, selectedDate, !dailyLog?.rest_day);

      refreshDiary();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setExerciseSaving(false);
    }
  }

  async function handleCompleteDay() {
    if (daySaving || exerciseSaving || deletingEntry) return;

    setActionError("");

    const completing = !dailyLog?.is_complete;

    if (completing) {
      if (selectedDate > getToday()) {
        setActionError("You cannot complete a future day.");
        return;
      }

      if (entries.length === 0) {
        setActionError("Please log your food before completing this day.");
        return;
      }
    }

    setDaySaving(true);

    try {
      await setDayComplete(user.id, selectedDate, completing);

      refreshDiary();
    } catch (error) {
      setActionError(error.message);
    } finally {
      setDaySaving(false);
    }
  }

  function changeDate(date) {
    if (
      !date ||
      date === selectedDate ||
      deletingEntry ||
      exerciseSaving ||
      daySaving
    )
      return;

    setOpenMenu(null);
    setActionError("");
    setLoading(true);
    setSelectedDate(date);
  }

  const nutritionTotals = useMemo(() => calculateNutritionTotals(entries), [entries]);
  const mealSummaries = useMemo(() => meals.map(meal => {
    const mealEntries = entries.filter(entry => entry.meal_type === meal.key);
    return {
      ...meal,
      mealEntries,
      mealCalories: calculateNutritionTotals(mealEntries).calories.total ?? 0,
    };
  }), [entries]);
  const calories = nutritionTotals.calories.total ?? 0;

  const calorieTarget = Number(targets?.calories || 0);

  const remaining = calorieTarget - calories;

  const calorieProgress =
    calorieTarget > 0 ? Math.min((calories / calorieTarget) * 100, 100) : 0;

  const enabledNutrients = getEnabledNutrients(targets);

  const dateLabel =
    selectedDate === getToday()
      ? "Today"
      : selectedDate === addDays(getToday(), -1)
        ? "Yesterday"
        : selectedDate === addDays(getToday(), 1)
          ? "Tomorrow"
          : "Selected day";

  return (
    <div className={styles.diary}>
      <header className={styles.pageHeader}>
        <div>
          <h1>My diary</h1>
          <p>Eating/ drinking stuff.</p>
        </div>

        {selectedDate !== getToday() && (
          <button
            type="button"
            className={styles.todayButton}
            onClick={() => changeDate(getToday())}
          >
            Back to today
          </button>
        )}
      </header>

      {/* Date navigation */}
      <section className={styles.dateNavigation}>
        <button
          type="button"
          className={styles.dateArrow}
          aria-label="Previous day"
          onClick={() => changeDate(addDays(selectedDate, -1))}
        >
          <ChevronLeft size={24} />
        </button>

        <div className={styles.dateDetails}>
          <strong>{dateLabel}</strong>
          <span>{formatDate(selectedDate)}</span>
        </div>

        <label className={styles.calendarButton}>
          <CalendarDays size={22} />

          <input
            type="date"
            aria-label="Choose diary date"
            value={selectedDate}
            onChange={(event) => changeDate(event.target.value)}
          />
        </label>

        <button
          type="button"
          className={styles.dateArrow}
          aria-label="Next day"
          onClick={() => changeDate(addDays(selectedDate, 1))}
        >
          <ChevronRight size={24} />
        </button>
      </section>

      {loading || settingsLoading ? (
        <p className={styles.status} role="status">
          Loading your diary...
        </p>
      ) : error || settingsError ? (
        <div className={styles.error} role="alert">
          {error || settingsError}
        </div>
      ) : (
        targets && (
          <>
            {/* Daily nutrition summary */}
            <section className={styles.nutritionSummary}>
              <div className={styles.summaryHeader}>
                <span>Daily calories</span>

                <span className={styles.dayStatus}>
                  {dailyLog?.is_complete
                    ? "Complete"
                    : entries.length || dailyLog
                      ? "In progress"
                      : "Not started"}
                </span>
              </div>

              <div className={styles.calorieNumbers}>
                <div>
                  <strong>
                    {Math.round(calories).toLocaleString("en-GB")}
                  </strong>

                  <span>
                    {" / "}
                    {calorieTarget.toLocaleString("en-GB")}
                    {" kcal"}
                  </span>
                </div>

                <span className={styles.remaining}>
                  {Math.round(Math.abs(remaining)).toLocaleString("en-GB")}{" "}
                  {remaining >= 0 ? "remaining" : "over target"}
                </span>
              </div>

              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="Daily calorie target progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(calorieProgress)}
              >
                <div
                  className={styles.progressFill}
                  style={{ width: `${calorieProgress}%` }}
                />
              </div>

              {enabledNutrients.length > 0 && (
                <div className={styles.nutrientGrid}>
                  {enabledNutrients.map((nutrient) => {
                    const result = nutritionTotals[nutrient.key];
                    const total = result.total ?? 0;
                    const hasMissingValues = result.incomplete;
                    const hasKnownValues = result.knownEntries > 0;

                    return (
                      <div className={styles.nutrient} key={nutrient.key}>
                        <span>{nutrient.label}</span>

                        <strong>
                          {hasMissingValues && !hasKnownValues
                            ? "—"
                            : total.toFixed(1)}
                          {" / "}
                          {targets[nutrient.key]}g
                        </strong>

                        {hasMissingValues && <small>Incomplete data</small>}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {actionError && (
              <div className={styles.error} role="alert">
                {actionError}
              </div>
            )}

            {/* Meal sections */}
            <div className={styles.mealGrid}>
              {mealSummaries.map((meal) => {
                const Icon = meal.icon;
                const { mealEntries, mealCalories } = meal;

                return (
                  <section className={styles.mealCard} key={meal.key}>
                    <div className={styles.mealHeader}>
                      <div className={styles.mealTitle}>
                        <div className={styles.mealIcon}>
                          <Icon size={20} />
                        </div>

                        <h2>{meal.label}</h2>
                      </div>

                      <span>{Math.round(mealCalories)} kcal</span>
                    </div>

                    <div className={styles.foodList}>
                      {mealEntries.length === 0 ? (
                        <p className={styles.emptyMeal}>Nothing logged yet.</p>
                      ) : (
                        mealEntries.map((entry) => (
                          <div className={styles.foodEntry} key={entry.id}>
                            <div>
                              <strong>{entry.name}</strong>

                              <span>
                                {Number(entry.quantity)}
                                {" × "}
                                {entry.portion_description}
                              </span>
                            </div>

                            <div className={styles.entryActions}>
                              <strong className={styles.entryCalories}>
                                {Math.round(
                                  Number(entry.calories) *
                                    Number(entry.quantity),
                                )}{" "}
                                kcal
                              </strong>

                              {!dailyLog?.is_complete && (
                                <div className={styles.entryMenuWrapper}>
                                  <button
                                    type="button"
                                    className={styles.entryMenuButton}
                                    aria-label={`Options for ${entry.name}`}
                                    aria-expanded={openMenu === entry.id}
                                    disabled={deletingEntry !== null}
                                    onClick={() =>
                                      setOpenMenu((previous) =>
                                        previous === entry.id ? null : entry.id,
                                      )
                                    }
                                  >
                                    <EllipsisVertical size={19} />
                                  </button>

                                  {openMenu === entry.id && (
                                    <div className={styles.entryMenu}>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingEntry(entry);
                                          setOpenMenu(null);
                                          setActionError("");
                                        }}
                                      >
                                        <Pencil size={16} />
                                        Edit entry
                                      </button>

                                      <button
                                        type="button"
                                        className={styles.deleteOption}
                                        onClick={() => handleDelete(entry)}
                                      >
                                        <Trash2 size={16} />
                                        Delete entry
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      type="button"
                      className={styles.addFoodButton}
                      onClick={() => setActiveMeal(meal.key)}
                      disabled={dailyLog?.is_complete}
                    >
                      <Plus size={19} />
                      Add food
                    </button>
                  </section>
                );
              })}
            </div>

            {/* Daily activity */}

            <section className={styles.activityCard}>
              <h2>Activity & measurements</h2>
              <p>You better werk.</p>

              <div className={styles.activityRow}>
                <div className={styles.measurementDetails}>
                  <Scale size={21} />

                  <div>
                    <span>Weight</span>

                    <strong>
                      {formatWeight(dailyLog?.weight_kg, profile?.weight_unit)}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.measurementButton}
                  aria-label="Log or edit weight"
                  onClick={() => setShowWeightModal(true)}
                  disabled={dailyLog?.is_complete}
                >
                  <Pencil size={17} />
                </button>
              </div>

              <div className={styles.activityRow}>
                <div className={styles.measurementDetails}>
                  <Footprints size={21} />

                  <div>
                    <span>Steps</span>

                    <strong>
                      {dailyLog?.steps == null
                        ? "Not logged"
                        : Number(dailyLog.steps).toLocaleString("en-GB")}
                    </strong>

                    {dailyLog?.steps != null && Number(targets?.steps) > 0 && (
                      <div className={styles.stepsProgress}>
                        <small>
                          {Math.round(
                            (Number(dailyLog.steps) / Number(targets.steps)) *
                              100,
                          )}
                          % of daily target
                        </small>

                        <div className={styles.stepsTrack}>
                          <div
                            className={styles.stepsFill}
                            style={{
                              width: `${Math.min(
                                100,
                                (Number(dailyLog.steps) /
                                  Number(targets.steps)) *
                                  100,
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.measurementButton}
                  aria-label="Log or edit steps"
                  onClick={() => setShowStepsModal(true)}
                  disabled={dailyLog?.is_complete}
                >
                  <Pencil size={17} />
                </button>
              </div>

              <div className={styles.exerciseSection}>
                <div className={styles.exerciseHeader}>
                  <div className={styles.exerciseHeading}>
                    <Activity size={21} />
                    <h3>Exercise</h3>
                  </div>

                  <button
                    type="button"
                    className={styles.addExerciseButton}
                    onClick={() => openExerciseModal()}
                    disabled={
                      dailyLog?.is_complete ||
                      dailyLog?.rest_day ||
                      exerciseSaving
                    }
                  >
                    <Plus size={17} />
                    Add exercise
                  </button>
                </div>

                {dailyLog?.rest_day ? (
                  <div className={styles.restDayMessage}>
                    <Coffee size={23} />
                    <div>
                      <strong>Rest day</strong>
                    </div>
                  </div>
                ) : exercises.length === 0 ? (
                  <p className={styles.emptyExercise}>
                    No exercise logged yet.
                  </p>
                ) : (
                  <div className={styles.exerciseList}>
                    {exercises.map((entry) => {
                      const unit = profile?.distance_unit || "mi";

                      const pace = paceTypes.includes(entry.exercise_type)
                        ? formatPace(
                            entry.distance_km,
                            entry.duration_seconds,
                            unit,
                          )
                        : null;

                      const distance =
                        entry.distance_km == null
                          ? null
                          : entry.exercise_type === "swimming"
                            ? `${Math.round(
                                Number(entry.distance_km) * 1000,
                              )} m`
                            : formatDistance(entry.distance_km, unit);

                      return (
                        <div className={styles.exerciseEntry} key={entry.id}>
                          <div className={styles.exerciseInfo}>
                            <strong>
                              {getExerciseLabel(
                                entry.exercise_type,
                                entry.custom_name,
                              )}
                            </strong>

                            <div className={styles.exerciseMetrics}>
                              {distance && <span>{distance}</span>}

                              {entry.duration_seconds != null && (
                                <span>
                                  Duration:{" "}
                                  {formatDuration(entry.duration_seconds)}
                                </span>
                              )}
                            </div>

                            {pace && (
                              <span className={styles.exercisePace}>
                                {pace}
                              </span>
                            )}

                            {entry.notes && (
                              <p className={styles.exerciseNotes}>
                                {entry.notes}
                              </p>
                            )}
                          </div>

                          {!dailyLog?.is_complete && (
                            <div className={styles.exerciseActions}>
                              <button
                                type="button"
                                className={styles.measurementButton}
                                aria-label="Edit exercise"
                                onClick={() => openExerciseModal(entry)}
                                disabled={exerciseSaving}
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                type="button"
                                className={styles.measurementButton}
                                aria-label="Delete exercise"
                                onClick={() => handleDeleteExercise(entry)}
                                disabled={exerciseSaving}
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <label className={styles.restDayToggle}>
                  <input
                    type="checkbox"
                    checked={Boolean(dailyLog?.rest_day)}
                    onChange={handleRestDay}
                    disabled={
                      dailyLog?.is_complete ||
                      exerciseSaving ||
                      exercises.length > 0
                    }
                  />

                  <span>Mark as rest day</span>
                </label>

                {exercises.length > 0 && (
                  <p className={styles.restDayNote}>
                    A day with recorded exercise cannot be marked as a rest day.
                  </p>
                )}
              </div>
            </section>

            <button
              type="button"
              className={`${styles.completeButton} ${
                dailyLog?.is_complete ? styles.reopenButton : ""
              }`}
              onClick={handleCompleteDay}
              disabled={
                daySaving ||
                exerciseSaving ||
                Boolean(deletingEntry) ||
                (!dailyLog?.is_complete &&
                  (entries.length === 0 || selectedDate > getToday()))
              }
            >
              <CheckCircle2 size={20} />

              {daySaving
                ? "Saving..."
                : dailyLog?.is_complete
                  ? "Reopen day"
                  : "Complete day"}
            </button>

            {dailyLog?.is_complete ? (
              <p className={styles.completionNote}>
                Day completed! Reopen this day if you need to make any changes.
              </p>
            ) : (
              <p className={styles.completionNote}>
                {selectedDate > getToday()
                  ? "Future days cannot be completed."
                  : entries.length === 0
                    ? "Log your food before completing this day."
                    : "Complete your day when you've finished logging."}
              </p>
            )}
          </>
        )
      )}

      <Suspense fallback={<PageLoader />}>
        {activeMeal && targets && (
          <AddFoodModal
            userId={user.id}
            date={selectedDate}
            mealType={activeMeal}
            targets={targets}
            onClose={() => setActiveMeal(null)}
            onAdded={() => {
              setActiveMeal(null);
              setLoading(true);
              setRefreshKey((previous) => previous + 1);
            }}
          />
        )}

        {editingEntry && targets && (
          <EditFoodModal
            userId={user.id}
            date={selectedDate}
            entry={editingEntry}
            targets={targets}
            onClose={() => setEditingEntry(null)}
            onUpdated={() => {
              setEditingEntry(null);
              refreshDiary();
            }}
          />
        )}

        {showWeightModal && profile && (
          <WeightModal
            userId={user.id}
            date={selectedDate}
            weight={dailyLog?.weight_kg}
            unit={profile.weight_unit}
            onClose={() => setShowWeightModal(false)}
            onSaved={() => {
              setShowWeightModal(false);
              refreshDiary();
            }}
          />
        )}

        {showStepsModal && targets && (
          <StepsModal
            userId={user.id}
            date={selectedDate}
            steps={dailyLog?.steps}
            target={targets.steps}
            onClose={() => setShowStepsModal(false)}
            onSaved={() => {
              setShowStepsModal(false);
              refreshDiary();
            }}
          />
        )}

        {showExerciseModal && profile && (
          <ExerciseModal
            userId={user.id}
            date={selectedDate}
            unit={profile.distance_unit}
            entry={editingExercise}
            onClose={closeExerciseModal}
            onSaved={() => {
              closeExerciseModal();
              refreshDiary();
            }}
          />
        )}
      </Suspense>
    </div>
  );
}

export default Diary;