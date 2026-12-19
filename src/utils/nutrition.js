const nutrients = [
  { key: "protein", label: "Protein" },
  { key: "carbs", label: "Carbs" },
  { key: "fibre", label: "Fibre" },
  { key: "fat", label: "Fat" },
];

export function getEnabledNutrients(targets) {
  return nutrients.filter(
    (nutrient) => targets?.[`track_${nutrient.key}`]
  );
}

export function calculateNutritionTotals(
  entries,
  portionField = "quantity"
) {
  const keys = [
    "calories",
    ...nutrients.map((nutrient) => nutrient.key),
  ];

  const totals = {};

  for (const key of keys) {
    let total = 0;
    let knownEntries = 0;
    let missingEntries = 0;

    for (const entry of entries) {
      const value = entry[key];

      if (value == null || value === "") {
        missingEntries++;
        continue;
      }

      total +=
        Number(value) *
        Number(entry[portionField] ?? 1);

      knownEntries++;
    }

    totals[key] = {
      total: knownEntries > 0 ? total : null,
      incomplete: missingEntries > 0,
      knownEntries,
      missingEntries,
    };
  }

  return totals;
}

const MAX_NUTRITION_VALUE = 99999999.99;

function optionalNumber(value) {
  if (value == null || String(value).trim() === "") {
    return null;
  }

  return Number(value);
}

function isValidNutritionValue(value) {
  return (
    Number.isFinite(value) &&
    value >= 0 &&
    value <= MAX_NUTRITION_VALUE
  );
}

export function isValidPortionQuantity(value) {
  const quantity = Number(value);

  return (
    Number.isFinite(quantity) &&
    quantity >= 0.0001 &&
    quantity <= 999999
  );
}

export function getAdditionalNutrients(targets) {
  return nutrients.filter(
    (nutrient) => !targets?.[`track_${nutrient.key}`]
  );
}

export function validateNutrition(
  food,
  { caloriesRequired = true } = {}
) {
  const calories = optionalNumber(food.calories);

  if (
    (caloriesRequired && calories === null) ||
    (calories !== null &&
      !isValidNutritionValue(calories))
  ) {
    return {
      error: "Please enter valid calories.",
      values: null,
    };
  }

  const values = { calories };

  for (const nutrient of nutrients) {
    const value = optionalNumber(food[nutrient.key]);

    if (
      value !== null &&
      !isValidNutritionValue(value)
    ) {
      return {
        error: "Please enter valid nutritional values.",
        values: null,
      };
    }

    values[nutrient.key] = value;
  }

  return { error: null, values };
}