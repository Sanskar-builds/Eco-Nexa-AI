import { GoogleGenAI } from '@google/genai';
import { getCampusOverview, getElectricityRecords } from './trackingService.js';
import { listComplaints } from './actionService.js';
import { getLeaderboard } from './rankingService.js';
import { listImpactRecords } from './impactService.js';
import { getClassroomAlertHistory } from './classroomEnergyService.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

function getClient() {
  if (!process.env.GEMINI_API_KEY) return null;
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

function buildFallbackAnalysis(overview, complaints, leaderboard) {
  return {
    source: 'rule-based-fallback',
    unusual_consumption: [
      ...overview.electricity.alerts.map((a) => ({
        type: 'electricity',
        location: `${a.department_code || 'Dept'} - ${a.room_number}`,
        detail: a.alert_message || `High usage: ${a.kwh_used} kWh`,
      })),
      ...overview.water.alerts.map((w) => ({
        type: 'water',
        location: `${w.department_code || 'Dept'} - ${w.tank_name}`,
        detail: `Leakage detected: ${w.liters_wasted} L wasted, tank at ${w.tank_level_percent}%`,
      })),
    ],
    recommendations: [
      'Inspect CSE Lab-101 HVAC & workstation idle power schedules to cut the 36% electricity spike.',
      'Dispatch plumbing team immediately to Tank-A1 (1,450 L wasted).',
      'Increase wet waste composting in Mechanical Block B to boost campus diversion rate.',
    ],
    forecast_next_month: {
      electricity_kwh_projected: +(overview.electricity.total_kwh * 0.92).toFixed(1),
      water_liters_projected: +(overview.water.total_liters_consumed * 0.88).toFixed(1),
      waste_recycling_rate_target_pct: Math.min(95, +(overview.waste.recycling_rate_pct + 8).toFixed(1)),
    },
    pending_complaints_count: complaints.filter((c) => c.status !== 'Resolved').length,
    top_department: leaderboard[0]?.department_name || 'ECE',
  };
}

function buildFallbackReport(month, overview, complaints, leaderboard) {
  return {
    source: 'rule-based-fallback',
    month,
    title: `EcoCampus AI Monthly Sustainability Report (${month})`,
    comparison: {
      electricity_kwh: overview.electricity.total_kwh,
      water_liters: overview.water.total_liters_consumed,
      water_wasted_liters: overview.water.total_liters_wasted,
      wet_waste_kg: overview.waste.total_wet_kg,
      dry_waste_kg: overview.waste.total_dry_kg,
      recycling_rate_pct: overview.waste.recycling_rate_pct,
    },
    problem_areas: [
      `${overview.electricity.unusual_alerts_count} unusual electricity spike(s) detected`,
      `${overview.water.leakage_alerts_count} water leakage alert(s) active`,
      `${complaints.filter((c) => c.status === 'Pending').length} pending maintenance complaint(s)`,
    ],
    recommended_actions: [
      'Enable auto-off timers in Seminar Halls and Computer Labs after 6 PM.',
      'Install low-flow aerators on Block A & Block B washroom taps.',
      'Reward top-performing department (ECE) with monthly Green Trophy.',
    ],
    top_performer: leaderboard[0] || null,
  };
}

export async function runAiAnalysis() {
  const [overview, complaints, leaderboard] = await Promise.all([
    getCampusOverview(),
    listComplaints(),
    getLeaderboard(),
  ]);

  const ai = getClient();
  if (!ai) return buildFallbackAnalysis(overview, complaints, leaderboard);

  const prompt = `
You are EcoCampus AI, a campus sustainability analyst.
Analyze the following live campus metrics and return ONLY valid JSON with keys:
"unusual_consumption" (array of {type, location, detail}),
"recommendations" (array of 3-5 actionable strings),
"forecast_next_month" ({electricity_kwh_projected, water_liters_projected, waste_recycling_rate_target_pct}),
"summary" (string).

Data:
${JSON.stringify({ overview, openComplaints: complaints.filter((c) => c.status !== 'Resolved'), topDepartment: leaderboard[0] })}
`;

  try {
    const response = await ai.models.generateContent({ model: MODEL, contents: prompt });
    const cleaned = response.text.replace(/```json|```/g, '').trim();
    return { source: 'gemini-ai', ...JSON.parse(cleaned) };
  } catch (err) {
    console.warn('[AI Analysis] Gemini unavailable, using fallback:', err.message);
    return buildFallbackAnalysis(overview, complaints, leaderboard);
  }
}

export async function generateMonthlyReport(month = '2026-12') {
  const [overview, complaints, leaderboard] = await Promise.all([
    getCampusOverview(),
    listComplaints(),
    getLeaderboard({ month }),
  ]);

  const ai = getClient();
  if (!ai) return buildFallbackReport(month, overview, complaints, leaderboard);

  const prompt = `
Generate a concise, executive Monthly Sustainability Report for ${month} in valid JSON with keys:
"title", "executive_summary", "problem_areas" (array of strings), "improvements" (array of strings), "recommended_actions" (array of strings).
Data:
${JSON.stringify({ overview, complaints, leaderboard })}
`;

  try {
    const response = await ai.models.generateContent({ model: MODEL, contents: prompt });
    const cleaned = response.text.replace(/```json|```/g, '').trim();
    return { source: 'gemini-ai', month, comparison: overview, ...JSON.parse(cleaned) };
  } catch (err) {
    console.warn('[AI Report] Gemini unavailable, using fallback:', err.message);
    return buildFallbackReport(month, overview, complaints, leaderboard);
  }
}

function buildSmartChatFallback(message, isHindi, ctx) {
  const q = message.toLowerCase();
  const { overview, leaderboard, openComplaints, classroomAlerts, impactTotals } = ctx;

  if (/\b(rank|leaderboard|top|best|score|badge|department|विभाग|रैंक|लीडरबोर्ड)\b/i.test(q)) {
    const top = leaderboard[0];
    const second = leaderboard[1];
    return isHindi
      ? `ग्रीन लीडरबोर्ड में ${top?.department_name} (${top?.department_code}) ${top?.total_eco_score} Eco Score और "${top?.badge}" बैज के साथ नंबर 1 पर है। दूसरे स्थान पर ${second?.department_code} (${second?.total_eco_score}) है।`
      : `On the Green Leaderboard, ${top?.department_name} (${top?.department_code}) ranks #1 with an Eco Score of ${top?.total_eco_score} (${top?.badge}), followed by ${second?.department_code} at ${second?.total_eco_score}.`;
  }

  if (/\b(water|tank|leak|pani|पानी|लीकेज|टैंक)\b/i.test(q)) {
    const leak = overview.water.alerts[0];
    return isHindi
      ? `कुल पानी की खपत ${overview.water.total_liters_consumed} लीटर है और ${overview.water.total_liters_wasted} लीटर पानी बर्बाद हुआ। ${leak ? `${leak.department_code} के ${leak.tank_name} में लीकेज अलर्ट है (${leak.liters_wasted} लीटर बर्बाद, टैंक लेवल ${leak.tank_level_percent}%)।` : 'अभी कोई सक्रिय लीकेज नहीं है।'}`
      : `Total water consumed is ${overview.water.total_liters_consumed} L with ${overview.water.total_liters_wasted} L wasted. ${leak ? `Active leakage alert at ${leak.department_code} ${leak.tank_name} (${leak.liters_wasted} L wasted, tank at ${leak.tank_level_percent}%).` : 'No active leakages detected.'}`;
  }

  if (/\b(electric|power|kwh|fan|light|bijli|बिजली|पंखा|लाइट|स्पइक)\b/i.test(q)) {
    const spike = overview.electricity.alerts[0];
    return isHindi
      ? `कुल बिजली खपत ${overview.electricity.total_kwh} kWh है और ${overview.electricity.unusual_alerts_count} असामान्य अलर्ट हैं। ${spike ? `${spike.department_code} के ${spike.room_number} में ${spike.kwh_used} kWh खपत दर्ज हुई है।` : ''} क्लासरूम शेड्यूल के बाहर ${classroomAlerts.length} पावर अलर्ट लॉग हैं।`
      : `Total electricity usage is ${overview.electricity.total_kwh} kWh with ${overview.electricity.unusual_alerts_count} unusual alert(s). ${spike ? `Highest spike is in ${spike.department_code} ${spike.room_number} (${spike.kwh_used} kWh).` : ''} ${classroomAlerts.length} unscheduled classroom power alert(s) logged.`;
  }

  if (/\b(waste|bin|dustbin|wet|dry|recycl|kachra|कचरा|गीला|सूखा)\b/i.test(q)) {
    return isHindi
      ? `कैंपस में कुल ${overview.waste.total_wet_kg} किग्रा गीला कचरा और ${overview.waste.total_dry_kg} किग्रा सूखा कचरा दर्ज हुआ है। रीसाइक्लिंग दर ${overview.waste.recycling_rate_pct}% (${overview.waste.total_recyclable_kg} किग्रा रीसाइक्लेबल) है।`
      : `Campus waste totals ${overview.waste.total_wet_kg} kg wet and ${overview.waste.total_dry_kg} kg dry waste, with a ${overview.waste.recycling_rate_pct}% recycling rate (${overview.waste.total_recyclable_kg} kg recyclable).`;
  }

  if (/\b(complaint|action|issue|pending|tap|maintenance|शिकायत|नल|पेंडिंग)\b/i.test(q)) {
    const latest = openComplaints[0];
    return isHindi
      ? `अभी ${openComplaints.length} शिकायतें पेंडिंग या प्रोग्रेस में हैं। ${latest ? `ताज़ा शिकायत: "${latest.title}" (${latest.location}, स्थिति: ${latest.status})।` : 'सभी शिकायतें हल हो चुकी हैं।'}`
      : `There are currently ${openComplaints.length} open complaints. ${latest ? `Latest: "${latest.title}" at ${latest.location} (${latest.status}).` : 'All complaints are resolved.'}`;
  }

  if (/\b(impact|save|saving|cost|co2|money|बचत|पैसे)\b/i.test(q)) {
    return isHindi
      ? `इम्पैक्ट कैलकुलेटर के अनुसार अनुमानित बिजली बचत ${impactTotals.estimated_kwh_saved} kWh, पानी बचत ${impactTotals.estimated_water_saved_liters} लीटर, और कुल आर्थिक बचत ₹${impactTotals.estimated_cost_savings_inr} (CO2 में ${impactTotals.co2_reduced_kg} किग्रा कमी) है।`
      : `Impact Calculator shows ${impactTotals.estimated_kwh_saved} kWh electricity savings, ${impactTotals.estimated_water_saved_liters} L water savings, ₹${impactTotals.estimated_cost_savings_inr} cost savings, and ${impactTotals.co2_reduced_kg} kg CO2 reduced.`;
  }

  return isHindi
    ? `Pramsathi AI सारांश: कुल बिजली खपत ${overview.electricity.total_kwh} kWh (${overview.electricity.unusual_alerts_count} अलर्ट), पानी ${overview.water.total_liters_consumed} लीटर (${overview.water.leakage_alerts_count} लीकेज), रीसाइक्लिंग दर ${overview.waste.recycling_rate_pct}%, और पेंडिंग शिकायतें ${openComplaints.length} हैं।`
    : `Pramsathi AI Summary: Electricity is ${overview.electricity.total_kwh} kWh (${overview.electricity.unusual_alerts_count} alert), water is ${overview.water.total_liters_consumed} L (${overview.water.leakage_alerts_count} leakage), recycling rate is ${overview.waste.recycling_rate_pct}%, and ${openComplaints.length} complaints are open.`;
}

export async function chatWithEcoAi(message, language = 'auto') {
  const [overview, leaderboard, complaints, electricity, impactData] = await Promise.all([
    getCampusOverview(),
    getLeaderboard(),
    listComplaints(),
    getElectricityRecords(),
    listImpactRecords(),
  ]);
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const classroomAlerts = getClassroomAlertHistory();
  const context = {
    overview,
    leaderboard,
    openComplaints,
    classroomAlertsCount: classroomAlerts.length,
    classroomAlerts: classroomAlerts.slice(0, 5),
    fansOnRooms: electricity.filter((e) => e.fan_status === 'ON').map((e) => e.room_number),
    impactTotals: impactData.totals,
  };

  const isHindi =
    language === 'hi-IN' ||
    /[\u0900-\u097F]/.test(message) ||
    /\b(kya|kitna|kitni|kaun|kaise|bijli|pani|kachra|batao|hai|mein|kaunsa|sabse)\b/i.test(message);

  const fallbackReply = buildSmartChatFallback(message, isHindi, context);

  const ai = getClient();
  if (!ai) return { source: 'rule-based-fallback', reply: fallbackReply };

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `You are Pramsathi AI, an accurate bilingual (Hindi & English) voice & chat assistant for EcoCampus AI.
Rules:
1. Answer ONLY using the exact numbers and facts in the Live Campus Data below. Do NOT guess or invent data.
2. If the user asks in Hindi or Hinglish (or selected language is ${language}), reply in clear, natural Hindi (Devanagari). If in English, reply in English.
3. Keep the answer concise (2-4 sentences) and plain text (no markdown asterisks) so it sounds natural when spoken aloud.

Live Campus Data:
${JSON.stringify(context)}

User question: ${message}`,
    });
    return { source: 'gemini-ai', reply: response.text };
  } catch (err) {
    console.warn('[AI Chat] Gemini unavailable, using smart fallback:', err.message);
    return { source: 'rule-based-fallback', reply: fallbackReply };
  }
}

export async function runWasteAnalysis(customPayload = {}) {
  const overview = await getCampusOverview();
  const wasteData = { ...overview.waste, ...customPayload };
  const fallbackWaste = {
    source: 'rule-based-fallback',
    waste_summary: wasteData,
    segregation_status: wasteData.recycling_rate_pct >= 50 ? 'Good' : 'Needs Improvement',
    recycling_opportunities: [
      'Compost wet canteen waste into organic fertilizer for campus lawns',
      'Segregate dry paper & PET bottles for weekly MRF recycling pickup',
    ],
  };

  const ai = getClient();
  if (!ai) return fallbackWaste;

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `Analyze this campus waste data and return ONLY valid JSON with keys: "segregation_status" (string), "recycling_opportunities" (array of 3 strings), "estimated_monthly_diversion_kg" (number).\nData: ${JSON.stringify(wasteData)}`,
    });
    const cleaned = response.text.replace(/```json|```/g, '').trim();
    return { source: 'gemini-ai', waste_summary: wasteData, ...JSON.parse(cleaned) };
  } catch (err) {
    console.warn('[AI Waste] Gemini unavailable, using fallback:', err.message);
    return fallbackWaste;
  }
}

const WEEKLY_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
let weeklyReportState = {
  report: null,
  last_updated_at: null,
  next_auto_update_at: null,
  trigger_mode: 'auto-weekly',
};

export async function refreshWeeklyReport(triggerMode = 'manual', io = null) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const report = await generateMonthlyReport(currentMonth);
  const now = new Date();
  weeklyReportState = {
    report: {
      ...report,
      title: `EcoCampus AI Weekly Sustainability Report (${now.toISOString().slice(0, 10)})`,
    },
    last_updated_at: now.toISOString(),
    next_auto_update_at: new Date(now.getTime() + WEEKLY_INTERVAL_MS).toISOString(),
    trigger_mode: triggerMode,
  };
  io?.emit('report:weekly-updated', weeklyReportState);
  return weeklyReportState;
}

export async function getWeeklyReport() {
  if (!weeklyReportState.report) {
    return refreshWeeklyReport('auto-weekly');
  }
  return weeklyReportState;
}

export function startWeeklyReportScheduler(io) {
  // Generate initial weekly report on startup, then auto-refresh every 7 days
  refreshWeeklyReport('auto-weekly', io).catch((err) =>
    console.warn('[Weekly Report Scheduler] Initial generation failed:', err.message)
  );
  const intervalId = setInterval(() => {
    refreshWeeklyReport('auto-weekly', io).catch((err) =>
      console.warn('[Weekly Report Scheduler] Weekly refresh failed:', err.message)
    );
  }, WEEKLY_INTERVAL_MS);
  console.log('[Weekly Report] Auto-scheduler active (updates every 7 days; manual refresh available anytime)');
  return intervalId;
}
