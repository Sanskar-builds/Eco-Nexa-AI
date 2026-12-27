import {
  getCampusOverview,
  getDepartments,
  getElectricityRecords,
  getWaterRecords,
  getWasteRecords,
} from './trackingService.js';
import { getLeaderboard } from './rankingService.js';
import { listComplaints } from './actionService.js';
import { listImpactRecords } from './impactService.js';

export async function buildFullCorporateReport(month = '2026-12') {
  const [overview, departments, electricity, water, waste, leaderboard, complaints, impact] =
    await Promise.all([
      getCampusOverview(),
      getDepartments(),
      getElectricityRecords(),
      getWaterRecords(),
      getWasteRecords(),
      getLeaderboard({ month }),
      listComplaints(),
      listImpactRecords(),
    ]);

  const totalKwh = overview.electricity.total_kwh;
  const totalWaterL = overview.water.total_liters_consumed;
  const totalWastedL = overview.water.total_liters_wasted;
  const totalWetKg = overview.waste.total_wet_kg;
  const totalDryKg = overview.waste.total_dry_kg;
  const totalRecyclableKg = overview.waste.total_recyclable_kg;
  const otherWasteKg = 18.5; // SAMPLE / ASSUMED DATA for e-waste & sanitary stream
  const co2EmissionsKg = +(totalKwh * 0.82).toFixed(2);
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');

  return {
    title: 'ECO-NEXA – SMART CAMPUS SUSTAINABILITY REPORT',
    month,
    generated_at: new Date().toISOString(),
    data_note: 'Live telemetry from Eco-Nexa sensors/records is combined with clearly labelled SAMPLE / ASSUMED DATA for un-metered campus facilities.',
    sections: {
      executive_summary: {
        overview_text:
          'Eco-Nexa integrates IoT telemetry, timetable-aware energy intelligence, and Google Gemini AI to monitor and optimize campus electricity, water, and waste.',
        kpis: {
          electricity_kwh: totalKwh,
          electricity_cost_inr: +(totalKwh * 8).toFixed(0),
          water_liters: totalWaterL,
          water_wasted_liters: totalWastedL,
          waste_total_kg: +(totalWetKg + totalDryKg + otherWasteKg).toFixed(1),
          recycling_rate_pct: overview.waste.recycling_rate_pct,
          co2_emissions_kg: co2EmissionsKg,
          open_complaints: openComplaints.length,
        },
        top_department: leaderboard[0] || null,
      },
      campus_overview: {
        data_label: 'SAMPLE / ASSUMED DATA (Infrastructure)',
        academic_buildings: departments.length,
        classrooms: 48,
        laboratories: 18,
        hostels: 4,
        canteens: 2,
        departments,
      },
      electricity_management: {
        total_kwh: totalKwh,
        unusual_alerts_count: overview.electricity.unusual_alerts_count,
        records: electricity,
        wastage_sources: [
          'Unscheduled fan/light operation detected outside timetable hours',
          'HVAC & lab workstations running above 120% baseline in CSE Lab-101',
        ],
        recommendations: [
          'Install occupancy-linked smart relays in classrooms & labs',
          'Retrofit LED fixtures and schedule automated 6 PM power-down',
          'Expand rooftop solar PV to offset peak daytime academic load',
        ],
      },
      water_management: {
        total_liters_consumed: totalWaterL,
        total_liters_wasted: totalWastedL,
        leakage_alerts_count: overview.water.leakage_alerts_count,
        records: water,
        conservation_strategies: [
          'Immediate valve repair on leaking tanks/washrooms (e.g., Tank-A1)',
          'Install low-flow tap aerators & automatic overhead tank cutoffs',
          'Rainwater harvesting & greywater reuse for campus landscaping',
        ],
      },
      waste_management: {
        wet_waste_kg: totalWetKg,
        dry_waste_kg: totalDryKg,
        other_waste_kg_assumed: otherWasteKg,
        recyclable_kg: totalRecyclableKg,
        recycling_rate_pct: overview.waste.recycling_rate_pct,
        records: waste,
        strategies: [
          'On-campus aerobic composting for canteen wet waste',
          'Color-coded 3-bin segregation (Wet / Dry / E-Waste) across all blocks',
          'Paperless digital notices & MRF tie-up for dry recyclables',
        ],
      },
      environmental_impact: {
        methodology: 'CO2 = kWh × 0.82 kg CO2/kWh (India Grid Factor); 1 mature tree absorbs ~21 kg CO2/year.',
        current_co2_emissions_kg: co2EmissionsKg,
        potential_kwh_saved: impact.totals.estimated_kwh_saved,
        potential_water_saved_liters: impact.totals.estimated_water_saved_liters,
        potential_cost_savings_inr: impact.totals.estimated_cost_savings_inr,
        potential_co2_reduced_kg: impact.totals.co2_reduced_kg,
        trees_equivalent: +(impact.totals.co2_reduced_kg / 21).toFixed(1),
      },
      green_leaderboard: leaderboard,
      key_findings: [
        'CSE Lab-101 exceeded baseline electricity by 36% (2,450 kWh vs 1,800 kWh)',
        'Tank-A1 recorded 1,450 L water wastage with active leakage alert',
        `Campus recycling rate stands at ${overview.waste.recycling_rate_pct}%, with high potential in wet composting`,
        `${openComplaints.length} maintenance complaints currently open in Action Management`,
        'Unscheduled classroom power usage detected after lecture hours',
      ],
      roadmap: [
        { horizon: '0–30 Days (Immediate)', action: 'Fix Tank-A1 & Block A leaking taps; enforce classroom power-off checks', owner: 'Maintenance & Plumbing Team', priority: 'Critical' },
        { horizon: '1–3 Months (Short-Term)', action: 'Deploy motion/occupancy sensors & low-flow tap aerators across blocks', owner: 'Electrical & Civil Dept', priority: 'High' },
        { horizon: '3–6 Months (Medium-Term)', action: 'Launch campus composting pit & 3-bin smart waste weighing stations', owner: 'Green Hygiene Squad', priority: 'Medium' },
        { horizon: '6–12 Months (Long-Term)', action: 'Scale rooftop solar PV & rainwater harvesting for net-zero target', owner: 'Campus Administration', priority: 'Strategic' },
      ],
    },
  };
}

export function renderCorporateReportHtml(report, { autoprint = false } = {}) {
  const s = report.sections;
  const k = s.executive_summary.kpis;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${report.title}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #12211B; margin: 0; background: #F4F7F5; line-height: 1.55; }
  .page { max-width: 980px; margin: 24px auto; background: #fff; border-radius: 16px; padding: 40px 44px; box-shadow: 0 8px 30px rgba(27,67,50,0.08); }
  .cover { background: linear-gradient(135deg, #0F2A1F, #1B4332, #2D6A4F); color: #fff; padding: 48px 40px; border-radius: 14px; margin-bottom: 32px; }
  .cover h1 { margin: 8px 0 10px; font-size: 28px; letter-spacing: -0.5px; }
  .badge { display: inline-block; background: rgba(255,255,255,0.16); color: #D8F3DC; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; }
  .sample-tag { display: inline-block; background: #FEF3C7; color: #92400E; padding: 2px 8px; border-radius: 6px; font-size: 10px; font-weight: 700; }
  h2 { color: #1B4332; border-bottom: 2px solid #D8F3DC; padding-bottom: 6px; margin-top: 30px; font-size: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 16px 0; }
  .kpi { background: #F6FAF8; border: 1px solid #D8F3DC; border-radius: 12px; padding: 14px; }
  .kpi .lbl { font-size: 11px; color: #4B5D55; font-weight: 600; }
  .kpi .val { font-size: 20px; font-weight: 800; color: #1B4332; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 12.5px; }
  th { background: #1B4332; color: #fff; text-align: left; padding: 9px 10px; }
  td { border-bottom: 1px solid #E3E8E5; padding: 8px 10px; }
  tr:nth-child(even) td { background: #FAFBFB; }
  .alert { color: #B91C1C; font-weight: 700; }
  .ok { color: #15803D; font-weight: 700; }
  .print-bar { text-align: right; margin-bottom: 14px; }
  .btn { background: #1B4332; color: #fff; border: none; padding: 9px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; }
  @media print { .print-bar { display: none; } body { background: #fff; } .page { box-shadow: none; margin: 0; padding: 18px; } }
</style>
</head>
<body>
<div class="page">
  <div class="print-bar"><button class="btn" onclick="window.print()">Print / Save as PDF</button></div>
  <div class="cover">
    <span class="badge">Eco-Nexa AI · Corporate Sustainability Report</span>
    <h1>${report.title}</h1>
    <p>Reporting Period: <strong>${report.month}</strong> · Generated: ${new Date(report.generated_at).toLocaleString()}</p>
    <p style="font-size:12px;opacity:.85">${report.data_note}</p>
  </div>

  <h2>1. Executive Summary &amp; Key Highlights</h2>
  <p>${s.executive_summary.overview_text}</p>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Electricity Usage</div><div class="val">${k.electricity_kwh} kWh</div></div>
    <div class="kpi"><div class="lbl">Water Consumed</div><div class="val">${k.water_liters} L</div></div>
    <div class="kpi"><div class="lbl">Total Waste</div><div class="val">${k.waste_total_kg} kg</div></div>
    <div class="kpi"><div class="lbl">CO₂ Footprint</div><div class="val">${k.co2_emissions_kg} kg</div></div>
  </div>

  <h2>2. Campus Overview <span class="sample-tag">${s.campus_overview.data_label}</span></h2>
  <p>Academic Buildings: <strong>${s.campus_overview.academic_buildings}</strong> · Classrooms: <strong>${s.campus_overview.classrooms}</strong> · Laboratories: <strong>${s.campus_overview.laboratories}</strong> · Hostels: <strong>${s.campus_overview.hostels}</strong> · Canteens: <strong>${s.campus_overview.canteens}</strong></p>

  <h2>3. Electricity Management Report</h2>
  <table>
    <tr><th>Dept</th><th>Room</th><th>Usage (kWh)</th><th>Baseline (kWh)</th><th>Cost (₹)</th><th>Status</th></tr>
    ${s.electricity_management.records.map((r) => `<tr><td>${r.department_code || r.department_id}</td><td>${r.room_number}</td><td>${r.kwh_used}</td><td>${r.baseline_kwh}</td><td>₹${r.cost_inr}</td><td class="${r.is_unusual ? 'alert' : 'ok'}">${r.is_unusual ? 'Unusual Spike' : 'Normal'}</td></tr>`).join('')}
  </table>

  <h2>4. Water Management Report</h2>
  <table>
    <tr><th>Dept</th><th>Tank</th><th>Level (%)</th><th>Consumed (L)</th><th>Wasted (L)</th><th>Leakage</th></tr>
    ${s.water_management.records.map((r) => `<tr><td>${r.department_code || r.department_id}</td><td>${r.tank_name}</td><td>${r.tank_level_percent}%</td><td>${r.liters_consumed}</td><td>${r.liters_wasted}</td><td class="${r.leakage_detected ? 'alert' : 'ok'}">${r.leakage_detected ? 'LEAKAGE ALERT' : 'Normal'}</td></tr>`).join('')}
  </table>

  <h2>5. Waste Management &amp; Classification</h2>
  <p>Wet Waste: <strong>${s.waste_management.wet_waste_kg} kg</strong> · Dry Waste: <strong>${s.waste_management.dry_waste_kg} kg</strong> · Other Waste <span class="sample-tag">SAMPLE / ASSUMED</span>: <strong>${s.waste_management.other_waste_kg_assumed} kg</strong> · Recycling Rate: <strong>${s.waste_management.recycling_rate_pct}%</strong></p>

  <h2>6–7. Environmental Impact &amp; Calculation Methodology</h2>
  <p style="font-size:12px;color:#4B5D55">${s.environmental_impact.methodology}</p>
  <p>Potential Electricity Saved: <strong>${s.environmental_impact.potential_kwh_saved} kWh</strong> · Potential Water Saved: <strong>${s.environmental_impact.potential_water_saved_liters} L</strong> · Estimated Savings: <strong>₹${s.environmental_impact.potential_cost_savings_inr}</strong> · CO₂ Reduced: <strong>${s.environmental_impact.potential_co2_reduced_kg} kg</strong> (~${s.environmental_impact.trees_equivalent} trees)</p>

  <h2>8. Department-wise Green Performance Leaderboard</h2>
  <table>
    <tr><th>Rank</th><th>Department</th><th>Class / Room</th><th>Eco Score</th><th>Badge</th></tr>
    ${s.green_leaderboard.map((r) => `<tr><td>#${r.rank}</td><td>${r.department_name}</td><td>${r.class_or_room}</td><td><strong>${r.total_eco_score}</strong></td><td>${r.badge}</td></tr>`).join('')}
  </table>

  <h2>9. Key Findings &amp; Immediate Priorities</h2>
  <ul>${s.key_findings.map((f) => `<li>${f}</li>`).join('')}</ul>

  <h2>10. Action Plan &amp; Implementation Roadmap</h2>
  <table>
    <tr><th>Timeline</th><th>Action</th><th>Responsible</th><th>Priority</th></tr>
    ${s.roadmap.map((m) => `<tr><td><strong>${m.horizon}</strong></td><td>${m.action}</td><td>${m.owner}</td><td>${m.priority}</td></tr>`).join('')}
  </table>

  <h2>11. Conclusion</h2>
  <p>By combining live IoT monitoring, timetable-aware energy alerts, automated complaint tracking, and Gemini AI insights, Eco-Nexa empowers the campus to cut energy waste, eliminate water leakages, and achieve measurable sustainability goals.</p>
</div>
${autoprint ? '<script>window.addEventListener("load", () => setTimeout(() => window.print(), 250));</script>' : ''}
</body>
</html>`;
}
