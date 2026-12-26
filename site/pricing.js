// Wedding estimator rates, all in Mexican pesos. Update them here.
export const WEDDING_PRICING = {
  guests: { min: 100, max: 500, step: 50, default: 200 },
  // Audio y DJ base price: the first row whose limit covers the guest count wins.
  base: [
    { upTo: 100, price: 60000 },
    { upTo: 150, price: 70000 },
    { upTo: 200, price: 75000 },
    { upTo: 350, price: 85000 },
    { upTo: Infinity, price: 95000 },
  ],
  // Audio y DJ is always included (its price is the base above). Each add-on is chosen on its own.
  included: 'Audio y DJ',
  addons: [
    { service: 'Iluminación de pista', price: 15000 },
    { service: 'Láseres', price: 25000 },
    { service: 'Iluminación arquitectónica', price: 20000 },
    // grows with the guest count: price for `guests`, plus `perStep` for every `step` guests above it
    { service: 'Iluminación puntual de mesas', byGuests: { guests: 100, price: 20000, step: 10, perStep: 1000 } },
  ],
}

/** `selected` lists the positions of the chosen add-ons in `pricing.addons`. */
export function estimate(guests, selected = [], pricing = WEDDING_PRICING) {
  let total = pricing.base.find((row) => guests <= row.upTo).price
  for (const { price, byGuests } of selected.map((i) => pricing.addons[i])) {
    total += byGuests ? byGuests.price + ((guests - byGuests.guests) / byGuests.step) * byGuests.perStep : price
  }
  return total
}
