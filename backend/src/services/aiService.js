import { GoogleGenAI } from '@google/genai';
import { getCampusOverview, getElectricityRecords, getWaterRecords, getWasteRecords } from './trackingService.js';
import { listComplaints } from './actionService.js';
import { getLeaderboard } from './rankingService.js';
import { listImpactRecords } from './impactService.js';
import { getClassroomAlertHistory } from './classroomEnergyService.js';
import { getDepartmentDashboardBundle } from './departmentDataService.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

// Quota-protection defaults tuned for Gemini free tier (20 req/day)
const ANALYSIS_CACHE_TTL_MS = Number(process.env.AI_CACHE_TTL_MS) || 4 * 60 * 60 * 1000; // 4 hours
const WASTE_CACHE_TTL_MS = Number(process.env.AI_WASTE_CACHE_TTL_MS) || 4 * 60 * 60 * 1000; // 4 hours
const REPORT_CACHE_TTL_MS = Number(process.env.AI_REPORT_CACHE_TTL_MS) || 24 * 60 * 60 * 1000; // 24 hours
const CHAT_CACHE_TTL_MS = Number(process.env.AI_CHAT_CACHE_TTL_MS) || 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_COOLDOWN_MS = Number(process.env.AI_RATE_LIMIT_COOLDOWN_MS) || 45 * 60 * 1000; // 45 minutes

let cachedClient = null;
let cachedClientKey = '';
let geminiCooldownUntil = 0;

// In-memory TTL cache (stores successful Gemini responses) + stale fallback + in-flight deduplication
const aiCache = new Map();
const staleGeminiCache = new Map();
const inFlightRequests = new Map();

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedClient || cachedClientKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedClientKey = apiKey;
  }
  return cachedClient;
}

function isCooldownActive() {
  return Date.now() < geminiCooldownUntil;
}

function getCooldownIso() {
  return isCooldownActive() ? new Date(geminiCooldownUntil).toISOString() : null;
}

function isRateLimitError(err) {
  if (!err) return false;
  const status = err.status ?? err.code ?? err?.error?.code;
  if (Number(status) === 429) return true;
  return /\b429\b|quota|resource_exhausted|rate.?limit|too many requests/i.test(String(err.message || ''));
}

function tripRateLimitCooldown(tag, err) {
  const wasCoolingDown = isCooldownActive();
  geminiCooldownUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
  if (!wasCoolingDown) {
    const mins = Math.round(RATE_LIMIT_COOLDOWN_MS / 60000);
    console.warn(`[${tag}] Gemini 429/quota hit — pausing Gemini calls for ${mins} min (until ${new Date(geminiCooldownUntil).toISOString()}): ${err?.message || 'quota exceeded'}`);
  }
}

function readFreshCache(key) {
  const entry = aiCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    aiCache.delete(key);
    return null;
  }
  return { ...entry.value, cached: true, cached_at: entry.cachedAt };
}

function writeCache(key, value, ttlMs) {
  const cachedAt = new Date().toISOString();
  const entry = { value, cachedAt, expiresAt: Date.now() + ttlMs };
  aiCache.set(key, entry);
  if (value?.source === 'gemini-ai') {
    staleGeminiCache.set(key, { value, cachedAt });
  }
}

function readStaleOrFallback(key, fallbackValue, rateLimited = false) {
  const stale = staleGeminiCache.get(key);
  if (stale) {
    return {
      ...stale.value,
      cached: true,
      stale: true,
      cached_at: stale.cachedAt,
      ...(rateLimited ? { rate_limited: true, cooldown_until: getCooldownIso() } : {}),
    };
  }
  return {
    ...fallbackValue,
    ...(rateLimited ? { rate_limited: true, cooldown_until: getCooldownIso() } : {}),
  };
}

/**
 * Shared cache + in-flight dedup + 429 circuit-breaker runner.
 * Guarantees we never spam Gemini, never crash on 429, and share identical concurrent requests.
 */
async function executeCachedGemini({
  cacheKey,
  ttlMs,
  tag,
  forceRefresh = false,
  allowGemini = true,
  fallbackBuilder,
  geminiRunner,
}) {
  if (!forceRefresh) {
    const hit = readFreshCache(cacheKey);
    if (hit) return hit;
  }

  const ai = allowGemini ? getClient() : null;
  if (!ai) {
    return readStaleOrFallback(cacheKey, fallbackBuilder(), false);
  }

  if (isCooldownActive()) {
    return readStaleOrFallback(cacheKey, fallbackBuilder(), true);
  }

  const existingPromise = inFlightRequests.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    try {
      const result = await geminiRunner(ai);
      writeCache(cacheKey, result, ttlMs);
      return { ...result, cached: false };
    } catch (err) {
      if (isRateLimitError(err)) {
        tripRateLimitCooldown(tag, err);
        return readStaleOrFallback(cacheKey, fallbackBuilder(), true);
      }
      console.warn(`[${tag}] Gemini unavailable, using fallback:`, err.message);
      return readStaleOrFallback(cacheKey, fallbackBuilder(), false);
    } finally {
      inFlightRequests.delete(cacheKey);
    }
  })();

  inFlightRequests.set(cacheKey, task);
  return task;
}

/**
 * Compact aggregated payload for Gemini prompts — dramatically lowers token usage
 * compared to sending raw database rows/arrays.
 */
function buildCompactMetricsSummary(overview, complaints = [], leaderboard = []) {
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved');
  const pendingCount = complaints.filter((c) => c.status === 'Pending').length;
  const topAnomalies = [
    ...(overview.electricity?.alerts || []).map((a) => `Elec ${a.department_code || ''}-${a.room_number}: ${a.kwh_used}kWh`),
    ...(overview.water?.alerts || []).map((w) => `Water ${w.department_code || ''}-${w.tank_name}: ${w.liters_wasted}L leak (${w.tank_level_percent}%)`),
  ].slice(0, 3);

  return {
    elec_kwh: overview.electricity?.total_kwh || 0,
    elec_alerts: overview.electricity?.unusual_alerts_count || 0,
    water_l: overview.water?.total_liters_consumed || 0,
    water_wasted_l: overview.water?.total_liters_wasted || 0,
    water_leaks: overview.water?.leakage_alerts_count || 0,
    wet_kg: overview.waste?.total_wet_kg || 0,
    dry_kg: overview.waste?.total_dry_kg || 0,
    recycling_pct: overview.waste?.recycling_rate_pct || 0,
    open_complaints: openComplaints.length,
    pending_complaints: pendingCount,
    top_anomalies: topAnomalies,
    top_depts: leaderboard.slice(0, 3).map((d) => `${d.department_code || d.department_name}:${d.total_eco_score}`),
  };
}

export function getAiQuotaStatus() {
  return {
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: MODEL,
    cooldown_active: isCooldownActive(),
    cooldown_until: getCooldownIso(),
    cached_entries: aiCache.size,
  };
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

export async function runAiAnalysis({ forceRefresh = false, allowGemini = true } = {}) {
  const [overview, complaints, leaderboard] = await Promise.all([
    getCampusOverview(),
    listComplaints(),
    getLeaderboard(),
  ]);

  const fallbackBuilder = () => buildFallbackAnalysis(overview, complaints, leaderboard);
  const compact = buildCompactMetricsSummary(overview, complaints, leaderboard);
  const prompt = `Campus sustainability analyst. From this summary return ONLY compact JSON: {"unusual_consumption":[{"type":"electricity|water|waste","location":"str","detail":"short str"}],"recommendations":["max 3 short bullets"],"forecast_next_month":{"electricity_kwh_projected":num,"water_liters_projected":num,"waste_recycling_rate_target_pct":num},"summary":"1 short sentence"}. Data:${JSON.stringify(compact)}`;

  return executeCachedGemini({
    cacheKey: 'analysis:campus',
    ttlMs: ANALYSIS_CACHE_TTL_MS,
    tag: 'AI Analysis',
    forceRefresh,
    allowGemini,
    fallbackBuilder,
    geminiRunner: async (ai) => {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: { maxOutputTokens: 350, temperature: 0.2 },
      });
      const cleaned = response.text.replace(/```json|```/g, '').trim();
      return { source: 'gemini-ai', ...JSON.parse(cleaned) };
    },
  });
}

export async function generateMonthlyReport(month = '2026-12', { forceRefresh = false, allowGemini = true } = {}) {
  const [overview, complaints, leaderboard] = await Promise.all([
    getCampusOverview(),
    listComplaints(),
    getLeaderboard({ month }),
  ]);

  const fallbackBuilder = () => buildFallbackReport(month, overview, complaints, leaderboard);
  const compact = buildCompactMetricsSummary(overview, complaints, leaderboard);
  const prompt = `Executive sustainability report for ${month}. Return ONLY compact JSON: {"title":"str","executive_summary":"max 2 short sentences","problem_areas":["max 3 short bullets"],"improvements":["max 3 short bullets"],"recommended_actions":["max 3 short bullets"]}. Data:${JSON.stringify(compact)}`;

  return executeCachedGemini({
    cacheKey: `report:${month}`,
    ttlMs: REPORT_CACHE_TTL_MS,
    tag: 'AI Report',
    forceRefresh,
    allowGemini,
    fallbackBuilder,
    geminiRunner: async (ai) => {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: { maxOutputTokens: 450, temperature: 0.2 },
      });
      const cleaned = response.text.replace(/```json|```/g, '').trim();
      return { source: 'gemini-ai', month, comparison: overview, ...JSON.parse(cleaned) };
    },
  });
}

function detectChatStyle(message, language) {
  if (/[\u0900-\u097F]/.test(message)) return 'hindi';
  if (
    /\b(kya|kitna|kitni|kaun|kaise|kahan|bijli|pani|kachra|batao|hai|hain|mein|me|kaunsa|sabse|bhai|yaar|haal|chal|raha|rahi|ho|karo|thik|theek|shukriya|dhanyavaad|namaste)\b/i.test(
      message
    )
  ) {
    return 'hinglish';
  }
  if (language === 'hi-IN') return 'hindi';
  return 'english';
}

function getDeptByValue(records, valueFn, direction = 'highest') {
  const totals = new Map();
  for (const r of records) {
    const key = r.department_code || r.department_name || `Dept ${r.department_id}`;
    const prev = totals.get(key) || { code: key, name: r.department_name || key, total: 0 };
    prev.total += valueFn(r);
    totals.set(key, prev);
  }
  const multiplier = direction === 'lowest' ? -1 : 1;
  return Array.from(totals.values()).sort((a, b) => multiplier * (b.total - a.total))[0] || null;
}

function buildSmartChatFallback(message, style, ctx) {
  const q = message.toLowerCase().trim();
  const { overview, leaderboard, openComplaints, impactTotals, wasteRecords, electricityRecords, waterRecords } = ctx;

  const isLowestQuery = /\b(least|lowest|minimum|min|smallest|less|kam|kum)\b/i.test(q) || /(सबसे\s*कम|कम\s*से\s*कम|न्यूनतम|सबसे\s*थोड़ा|कम)/.test(q);
  const isHighestQuery = !isLowestQuery && (/\b(which|most|highest|top|max|sabse|kaun|zyada)\b/i.test(q) || /(कौन|किस|सबसे|ज़्यादा|ज्यादा|अधिक|उच्च)/.test(q));

  // Greetings & conversational small-talk
  if (/^(hi|hello|hey|hii+|namaste|namaskar|kaise ho|kya haal|how are you|good morning|good evening)/i.test(q) || /^(नमस्ते|नमस्कार|हैलो|हेलो|हाय|कैसे हो|कैसी हो|क्या हाल)/.test(q)) {
    if (style === 'hinglish') {
      return 'Hey! Main bilkul badhiya hoon. Batao, kya aapko aaj ki electricity, water, waste ya leaderboard ke baare me jaanna hai?';
    }
    if (style === 'hindi') {
      return 'नमस्ते! मैं बिल्कुल ठीक हूँ। बताइए, क्या आपको बिजली, पानी, कचरा या लीडरबोर्ड के बारे में जानना है?';
    }
    return "Hey! I'm doing great. Would you like to know about today's electricity, water, waste, or the leaderboard?";
  }

  if (/\b(thank|thanks|shukriya|dhanyavaad|thnx|ty)\b/i.test(q) || /(धन्यवाद|शुक्रिया|थैंक्स)/.test(q)) {
    if (style === 'hinglish') return 'Are welcome! Aur kisi cheez ke baare me jaanna ho toh batao.';
    if (style === 'hindi') return 'आपका स्वागत है! क्या किसी और विषय के बारे में जानना है?';
    return "You're welcome! Would you like to know about anything else?";
  }

  // Resource-specific checks FIRST (before leaderboard)
  if (/\b(waste|bin|dustbin|wet|dry|recycl|kachra)\b/i.test(q) || /(कचरा|गीला|सूखा|डस्टबिन|रीसाइक्लिंग|वेस्ट)/.test(q)) {
    if (isHighestQuery || isLowestQuery) {
      const wasteDept = getDeptByValue(wasteRecords, (r) => Number(r.wet_waste_kg) + Number(r.dry_waste_kg), isLowestQuery ? 'lowest' : 'highest');
      if (wasteDept) {
        const amount = isLowestQuery ? 'कम' : 'ज़्यादा';
        if (style === 'hinglish') {
          return `Abhi sabse ${amount} kachra ${wasteDept.name} (${wasteDept.code}) me generate ho raha hai — total ${wasteDept.total.toFixed(1)} kg. Kya aapko iska wet/dry breakdown bhi jaan'na hai?`;
        }
        if (style === 'hindi') {
          return `अभी सबसे ${amount} कचरा ${wasteDept.name} (${wasteDept.code}) में निकल रहा है — कुल ${wasteDept.total.toFixed(1)} किग्रा। क्या आपको इसका गीला/सूखा विवरण भी जानना है?`;
        }
        return `${wasteDept.name} (${wasteDept.code}) generates the ${isLowestQuery ? 'least' : 'most'} waste right now at ${wasteDept.total.toFixed(1)} kg total. Would you like its wet vs dry breakdown?`;
      }
    }
    if (style === 'hinglish') {
      return `Aaj ${overview.waste.total_wet_kg} kg geela aur ${overview.waste.total_dry_kg} kg sookha kachra record hua hai (${overview.waste.recycling_rate_pct}% recycling rate). Kya aapko recycling tips ya dustbin status ke baare me jaanna hai?`;
    }
    if (style === 'hindi') {
      return `आज ${overview.waste.total_wet_kg} किग्रा गीला और ${overview.waste.total_dry_kg} किग्रा सूखा कचरा दर्ज हुआ है (${overview.waste.recycling_rate_pct}% रीसाइक्लिंग दर)। क्या आपको रीसाइक्लिंग या डस्टबिन स्टेटस के बारे में जानना है?`;
    }
    return `Logged waste is ${overview.waste.total_wet_kg} kg wet and ${overview.waste.total_dry_kg} kg dry (${overview.waste.recycling_rate_pct}% recycled). Would you like to know about dustbin fill levels or recycling tips?`;
  }

  if (/\b(water|tank|leak|pani)\b/i.test(q) || /(पानी|लीकेज|टैंक|टंकी)/.test(q) || /(^|\s)जल(?=\s|$)/.test(q)) {
    const isTankQuery = /\b(tank|level|levels)\b/i.test(q) || /(टैंक|टंकी|लेवल)/.test(q);
    if (isTankQuery && waterRecords.length > 0) {
      const tankSummary = waterRecords
        .slice(0, 4)
        .map((w) => `${w.tank_name} (${w.department_code || 'Campus'}): ${w.tank_level_percent}%`)
        .join(', ');
      if (style === 'hinglish') {
        return `Abhi campus ke tanks ka water level yeh hai: ${tankSummary}. Kya aapko kisi leakage alert ke baare me bhi jaanna hai?`;
      }
      if (style === 'hindi') {
        return `अभी कैंपस के टैंकों में पानी का स्तर इस प्रकार है: ${tankSummary}। क्या आपको लीकेज अलर्ट के बारे में भी जानना है?`;
      }
      return `Current campus tank water levels: ${tankSummary}. Would you like to know about any active leakage alerts?`;
    }
    if (isHighestQuery || isLowestQuery) {
      const waterDept = getDeptByValue(waterRecords, (r) => Number(r.liters_consumed), isLowestQuery ? 'lowest' : 'highest');
      if (waterDept) {
        if (style === 'hinglish') {
          return `Sabse ${isLowestQuery ? 'kam' : 'zyada'} pani ${waterDept.name} (${waterDept.code}) me use ho raha hai (${waterDept.total} L). Kya aapko tank levels ya leakage alerts ke baare me bhi jaanna hai?`;
        }
        if (style === 'hindi') {
          return `सबसे ${isLowestQuery ? 'कम' : 'ज़्यादा'} पानी ${waterDept.name} (${waterDept.code}) में इस्तेमाल हो रहा है (${waterDept.total} लीटर)। क्या आपको टैंक लेवल या लीकेज अलर्ट के बारे में भी जानना है?`;
        }
        return `${waterDept.name} (${waterDept.code}) has the ${isLowestQuery ? 'lowest' : 'highest'} water usage at ${waterDept.total} L. Would you like to know about tank levels or leakage alerts?`;
      }
    }
    if (style === 'hinglish') {
      return `Abhi tak campus me total ${overview.water.total_liters_consumed} L pani use hua hai. Kya aapko tank levels ya leakage alerts ke baare me bhi jaanna hai?`;
    }
    if (style === 'hindi') {
      return `कैंपस में अभी तक कुल ${overview.water.total_liters_consumed} लीटर पानी खर्च हुआ है। क्या आपको टैंक लेवल या लीकेज अलर्ट के बारे में भी जानना है?`;
    }
    return `The campus has used ${overview.water.total_liters_consumed} L of water so far. Would you like to know about tank levels or active leakage alerts?`;
  }

  if (/\b(electric\w*|power|kwh|fan\w*|light\w*|bijli|room|lab)\b/i.test(q) || /(बिजली|विद्युत|पंखा|लाइट|स्पइक|यूनिट|खपत|मीटर|रूम|लैब|कमरा)/.test(q)) {
    const isRoomOrLabQuery = /\b(room|lab|class|classroom|room-wise)\b/i.test(q) || /(रूम|लैब|कमरा|कक्षा)/.test(q);
    if (isRoomOrLabQuery && electricityRecords.length > 0) {
      const sortedRooms = [...electricityRecords].sort((a, b) => (isLowestQuery ? -1 : 1) * (Number(b.kwh_used) - Number(a.kwh_used)));
      const selectedRoom = sortedRooms[0];
      const deptLabel = selectedRoom.department_code || selectedRoom.department_name || 'Campus';
      if (style === 'hinglish') {
        return `Room-wise sabse ${isLowestQuery ? 'kam' : 'zyada'} bijli ${selectedRoom.room_number} (${deptLabel}) me kharch ho rahi hai — ${selectedRoom.kwh_used} kWh. Kya aapko baaki rooms ya active alerts ke baare me bhi jaanna hai?`;
      }
      if (style === 'hindi') {
        return `रूम-वाइज सबसे ${isLowestQuery ? 'कम' : 'ज़्यादा'} बिजली ${selectedRoom.room_number} (${deptLabel}) में खर्च हो रही है — ${selectedRoom.kwh_used} kWh। क्या आपको बाकी कमरों या अलर्ट के बारे में भी जानना है?`;
      }
      return `Room-wise, ${selectedRoom.room_number} (${deptLabel}) uses the ${isLowestQuery ? 'least' : 'most'} electricity at ${selectedRoom.kwh_used} kWh. Would you like to know about other rooms or active alerts?`;
    }
    if (isHighestQuery || isLowestQuery) {
      const electricityDept = getDeptByValue(electricityRecords, (r) => Number(r.kwh_used), isLowestQuery ? 'lowest' : 'highest');
      if (electricityDept) {
        if (style === 'hinglish') {
          return `Sabse ${isLowestQuery ? 'kam' : 'zyada'} bijli ${electricityDept.name} (${electricityDept.code}) me kharch hui hai — total ${electricityDept.total} kWh. Kya aapko alerts ya room-wise usage ke baare me jaanna hai?`;
        }
        if (style === 'hindi') {
          return `सबसे ${isLowestQuery ? 'कम' : 'ज़्यादा'} बिजली ${electricityDept.name} (${electricityDept.code}) में खर्च हुई है — कुल ${electricityDept.total} kWh। क्या आपको असामान्य अलर्ट या रूम-वाइज खपत के बारे में जानना है?`;
        }
        return `${electricityDept.name} (${electricityDept.code}) uses the ${isLowestQuery ? 'least' : 'most'} electricity at ${electricityDept.total} kWh. Would you like to know about unusual spikes or room-wise usage?`;
      }
    }
    if (style === 'hinglish') {
      return `Total electricity usage abhi ${overview.electricity.total_kwh} kWh hai. Kya aapko high-consumption alerts ya room-wise usage ke baare me jaanna hai?`;
    }
    if (style === 'hindi') {
      return `कुल बिजली की खपत अभी ${overview.electricity.total_kwh} kWh है। क्या आपको असामान्य अलर्ट या रूम-वाइज खपत के बारे में जानना है?`;
    }
    return `Total electricity usage is ${overview.electricity.total_kwh} kWh right now. Would you like to know about unusual spikes or room-wise usage?`;
  }

  if (/\b(complaint|action|issue|pending|tap|maintenance)\b/i.test(q) || /(शिकायत|नल|पेंडिंग|समस्या|कार्रवाई)/.test(q)) {
    if (style === 'hinglish') {
      return `Abhi ${openComplaints.length} complaints open hain. Kya aapko sabse latest complaint ya uske status ke baare me jaanna hai?`;
    }
    if (style === 'hindi') {
      return `अभी ${openComplaints.length} शिकायतें खुली हैं। क्या आपको ताज़ा शिकायत के बारे में जानना है?`;
    }
    return `There are ${openComplaints.length} open complaints right now. Would you like to know the details of the latest complaint?`;
  }

  if (/\b(impact|save|saving|cost|co2|money)\b/i.test(q) || /(बचत|पैसे|रुपये|लागत)/.test(q)) {
    if (style === 'hinglish') {
      return `Estimated total savings ₹${impactTotals.estimated_cost_savings_inr} hai. Kya aapko kWh, water aur CO2 savings ka breakdown bhi jaanna hai?`;
    }
    if (style === 'hindi') {
      return `अनुमानित कुल बचत ₹${impactTotals.estimated_cost_savings_inr} है। क्या आपको बिजली, पानी और CO2 बचत की जानकारी चाहिए?`;
    }
    return `Estimated total cost savings stand at ₹${impactTotals.estimated_cost_savings_inr}. Would you like to know the kWh, water, and CO2 breakdown?`;
  }

  if (/\b(alert|alerts|warning|leakage)\b/i.test(q) || /(अलर्ट|चेतावनी)/.test(q)) {
    const elecAlerts = overview.electricity.anomaly_alerts || 0;
    const waterAlerts = overview.water.leakage_alerts || 0;
    if (style === 'hinglish') {
      return `Abhi ${elecAlerts} electricity alerts aur ${waterAlerts} water leakage alerts active hain. Kya aapko inke room/tank details jaanne hain?`;
    }
    if (style === 'hindi') {
      return `अभी ${elecAlerts} बिजली अलर्ट और ${waterAlerts} पानी लीकेज अलर्ट सक्रिय हैं। क्या आपको इनके विवरण जानने हैं?`;
    }
    return `There are ${elecAlerts} electricity alerts and ${waterAlerts} water leakage alerts active right now. Would you like to know which rooms or tanks triggered them?`;
  }

  if (/\b(rank|leaderboard|top|best|score|badge|winner)\b/i.test(q) || /(रैंक|लीडरबोर्ड|शीर्ष|स्कोर|बैज|विजेता|टॉप)/.test(q)) {
    const top = leaderboard[0];
    if (style === 'hinglish') {
      return `Green Leaderboard me abhi ${top?.department_name} (${top?.department_code}) ${top?.total_eco_score} score ke saath #1 par hai. Kya aapko baaki departments ki ranking aur badges ke baare me bhi jaanna hai?`;
    }
    if (style === 'hindi') {
      return `ग्रीन लीडरबोर्ड में अभी ${top?.department_name} (${top?.department_code}) ${top?.total_eco_score} स्कोर के साथ #1 पर है। क्या आपको बाकी विभागों की रैंकिंग के बारे में जानना है?`;
    }
    return `${top?.department_name} (${top?.department_code}) is currently #1 on the Green Leaderboard with a score of ${top?.total_eco_score}. Would you like to know about the other departments or rewards?`;
  }

  if (/^(yes|yeah|yep|haan|ha|hm+|ok|okay|sure|ji|batao|bataiye)$/i.test(q) || /^(हाँ|हां|जी|जी हाँ|बताओ|बताइए|ठीक है)$/.test(q)) {
    if (style === 'hinglish') {
      return `Zaroor! Abhi electricity ${overview.electricity.total_kwh} kWh, water ${overview.water.total_liters_consumed} L aur recycling rate ${overview.waste.recycling_rate_pct}% hai. Aap kis ek ke baare me detail me jaanna chahenge?`;
    }
    if (style === 'hindi') {
      return `ज़रूर! अभी कुल बिजली ${overview.electricity.total_kwh} kWh, पानी ${overview.water.total_liters_consumed} लीटर और रीसाइक्लिंग दर ${overview.waste.recycling_rate_pct}% है। आप इनमें से किसके बारे में विस्तार से जानना चाहेंगे?`;
    }
    return `Sure! Right now electricity is ${overview.electricity.total_kwh} kWh, water is ${overview.water.total_liters_consumed} L, and recycling rate is ${overview.waste.recycling_rate_pct}%. Which one would you like to explore in detail?`;
  }

  if (style === 'hinglish') {
    return 'Haan, main sun raha hoon! Kya aapko electricity, water, waste, complaints ya leaderboard me se kisi ek ke baare me jaanna hai?';
  }
  if (style === 'hindi') {
    return 'जी, बताइए! क्या आपको बिजली, पानी, कचरा, शिकायतों या लीडरबोर्ड के बारे में जानना है?';
  }
  return "I'm listening! Would you like to know about electricity, water, waste, complaints, or the leaderboard?";
}

export async function chatWithEcoAi(message, language = 'auto', source = 'demo') {
  const style = detectChatStyle(message, language);

  if (source === 'department') {
    const bundle = await getDepartmentDashboardBundle();
    if (!bundle?.hasData || !bundle.overview) {
      const emptyReply =
        style === 'hindi'
          ? 'अभी डिपार्टमेंट डेटा सबमिट नहीं हुआ है। कृपया पहले Weekly Department Data पेज से डेटा दर्ज करें।'
          : style === 'hinglish'
          ? 'Abhi department data submit nahi hua hai. Pehle Weekly Department Data page se data submit karein.'
          : 'No department data has been submitted yet. Please submit weekly readings on the Weekly Department Data page first.';
      return {
        source: 'department-data-empty',
        reply: emptyReply,
      };
    }

    const deptContext = {
      overview: bundle.overview,
      leaderboard: bundle.leaderboard || [],
      openComplaints: [],
      classroomAlertsCount: 0,
      classroomAlerts: [],
      fansOnRooms: [],
      impactTotals: bundle.impact?.totals || { estimated_cost_savings_inr: 0 },
      electricityRecords: bundle.electricity || [],
      waterRecords: bundle.water || [],
      wasteRecords: bundle.waste || [],
    };
    return {
      source: 'department-data-analysis',
      reply: buildSmartChatFallback(message, style, deptContext),
    };
  }

  const [overview, leaderboard, complaints, electricityRecords, waterRecords, wasteRecords, impactData] = await Promise.all([
    getCampusOverview(),
    getLeaderboard(),
    listComplaints(),
    getElectricityRecords(),
    getWaterRecords(),
    getWasteRecords(),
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
    fansOnRooms: electricityRecords.filter((e) => e.fan_status === 'ON').map((e) => e.room_number),
    impactTotals: impactData.totals,
    electricityRecords,
    waterRecords,
    wasteRecords,
  };

  const fallbackReply = buildSmartChatFallback(message, style, context);
  const topElecDept = getDeptByValue(electricityRecords, (r) => Number(r.kwh_used), 'highest');
  const topWaterDept = getDeptByValue(waterRecords, (r) => Number(r.liters_consumed), 'highest');
  const topWasteDept = getDeptByValue(wasteRecords, (r) => Number(r.wet_waste_kg) + Number(r.dry_waste_kg), 'highest');
  const compactChatCtx = {
    elec_kwh: overview.electricity?.total_kwh || 0,
    elec_top: topElecDept ? `${topElecDept.code}:${topElecDept.total}` : null,
    elec_alerts: overview.electricity?.unusual_alerts_count || 0,
    water_l: overview.water?.total_liters_consumed || 0,
    water_wasted_l: overview.water?.total_liters_wasted || 0,
    water_top: topWaterDept ? `${topWaterDept.code}:${topWaterDept.total}` : null,
    water_leaks: overview.water?.leakage_alerts_count || 0,
    wet_kg: overview.waste?.total_wet_kg || 0,
    dry_kg: overview.waste?.total_dry_kg || 0,
    recycling_pct: overview.waste?.recycling_rate_pct || 0,
    waste_top: topWasteDept ? `${topWasteDept.code}:${topWasteDept.total.toFixed(1)}` : null,
    open_complaints: openComplaints.length,
    top_dept: leaderboard[0] ? `${leaderboard[0].department_code}:${leaderboard[0].total_eco_score}` : null,
    top_anomalies: buildCompactMetricsSummary(overview, complaints, leaderboard).top_anomalies,
  };

  const normalizedKey = `chat:${style}:${String(message).trim().toLowerCase().slice(0, 120)}`;
  return executeCachedGemini({
    cacheKey: normalizedKey,
    ttlMs: CHAT_CACHE_TTL_MS,
    tag: 'AI Chat',
    fallbackBuilder: () => ({ source: 'rule-based-fallback', reply: fallbackReply }),
    geminiRunner: async (ai) => {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `You are Pramsathi AI, a friendly campus sustainability assistant. Mirror user language (${style}). Reply in 1 short sentence answering ONLY what was asked, then 1 brief follow-up question. No markdown or bullets.\nSummary:${JSON.stringify(compactChatCtx)}\nQ:${message}`,
        config: { maxOutputTokens: 160, temperature: 0.3 },
      });
      return { source: 'gemini-ai', reply: response.text };
    },
  });
}

export async function runWasteAnalysis(customPayload = {}, { forceRefresh = false, allowGemini = true } = {}) {
  const overview = await getCampusOverview();
  const wasteData = { ...overview.waste, ...customPayload };
  const compactWaste = {
    wet_kg: wasteData.total_wet_kg ?? wasteData.wet_kg ?? 0,
    dry_kg: wasteData.total_dry_kg ?? wasteData.dry_kg ?? 0,
    recyclable_kg: wasteData.total_recyclable_kg ?? wasteData.recyclable_kg ?? 0,
    recycling_pct: wasteData.recycling_rate_pct ?? 0,
  };
  const fallbackWaste = {
    source: 'rule-based-fallback',
    waste_summary: wasteData,
    segregation_status: (wasteData.recycling_rate_pct || 0) >= 50 ? 'Good' : 'Needs Improvement',
    recycling_opportunities: [
      'Compost wet canteen waste into organic fertilizer for campus lawns',
      'Segregate dry paper & PET bottles for weekly MRF recycling pickup',
    ],
  };

  return executeCachedGemini({
    cacheKey: `waste:${JSON.stringify(compactWaste)}`,
    ttlMs: WASTE_CACHE_TTL_MS,
    tag: 'AI Waste',
    forceRefresh,
    allowGemini,
    fallbackBuilder: () => fallbackWaste,
    geminiRunner: async (ai) => {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Campus waste data:${JSON.stringify(compactWaste)}. Return ONLY compact JSON: {"segregation_status":"str","recycling_opportunities":["max 3 short bullets"],"estimated_monthly_diversion_kg":num}`,
        config: { maxOutputTokens: 250, temperature: 0.2 },
      });
      const cleaned = response.text.replace(/```json|```/g, '').trim();
      return { source: 'gemini-ai', waste_summary: wasteData, ...JSON.parse(cleaned) };
    },
  });
}

const WEEKLY_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
let weeklyReportState = {
  report: null,
  last_updated_at: null,
  next_auto_update_at: null,
  trigger_mode: 'startup-fallback',
};

async function buildInitialWeeklyFallback() {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [overview, complaints, leaderboard] = await Promise.all([
    getCampusOverview(),
    listComplaints(),
    getLeaderboard({ month: currentMonth }),
  ]);
  const fallback = buildFallbackReport(currentMonth, overview, complaints, leaderboard);
  const now = new Date();
  weeklyReportState = {
    report: {
      ...fallback,
      title: `EcoCampus AI Weekly Sustainability Report (${now.toISOString().slice(0, 10)})`,
    },
    last_updated_at: now.toISOString(),
    next_auto_update_at: new Date(now.getTime() + WEEKLY_INTERVAL_MS).toISOString(),
    trigger_mode: 'startup-fallback',
  };
  return weeklyReportState;
}

export async function refreshWeeklyReport(triggerMode = 'manual', io = null, options = {}) {
  const currentMonth = new Date().toISOString().slice(0, 7);
  const forceRefresh = options.forceRefresh ?? triggerMode === 'manual';
  const allowGemini = options.allowGemini ?? true;
  const report = await generateMonthlyReport(currentMonth, { forceRefresh, allowGemini });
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
    // Serve instant rule-based fallback without consuming Gemini quota on first read
    return buildInitialWeeklyFallback();
  }
  return weeklyReportState;
}

export function startWeeklyReportScheduler(io) {
  // Never call Gemini immediately on server startup/restart (protects free-tier daily quota on Render restarts).
  // Seed initial report locally with rule-based fallback, then schedule weekly updates only.
  buildInitialWeeklyFallback().catch((err) =>
    console.warn('[Weekly Report Scheduler] Initial fallback build failed:', err.message)
  );
  const intervalId = setInterval(() => {
    refreshWeeklyReport('auto-weekly', io, { forceRefresh: false, allowGemini: !isCooldownActive() }).catch((err) =>
      console.warn('[Weekly Report Scheduler] Weekly refresh failed:', err.message)
    );
  }, WEEKLY_INTERVAL_MS);
  console.log('[Weekly Report] Auto-scheduler active (no Gemini call on startup; runs every 7 days)');
  return intervalId;
}
