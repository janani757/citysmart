/* ═══════════════════════════════════════════════════════════════
   co2Model.js — CO₂ & fuel emission estimates for idling vehicles
   ═══════════════════════════════════════════════════════════════ */

// Average idle CO₂ emissions (kg per hour) by vehicle type
const IDLE_CO2_KG_HR = {
  car:  2.3,
  auto: 1.6,
  bus:  11.5,
  bike: 0.7,
};

// CO₂ produced per litre of petrol burned (kg)
const CO2_PER_LITRE = 2.31;

/**
 * Compute aggregate CO₂ and fuel consumption for idling vehicles.
 *
 * @param {number} idlingCount — total number of idling vehicles (speed < 2 m/s)
 * @param {{ car: number, auto: number, bus: number, bike: number }} vehicleBreakdown
 *        — number of idling vehicles per type.
 *          If breakdown totals don't match idlingCount, results are
 *          scaled proportionally using the known breakdown ratios.
 * @returns {{ co2KgHr: number, fuelLHr: number }}
 */
export function computeEmissions(idlingCount, vehicleBreakdown) {
  if (!vehicleBreakdown || idlingCount <= 0) {
    return { co2KgHr: 0, fuelLHr: 0 };
  }

  const breakdownTotal =
    (vehicleBreakdown.car  || 0) +
    (vehicleBreakdown.auto || 0) +
    (vehicleBreakdown.bus  || 0) +
    (vehicleBreakdown.bike || 0);

  // If breakdown is empty, use a weighted average
  if (breakdownTotal === 0) {
    const avgCo2 =
      (IDLE_CO2_KG_HR.car * 0.49) +
      (IDLE_CO2_KG_HR.auto * 0.20) +
      (IDLE_CO2_KG_HR.bus * 0.065) +
      (IDLE_CO2_KG_HR.bike * 0.245);
    const co2KgHr = avgCo2 * idlingCount;
    return {
      co2KgHr: Math.round(co2KgHr * 100) / 100,
      fuelLHr: Math.round((co2KgHr / CO2_PER_LITRE) * 100) / 100,
    };
  }

  // Scale factor if breakdown doesn't exactly match idlingCount
  const scale = breakdownTotal > 0 ? idlingCount / breakdownTotal : 1;

  const co2KgHr =
    (vehicleBreakdown.car  || 0) * IDLE_CO2_KG_HR.car  * scale +
    (vehicleBreakdown.auto || 0) * IDLE_CO2_KG_HR.auto * scale +
    (vehicleBreakdown.bus  || 0) * IDLE_CO2_KG_HR.bus  * scale +
    (vehicleBreakdown.bike || 0) * IDLE_CO2_KG_HR.bike * scale;

  const fuelLHr = co2KgHr / CO2_PER_LITRE;

  return {
    co2KgHr: Math.round(co2KgHr * 100) / 100,
    fuelLHr: Math.round(fuelLHr * 100) / 100,
  };
}

export default computeEmissions;
