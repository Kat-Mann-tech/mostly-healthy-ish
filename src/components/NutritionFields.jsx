import { ChevronDown, ChevronUp } from "lucide-react";

function NutritionFields({
  food,
  enabledNutrients,
  additionalNutrients,
  showExtra,
  setShowExtra,
  onChange,
  saving,
  idPrefix,
  styles,
}) {
  function renderNutrientInput(nutrient) {
    const id = `${idPrefix}-${nutrient.key}`;

    return (
      <div className={styles.field} key={nutrient.key}>
        <label htmlFor={id}>
          {nutrient.label} (g)
        </label>

        <input
          id={id}
          type="number"
          inputMode="decimal"
          min="0"
          max="99999999.99"
          step="0.01"
          placeholder="Optional"
          value={food[nutrient.key] ?? ""}
          onChange={(event) =>
            onChange(nutrient.key, event.target.value)
          }
          disabled={saving}
        />
      </div>
    );
  }

  return (
    <>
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
            aria-expanded={showExtra}
            onClick={() =>
              setShowExtra((previous) => !previous)
            }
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
    </>
  );
}

export default NutritionFields;