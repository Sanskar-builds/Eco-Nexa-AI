import { ImpactRecord } from '../models/ImpactRecord.js';

const INR_PER_KWH = 8.0;
const INR_PER_LITER = 0.06;
const CO2_KG_PER_KWH = 0.82; // India grid emission factor

export function calculateImpactPreview({
  baseline_kwh = 2500,
  proposed_electricity_reduction_pct = 20,
  baseline_water_liters = 10000,
  proposed_water_reduction_pct = 20,
}) {
  const baseKwh = Number(baseline_kwh);
  const elecPct = Number(proposed_electricity_reduction_pct);
  const baseWater = Number(baseline_water_liters);
  const waterPct = Number(proposed_water_reduction_pct);

  const estimated_kwh_saved = +(baseKwh * (elecPct / 100)).toFixed(2);
  const estimated_water_saved_liters = +(baseWater * (waterPct / 100)).toFixed(2);
  const electricity_cost_saved_inr = +(estimated_kwh_saved * INR_PER_KWH).toFixed(2);
  const water_cost_saved_inr = +(estimated_water_saved_liters * INR_PER_LITER).toFixed(2);
  const estimated_cost_savings_inr = +(electricity_cost_saved_inr + water_cost_saved_inr).toFixed(2);
  const co2_reduced_kg = +(estimated_kwh_saved * CO2_KG_PER_KWH).toFixed(2);

  return {
    baseline_kwh: baseKwh,
    proposed_electricity_reduction_pct: elecPct,
    estimated_kwh_saved,
    baseline_water_liters: baseWater,
    proposed_water_reduction_pct: waterPct,
    estimated_water_saved_liters,
    electricity_cost_saved_inr,
    water_cost_saved_inr,
    estimated_cost_savings_inr,
    co2_reduced_kg,
    trees_equivalent: +(co2_reduced_kg / 21).toFixed(1),
    annual_kwh_saved: +(estimated_kwh_saved * 12).toFixed(2),
    annual_water_saved_liters: +(estimated_water_saved_liters * 12).toFixed(2),
    annual_cost_savings_inr: +(estimated_cost_savings_inr * 12).toFixed(2),
    annual_co2_reduced_kg: +(co2_reduced_kg * 12).toFixed(2),
  };
}

export async function listImpactRecords() {
  const records = await ImpactRecord.findAll();
  const totals = records.reduce(
    (acc, r) => {
      acc.estimated_kwh_saved += Number(r.estimated_kwh_saved || 0);
      acc.verified_kwh_saved += Number(r.verified_kwh_saved || 0);
      acc.estimated_water_saved_liters += Number(r.estimated_water_saved_liters || 0);
      acc.verified_water_saved_liters += Number(r.verified_water_saved_liters || 0);
      acc.estimated_cost_savings_inr += Number(r.estimated_cost_savings_inr || 0);
      acc.co2_reduced_kg += Number(r.co2_reduced_kg || 0);
      return acc;
    },
    {
      estimated_kwh_saved: 0,
      verified_kwh_saved: 0,
      estimated_water_saved_liters: 0,
      verified_water_saved_liters: 0,
      estimated_cost_savings_inr: 0,
      co2_reduced_kg: 0,
    }
  );
  return { totals, records };
}

export async function saveImpactScenario(payload) {
  const calc = calculateImpactPreview(payload);
  return ImpactRecord.create({
    department_id: payload.department_id || null,
    scenario_name: payload.scenario_name || 'Campus Sustainability Scenario',
    ...calc,
    verified_kwh_saved: 0,
    verified_water_saved_liters: 0,
    status: 'estimated',
  });
}

export async function verifyImpactScenario(id, payload) {
  return ImpactRecord.verify(id, payload);
}
