// Calculate planned nutrition for a collection of meals
export function calculatePlannedNutrition(entries) {
  const nutrients = [
    "calories",
    "protein",
    "carbs",
    "fibre",
    "fat",
  ];

  const totals = {};

  for (const nutrient of nutrients) {
    let total = 0;
    let knownEntries = 0;
    let missingEntries = 0;

    for (const entry of entries) {
      const value = entry[nutrient];

      if (value == null || value === "") {
        missingEntries++;
        continue;
      }

      total +=
        Number(value) * Number(entry.portions ?? 1);

      knownEntries++;
    }

    totals[nutrient] = {
      total: knownEntries > 0 ? total : null,
      incomplete: missingEntries > 0,
      knownEntries,
      missingEntries,
    };
  }

  return totals;
}

// Format a planned nutritional total
export function formatPlannedNutrition(
  result,
  decimals = 1,
  unit = "g"
) {
  if (!result || result.total == null) {
    return "—";
  }

  const value = Number(
    result.total.toFixed(decimals)
  );

  return `${value.toLocaleString("en-GB")}${
    unit ? ` ${unit}` : ""
  }`;
}