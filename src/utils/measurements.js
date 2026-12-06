
// Weight conversion constants
const KG_PER_LB = 0.45359237
const LB_PER_STONE = 14

// Convert stone and decimal pounds to kilograms
export function stoneToKg(stone, pounds) {
  return (
    Number(stone) * LB_PER_STONE + Number(pounds)
  ) * KG_PER_LB
}

// Convert pounds to kilograms
export function poundsToKg(pounds) {
  return Number(pounds) * KG_PER_LB
}

// Convert kilograms to pounds
export function kgToPounds(kg) {
  return Number(kg) / KG_PER_LB
}

// Convert kilograms to stone and decimal pounds
export function kgToStone(kg) {
  const totalTenths = Math.round(kgToPounds(kg) * 10)
  const stone = Math.floor(totalTenths / 140)
  const pounds = (totalTenths % 140) / 10

  return { stone, pounds }
}

// Display weight using the user's preference
export function formatWeight(kg, unit = 'st') {
  if (kg == null || kg === '') return 'Not logged'

  if (unit === 'kg') {
    return `${Number(kg).toFixed(1)} kg`
  }

  if (unit === 'lb') {
    return `${kgToPounds(kg).toFixed(1)} lb`
  }

  const { stone, pounds } = kgToStone(kg)

  return `${stone} st ${pounds.toFixed(1)} lb`
}

// Distance conversion
const KM_PER_MILE = 1.609344

export function milesToKm(miles) {
  return Number(miles) * KM_PER_MILE
}

export function kmToMiles(km) {
  return Number(km) / KM_PER_MILE
}

// Display distance using the user's preference
export function formatDistance(km, unit = 'mi') {
  if (km == null || km === '') return 'Not logged'

  if (unit === 'km') {
    return `${Number(km).toFixed(2)} km`
  }

  return `${kmToMiles(km).toFixed(2)} mi`
}
