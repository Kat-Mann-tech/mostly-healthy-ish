import { calculateNutritionTotals } from "./nutrition";

export function calculatePlannedNutrition(entries) {
  return calculateNutritionTotals(entries, "portions");
}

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