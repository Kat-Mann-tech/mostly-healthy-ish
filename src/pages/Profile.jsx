import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  UserRound,
  Target,
  Footprints,
  Ruler,
  LogOut,
  Save,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

import styles from "./Profile.module.css";

const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbohydrates" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" },
];

function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState("");
  const [weightUnit, setWeightUnit] = useState("st");
  const [distanceUnit, setDistanceUnit] = useState("mi");
  const [targets, setTargets] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError("");

      try {
        const [profileResult, targetsResult] = await Promise.all([
          supabase
            .from("profiles")
            .select("first_name, weight_unit, distance_unit")
            .eq("id", user.id)
            .single(),

          supabase
            .from("user_targets")
            .select("*")
            .eq("user_id", user.id)
            .single(),
        ]);

        if (profileResult.error) throw profileResult.error;
        if (targetsResult.error) throw targetsResult.error;

        if (active) {
          setFirstName(profileResult.data.first_name || "");
          setWeightUnit(profileResult.data.weight_unit || "st");
          setDistanceUnit(profileResult.data.distance_unit || "mi");
          setTargets(targetsResult.data);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (user) loadProfile();

    return () => {
      active = false;
    };
  }, [user?.id]);

  function updateTarget(field, value) {
    setTargets((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSuccess("");
  }

  function toggleNutrient(key) {
    const field = `track_${key}`;

    setTargets((previous) => ({
      ...previous,
      [field]: !previous[field],
    }));

    setSuccess("");
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!firstName.trim()) {
      setError("Please enter your first name.");
      return;
    }

    const fields = [
      "calories",
      "steps",
      ...nutrients
        .filter((nutrient) => targets[`track_${nutrient.key}`])
        .map((nutrient) => nutrient.key),
    ];

    const values = {};

    for (const field of fields) {
      const value = Number(targets[field]);

      if (
        targets[field] === "" ||
        targets[field] == null ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > 2147483647
      ) {
        setError("Please enter valid whole numbers for your targets.");
        return;
      }

      values[field] = value;
    }

    if (values.calories <= 0) {
      setError("Your calorie target must be greater than zero.");
      return;
    }

    // Save all tracking preferences
    nutrients.forEach((nutrient) => {
      const field = `track_${nutrient.key}`;
      values[field] = targets[field];
    });

    setSaving(true);

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          first_name: firstName.trim(),
          weight_unit: weightUnit,
          distance_unit: distanceUnit,
        })
        .eq("id", user.id)
        .select("id")
        .single();

      if (profileError) throw profileError;

      const { data: updatedTargets, error: targetsError } = await supabase
        .from("user_targets")
        .update({
          ...values,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (targetsError) {
        throw new Error(
          "Your personal details and measurement preferences were saved, but your targets could not be updated. Please try again.",
        );
      }

      setTargets(updatedTargets);
      setSuccess("Your changes have been saved!");
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    try {
      const { error } = await signOut();

      if (error) throw error;

      navigate("/login", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoggingOut(false);
    }
  }

  function targetInput(field, label, unit, min = 0) {
    return (
      <div className={styles.inputWrapper}>
        <input
          type="number"
          id={field}
          aria-label={label}
          min={min}
          max={2147483647}
          step="1"
          value={targets[field]}
          onChange={(event) => updateTarget(field, event.target.value)}
          disabled={saving || loggingOut}
          required
        />

        {unit && <span className={styles.unit}>{unit}</span>}
      </div>
    );
  }

  return (
    <div className={styles.profile}>
      <header className={styles.pageHeader}>
        <h1>My profile</h1>
        <p>Make mostly healthy(ish) work for you.</p>
      </header>

      {loading ? (
        <p role="status">Loading your profile...</p>
      ) : (
        <>
          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          {targets && (
            <form className={styles.form} onSubmit={handleSave}>
              {/* Personal details */}
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.iconMatcha}>
                    <UserRound size={24} />
                  </div>

                  <div>
                    <h2>Personal details</h2>
                    <p>Your account information</p>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="firstName">First name</label>

                  <input
                    id="firstName"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value);
                      setSuccess("");
                    }}
                    disabled={saving || loggingOut}
                    required
                  />
                </div>

                <div className={styles.field}>
                  <label htmlFor="email">Email address</label>

                  <input
                    id="email"
                    type="email"
                    value={user.email || ""}
                    readOnly
                    className={styles.readOnly}
                  />
                </div>
              </section>

              {/* Nutrition targets */}
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.iconBlush}>
                    <Target size={24} />
                  </div>

                  <div>
                    <h2>Nutrition targets</h2>
                    <p>Choose what you want to track</p>
                  </div>
                </div>

                {/* Calories are always tracked */}
                <div className={styles.field}>
                  <label htmlFor="calories">Daily calories</label>

                  {targetInput("calories", "Daily calories", "kcal", 1)}
                </div>

                {/* Optional nutrient tracking */}
                <div className={styles.nutrientSettings}>
                  {nutrients.map((nutrient) => {
                    const enabled = targets[`track_${nutrient.key}`];

                    return (
                      <div
                        key={nutrient.key}
                        className={styles.nutrientSetting}
                      >
                        <div className={styles.toggleRow}>
                          <span className={styles.fieldLabel}>
                            Track {nutrient.label.toLowerCase()}
                          </span>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={`Track ${nutrient.label.toLowerCase()}`}
                            className={`${styles.toggle} ${
                              enabled ? styles.toggleOn : ""
                            }`}
                            onClick={() => toggleNutrient(nutrient.key)}
                            disabled={saving || loggingOut}
                          >
                            <span
                              className={styles.toggleThumb}
                              aria-hidden="true"
                            />
                          </button>
                        </div>

                        {enabled && (
                          <div className={styles.field}>
                            {targetInput(
                              nutrient.key,
                              `Daily ${nutrient.label.toLowerCase()} target`,
                              "g",
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p className={styles.trackingNote}>
                  Only track what matters to you. Switching a nutrient off won't
                  delete your saved target or any previous data.
                </p>

                <div className={styles.weeklyBudget}>
                  <span>Weekly calorie budget</span>

                  <strong>
                    {(Number(targets.calories) * 7).toLocaleString("en-GB")}{" "}
                    kcal
                  </strong>

                  <p>Automatically calculated from your daily target.</p>
                </div>
              </section>

              {/* Activity targets */}
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.iconMatcha}>
                    <Footprints size={24} />
                  </div>

                  <div>
                    <h2>Activity targets</h2>
                    <p>A little bit of moving</p>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="steps">Daily steps</label>

                  {targetInput("steps", "Daily steps", "")}
                </div>
              </section>

              {/* Measurement preferences */}
              <section className={styles.card}>
                <div className={styles.cardHeader}>
                  <div className={styles.iconBlush}>
                    <Ruler size={24} />
                  </div>

                  <div>
                    <h2>Measurement preferences</h2>
                    <p>Your measurements, your way</p>
                  </div>
                </div>

                <fieldset className={styles.preferenceGroup}>
                  <legend>Weight unit</legend>

                  {[
                    { value: "st", label: "Stone and pounds (st / lb)" },
                    { value: "kg", label: "Kilograms (kg)" },
                    { value: "lb", label: "Pounds (lb)" },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`${styles.radioOption} ${
                        weightUnit === option.value ? styles.radioSelected : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="weightUnit"
                        value={option.value}
                        checked={weightUnit === option.value}
                        onChange={(event) => {
                          setWeightUnit(event.target.value);
                          setSuccess("");
                        }}
                        disabled={saving || loggingOut}
                      />

                      <span>{option.label}</span>
                    </label>
                  ))}
                </fieldset>

                <fieldset className={styles.preferenceGroup}>
                  <legend>Distance unit</legend>

                  {[
                    { value: "mi", label: "Miles (mi)" },
                    { value: "km", label: "Kilometres (km)" },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className={`${styles.radioOption} ${
                        distanceUnit === option.value
                          ? styles.radioSelected
                          : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="distanceUnit"
                        value={option.value}
                        checked={distanceUnit === option.value}
                        onChange={(event) => {
                          setDistanceUnit(event.target.value);
                          setSuccess("");
                        }}
                        disabled={saving || loggingOut}
                      />

                      <span>{option.label}</span>
                    </label>
                  ))}
                </fieldset>

                <p className={styles.trackingNote}>
                  Changing your measurement preferences won't affect your
                  previously logged measurements.
                </p>
              </section>

              {success && (
                <div className={styles.success} role="status">
                  {success}
                </div>
              )}

              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving || loggingOut}
              >
                <Save size={19} />

                {saving ? "Saving..." : "Save changes"}
              </button>
            </form>
          )}

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={loggingOut || saving}
          >
            <LogOut size={19} />

            {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </>
      )}
    </div>
  );
}

export default Profile;
