/**
 * Documented Carbon Footprint & Environmental Impact Calculation Assumptions.
 * IMPORTANT: All outputs derived from these factors are ESTIMATES ONLY — never
 * present estimated reductions as measured or verified environmental impact.
 */

export const EMISSION_FACTORS = {
  electricity_kg_per_kwh: 0.82, // India CEA Baseline CO2 Emission Factor (approx. kg CO2e/kWh)
  water_kg_per_kl: 0.344, // Typical municipal pumping/treatment intensity (kg CO2e per 1,000 L)
  wet_waste_kg_per_kg: 0.45, // Organic waste landfill methane factor (est. kg CO2e/kg)
  dry_waste_kg_per_kg: 0.25, // Mixed non-recycled dry waste factor (est. kg CO2e/kg)
  recycling_offset_kg_per_kg: 0.5, // Conservative avoided virgin material factor (est. kg CO2e/kg)
  tree_absorption_kg_per_year: 21, // Mature tree annual CO2 absorption assumption (kg CO2/yr)
  car_km_kg_per_km: 0.192, // Average passenger petrol car assumption (kg CO2e/km)
};

export const ASSUMPTION_ROWS = [
  {
    source: 'Electricity Grid',
    factor: '0.82 kg CO₂e / kWh',
    basis: 'Illustrative India CEA grid baseline intensity',
    category: 'Electricity',
  },
  {
    source: 'Water Pumping & Supply',
    factor: '0.344 kg CO₂e / 1,000 L',
    basis: 'Standard pumping & treatment energy estimate',
    category: 'Water',
  },
  {
    source: 'Wet / Organic Waste',
    factor: '0.45 kg CO₂e / kg',
    basis: 'Estimated anaerobic landfill emissions factor',
    category: 'Waste',
  },
  {
    source: 'Dry Waste (Landfill)',
    factor: '0.25 kg CO₂e / kg',
    basis: 'Mixed paper/plastic landfill estimate',
    category: 'Waste',
  },
  {
    source: 'Recycling Diversion Credit',
    factor: '−0.50 kg CO₂e / kg',
    basis: 'Conservative avoided-emissions estimate',
    category: 'Offset',
  },
  {
    source: 'Tree Equivalence',
    factor: '21 kg CO₂ / tree / year',
    basis: 'Mature shade tree absorption rule of thumb',
    category: 'Equivalent',
  },
];

export function estimateCarbonMetrics({ electricityKwh = 0, waterLiters = 0, wetKg = 0, dryKg = 0, recyclableKg = 0 }) {
  const elecCo2 = +(electricityKwh * EMISSION_FACTORS.electricity_kg_per_kwh).toFixed(1);
  const waterCo2 = +((waterLiters / 1000) * EMISSION_FACTORS.water_kg_per_kl).toFixed(1);
  const wetCo2 = +(wetKg * EMISSION_FACTORS.wet_waste_kg_per_kg).toFixed(1);
  const dryCo2 = +(dryKg * EMISSION_FACTORS.dry_waste_kg_per_kg).toFixed(1);
  const wasteGrossCo2 = +(wetCo2 + dryCo2).toFixed(1);
  const recyclingOffset = +(recyclableKg * EMISSION_FACTORS.recycling_offset_kg_per_kg).toFixed(1);
  const netCo2 = Math.max(0, +(elecCo2 + waterCo2 + wasteGrossCo2 - recyclingOffset).toFixed(1));
  const treesYearly = +(netCo2 / EMISSION_FACTORS.tree_absorption_kg_per_year).toFixed(1);
  const carKm = Math.round(netCo2 / EMISSION_FACTORS.car_km_kg_per_km);

  return {
    elecCo2,
    waterCo2,
    wetCo2,
    dryCo2,
    wasteGrossCo2,
    recyclingOffset,
    netCo2,
    netTonnes: +(netCo2 / 1000).toFixed(2),
    treesYearly,
    carKm,
  };
}

/**
 * Builds a clearly labelled SIMULATED 6-month historical CO2e trend anchored
 * to the current month's estimated footprint so charts remain grounded in live inputs.
 */
export function buildMonthlyCarbonTrend(currentNetCo2, currentElecCo2, currentWasteCo2) {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const factors = [1.14, 1.09, 1.12, 1.06, 1.03, 1.0];
  return months.map((month, i) => {
    const f = factors[i];
    const elec = +(currentElecCo2 * f).toFixed(1);
    const waste = +(currentWasteCo2 * (0.94 + (f - 1) * 0.8 + 0.06)).toFixed(1);
    const total = +(currentNetCo2 * f).toFixed(1);
    const target = +(total * 0.85).toFixed(1);
    return {
      month,
      electricity: elec,
      waste,
      total,
      target,
      isSimulated: i < months.length - 1,
    };
  });
}

export function buildReductionOpportunities(stats) {
  return [
    {
      id: 'opp-lights',
      title: 'After-Hours Lights & Fans Auto-Off',
      stream: 'Electricity',
      potentialPct: '15% of electricity',
      estCo2ReductionKg: +(stats.elecCo2 * 0.15).toFixed(1),
      action: 'Enforce schedule checks on Labs & classrooms via Electricity alerts.',
    },
    {
      id: 'opp-solar',
      title: 'Rooftop Solar PV Expansion (Phase 1)',
      stream: 'Electricity',
      potentialPct: '20% grid offset',
      estCo2ReductionKg: +(stats.elecCo2 * 0.2).toFixed(1),
      action: 'Displace daytime peak grid demand with clean rooftop generation.',
    },
    {
      id: 'opp-compost',
      title: 'On-Campus Wet Waste Composting',
      stream: 'Waste',
      potentialPct: '60% of wet waste',
      estCo2ReductionKg: +(stats.wetCo2 * 0.6).toFixed(1),
      action: 'Divert Canteen & pantry organic waste away from landfill.',
    },
    {
      id: 'opp-recycle',
      title: 'Dry Waste Segregation Boost (+15%)',
      stream: 'Waste',
      potentialPct: 'Higher MRF diversion',
      estCo2ReductionKg: +(stats.dryCo2 * 0.35).toFixed(1),
      action: 'Increase dual-bin compliance across CSIT, CSE & MECH corridors.',
    },
  ];
}
