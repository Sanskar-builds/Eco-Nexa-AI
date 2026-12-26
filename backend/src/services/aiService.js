import { GoogleGenAI } from '@google/genai';
import { getCampusOverview } from './trackingService.js';
import { listComplaints } from './actionService.js';
import { getLeaderboard } from './rankingService.js';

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

export async function chatWithEcoAi(message, language = 'auto') {
  const overview = await getCampusOverview();
  const isHindi =
    language === 'hi-IN' ||
    /[\u0900-\u097F]/.test(message) ||
    /\b(kya|kitna|kitni|kaun|kaise|bijli|pani|kachra|batao|hai|mein)\b/i.test(message);

  const fallbackReply = isHindi
    ? `Pramsathi AI सारांश: कुल बिजली खपत ${overview.electricity.total_kwh} kWh है (${overview.electricity.unusual_alerts_count} alert), पानी की खपत ${overview.water.total_liters_consumed} लीटर है (${overview.water.leakage_alerts_count} leakage alert), और कचरा रीसाइक्लिंग दर ${overview.waste.recycling_rate_pct}% है।`
    : `Pramsathi AI Summary: Total electricity is ${overview.electricity.total_kwh} kWh (${overview.electricity.unusual_alerts_count} alert), water consumed is ${overview.water.total_liters_consumed} L (${overview.water.leakage_alerts_count} leakage alert), and waste recycling rate is ${overview.waste.recycling_rate_pct}%.`;

  const ai = getClient();
  if (!ai) return { source: 'rule-based-fallback', reply: fallbackReply };

  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: `You are Pramsathi AI, a helpful bilingual voice & chat assistant for EcoCampus AI.
Language rule: If the user speaks/writes in Hindi or Hinglish (or selected language is ${language}), reply in clear, natural Hindi (Devanagari script). If the user asks in English, reply in English.
Format rule: Keep it concise (2-4 sentences) and plain text without markdown asterisks so it sounds natural when spoken aloud.
Live campus context: ${JSON.stringify(overview)}
User question: ${message}`,
    });
    return { source: 'gemini-ai', reply: response.text };
  } catch (err) {
    console.warn('[AI Chat] Gemini unavailable, using fallback:', err.message);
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
