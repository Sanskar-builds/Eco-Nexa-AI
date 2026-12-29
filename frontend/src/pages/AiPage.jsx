import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Lightbulb,
  Recycle,
  FileText,
  MessageSquare,
  Layers,
  LayoutDashboard,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api.js';
import {
  createChatSession,
  deriveSessionTitle,
  loadChatSessions,
  saveChatSessions,
} from '../lib/aiChatStorage.js';
import {
  loadReviewedAlerts,
  saveReviewedAlerts,
  normalizeBackendAlerts,
} from '../lib/aiAlertsHelper.js';
import { useCampus } from '../context/CampusContext.jsx';
import { SpotlightHero } from '../components/effects/SpotlightHero.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { EngineBadge, EstimateBadge } from '../components/ai/AiShared.jsx';
import { AiSuggestionsPanel } from '../components/ai/AiSuggestionsPanel.jsx';
import { AiWasteAnalysisPanel } from '../components/ai/AiWasteAnalysisPanel.jsx';
import { AiMonthlyReportPanel } from '../components/ai/AiMonthlyReportPanel.jsx';
import { AiChatbotPanel } from '../components/ai/AiChatbotPanel.jsx';
import { CombinedResourceAnalysisPanel } from '../components/ai/CombinedResourceAnalysisPanel.jsx';
import { UnusualConsumptionAlertsPanel } from '../components/ai/UnusualConsumptionAlertsPanel.jsx';
import { ResourceForecastPanel } from '../components/ai/ResourceForecastPanel.jsx';
import { RecommendedActionsPanel } from '../components/ai/RecommendedActionsPanel.jsx';
import { DataSourceSwitch } from '../components/DataSourceSwitch.jsx';
import { DepartmentEmptyState } from '../components/DepartmentEmptyState.jsx';
import { cn } from '../lib/utils.js';

const TABS = [
  { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
  { id: 'suggestions', label: 'AI Suggestions', icon: Lightbulb },
  { id: 'alerts', label: 'Anomaly Alerts', icon: AlertTriangle },
  { id: 'waste', label: 'Waste Analysis', icon: Recycle },
  { id: 'report', label: 'Monthly Reports', icon: FileText },
  { id: 'chat', label: 'Pramsathi AI', icon: MessageSquare },
  { id: 'combined', label: 'Combined Analysis', icon: Layers },
];

export function AiPage() {
  const {
    refreshTick,
    pushToast,
    isDepartmentMode,
    departmentDashboard,
    departmentLoading,
  } = useCampus();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [tab, setTab] = useState(() =>
    TABS.some((t) => t.id === tabParam) ? tabParam : 'overview'
  );

  useEffect(() => {
    if (tabParam && TABS.some((t) => t.id === tabParam) && tabParam !== tab) {
      setTab(tabParam);
    }
  }, [tabParam, tab]);

  // 1. AI Suggestions (GET /api/ai/suggestions)
  const [suggestionsData, setSuggestionsData] = useState(null);
  const [suggestionsError, setSuggestionsError] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);

  // 2. Waste Analysis (POST /api/ai/waste-analysis + GET /api/waste)
  const [wasteAnalysis, setWasteAnalysis] = useState(null);
  const [wasteRecords, setWasteRecords] = useState([]);
  const [wasteError, setWasteError] = useState('');
  const [loadingWaste, setLoadingWaste] = useState(false);

  // 3. Monthly & Weekly Reports (GET /api/ai/report/monthly & /api/ai/report/weekly)
  const [month, setMonth] = useState('2026-12');
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState('');
  const [loadingReport, setLoadingReport] = useState(false);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  // 4. AI Chatbot with persistent local chat history (POST /api/ai/chat — strictly backend replies)
  const [sessions, setSessions] = useState(() => loadChatSessions());
  const [activeSessionId, setActiveSessionId] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0] || null;

  useEffect(() => {
    if (!activeSessionId && sessions[0]?.id) {
      setActiveSessionId(sessions[0].id);
    }
  }, [activeSessionId, sessions]);

  useEffect(() => {
    saveChatSessions(sessions);
  }, [sessions]);

  // 5. Combined Analysis, Real Backend Alerts & Forecast
  const [combinedAnalysis, setCombinedAnalysis] = useState(null);
  const [elecRows, setElecRows] = useState([]);
  const [waterRows, setWaterRows] = useState([]);
  const [combinedWasteRows, setCombinedWasteRows] = useState([]);
  const [unusualElecRows, setUnusualElecRows] = useState([]);
  const [classroomAlertRows, setClassroomAlertRows] = useState([]);
  const [waterLeakRows, setWaterLeakRows] = useState([]);
  const [reviewedMap, setReviewedMap] = useState(() => loadReviewedAlerts());
  const [combinedError, setCombinedError] = useState('');
  const [loadingCombined, setLoadingCombined] = useState(true);

  useEffect(() => {
    saveReviewedAlerts(reviewedMap);
  }, [reviewedMap]);

  const fetchSuggestions = useCallback((forceRefresh = false) => {
    if (isDepartmentMode) {
      setLoadingSuggestions(departmentLoading);
      setSuggestionsError('');
      const ov = departmentDashboard?.overview;
      if (!departmentDashboard?.hasData || !ov) {
        setSuggestionsData(null);
        return;
      }
      const recs = [];
      if ((ov.electricity?.unusual_alerts_count || 0) > 0) {
        recs.push(`Review ${ov.electricity.unusual_alerts_count} high electricity submission(s) exceeding 2160 kWh.`);
      }
      if ((ov.water?.leakage_alerts_count || 0) > 0 || (ov.water?.total_liters_wasted || 0) > 0) {
        recs.push(`Address ${ov.water.total_liters_wasted} L reported water wastage across submitted tanks.`);
      }
      if ((ov.waste?.recycling_rate_pct || 0) < 50) {
        recs.push(`Boost department waste recycling rate (currently ${ov.waste.recycling_rate_pct}%) via wet/dry segregation.`);
      }
      if (recs.length === 0) {
        recs.push('All submitted department metrics are within healthy sustainability thresholds.');
      }
      setSuggestionsData({
        source: 'department-data-analysis',
        recommendations: recs,
        suggestions: recs,
      });
      return;
    }

    setLoadingSuggestions(true);
    setSuggestionsError('');
    api
      .getAiSuggestions({ forceRefresh })
      .then((res) => setSuggestionsData(res.data || null))
      .catch((err) => {
        setSuggestionsData(null);
        setSuggestionsError(err.message);
      })
      .finally(() => setLoadingSuggestions(false));
  }, [isDepartmentMode, departmentDashboard, departmentLoading]);

  const fetchWasteAnalysis = useCallback((forceRefresh = false) => {
    if (isDepartmentMode) {
      setLoadingWaste(departmentLoading);
      setWasteError('');
      const ws = departmentDashboard?.waste || [];
      const ovW = departmentDashboard?.overview?.waste;
      setWasteRecords(ws);
      if (!departmentDashboard?.hasData || !ovW) {
        setWasteAnalysis(null);
        return;
      }
      setWasteAnalysis({
        source: 'department-data-analysis',
        summary: `Submitted department waste totals: ${ovW.total_wet_kg} kg wet, ${ovW.total_dry_kg} kg dry, ${ovW.total_recyclable_kg} kg recyclable (${ovW.recycling_rate_pct}% recycling rate).`,
        recycling_rate_pct: ovW.recycling_rate_pct,
        recommendations: [
          `Compost ${ovW.total_wet_kg} kg organic wet waste from submitted departments.`,
          `Increase recyclable recovery above ${ovW.total_recyclable_kg} kg.`,
        ],
      });
      return;
    }

    setLoadingWaste(true);
    setWasteError('');
    Promise.all([api.runWasteAnalysis({}, { forceRefresh }), api.getWaste()])
      .then(([aiRes, wasteRes]) => {
        setWasteAnalysis(aiRes.data || null);
        setWasteRecords(wasteRes.data || []);
      })
      .catch((err) => {
        setWasteAnalysis(null);
        setWasteError(err.message);
      })
      .finally(() => setLoadingWaste(false));
  }, [isDepartmentMode, departmentDashboard, departmentLoading]);

  const fetchReport = useCallback((targetMonth, forceRefresh = false) => {
    if (isDepartmentMode) {
      setLoadingReport(departmentLoading);
      setReportError('');
      const ov = departmentDashboard?.overview;
      if (!departmentDashboard?.hasData || !ov) {
        setReport(null);
        return;
      }
      setReport({
        source: 'department-data-analysis',
        month: targetMonth || 'Department Submissions',
        comparison: {
          electricity_kwh: ov.electricity.total_kwh,
          water_liters: ov.water.total_liters_consumed,
          water_wasted_liters: ov.water.total_liters_wasted,
          wet_waste_kg: ov.waste.total_wet_kg,
          dry_waste_kg: ov.waste.total_dry_kg,
          recycling_rate_pct: ov.waste.recycling_rate_pct,
        },
        recommended_actions: [
          `Total submitted electricity: ${ov.electricity.total_kwh} kWh`,
          `Total submitted water: ${ov.water.total_liters_consumed} L (${ov.water.total_liters_wasted} L wasted)`,
          `Total submitted waste recycling rate: ${ov.waste.recycling_rate_pct}%`,
        ],
      });
      return;
    }

    setLoadingReport(true);
    setReportError('');
    api
      .getMonthlyReport(targetMonth, { forceRefresh })
      .then((res) => setReport(res.data || null))
      .catch((err) => {
        setReport(null);
        setReportError(err.message);
      })
      .finally(() => setLoadingReport(false));
  }, [isDepartmentMode, departmentDashboard, departmentLoading]);

  const fetchCombined = useCallback((forceRefresh = false) => {
    if (isDepartmentMode) {
      setLoadingCombined(departmentLoading);
      setCombinedError('');
      if (!departmentDashboard?.hasData) {
        setCombinedAnalysis(null);
        setElecRows([]);
        setWaterRows([]);
        setCombinedWasteRows([]);
        setUnusualElecRows([]);
        setClassroomAlertRows([]);
        setWaterLeakRows([]);
        return;
      }
      const ov = departmentDashboard.overview;
      const eRows = departmentDashboard.electricity || [];
      const wRows = departmentDashboard.water || [];
      const wsRows = departmentDashboard.waste || [];
      setElecRows(eRows);
      setWaterRows(wRows);
      setCombinedWasteRows(wsRows);
      setUnusualElecRows(eRows.filter((r) => r.is_unusual));
      setClassroomAlertRows([]);
      setWaterLeakRows(wRows.filter((r) => r.leakage_detected));
      setCombinedAnalysis({
        source: 'department-data-analysis',
        forecast_next_month: {
          electricity_kwh_projected: +(ov.electricity.total_kwh * 0.95).toFixed(1),
          water_liters_projected: +(ov.water.total_liters_consumed * 0.92).toFixed(1),
          waste_recycling_rate_target_pct: Math.min(95, +(ov.waste.recycling_rate_pct + 5).toFixed(1)),
        },
        top_department: departmentDashboard.leaderboard?.[0]?.department_name || 'N/A',
      });
      return;
    }

    setLoadingCombined(true);
    setCombinedError('');
    Promise.all([
      api.getAiAnalysis({ forceRefresh }),
      api.getElectricity(),
      api.getWater(),
      api.getWaste(),
      api.getUnusualElectricity().catch(() => ({ data: [] })),
      api.getClassroomAlerts().catch(() => ({ data: [] })),
      api.getWaterLeakages().catch(() => ({ data: [] })),
    ])
      .then(([aRes, eRes, wRes, wsRes, ueRes, caRes, wlRes]) => {
        setCombinedAnalysis(aRes.data || null);
        setElecRows(eRes.data || []);
        setWaterRows(wRes.data || []);
        setCombinedWasteRows(wsRes.data || []);
        setUnusualElecRows(ueRes.data || []);
        setClassroomAlertRows(caRes.data || []);
        setWaterLeakRows(wlRes.data || []);
      })
      .catch((err) => {
        setCombinedAnalysis(null);
        setCombinedError(err.message);
      })
      .finally(() => setLoadingCombined(false));
  }, [isDepartmentMode, departmentDashboard, departmentLoading]);

  // Load core Command Center data using backend cache by default (never forces fresh Gemini calls on mount/switch)
  useEffect(() => {
    fetchSuggestions(false);
    fetchCombined(false);
  }, [fetchSuggestions, fetchCombined, refreshTick]);

  const fetchWeeklyReport = useCallback(() => {
    setLoadingWeekly(true);
    api
      .getWeeklyReport()
      .then((res) => setWeeklyReport(res.data || null))
      .catch(() => setWeeklyReport(null))
      .finally(() => setLoadingWeekly(false));
  }, []);

  const handleRefreshWeekly = useCallback(() => {
    setLoadingWeekly(true);
    api
      .refreshWeeklyReport()
      .then((res) => {
        setWeeklyReport(res.data || null);
        pushToast('Weekly Report Refreshed', 'Updated from live backend scheduler.', 'success');
      })
      .catch((err) => pushToast('Refresh Failed', err.message, 'danger'))
      .finally(() => setLoadingWeekly(false));
  }, [pushToast]);

  // Lazy-load heavier tabs from cache when opened (fresh Gemini calls require manual button click)
  useEffect(() => {
    if (tab === 'waste') fetchWasteAnalysis(false);
    if (tab === 'report') {
      fetchReport(month, false);
      fetchWeeklyReport();
    }
  }, [tab, month, fetchWasteAnalysis, fetchReport, fetchWeeklyReport, refreshTick]);

  function handleNewSession() {
    const fresh = createChatSession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setChatInput('');
  }

  function handleDeleteSession(id) {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createChatSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  }

  function handleClearSession() {
    if (!activeSession) return;
    const now = new Date().toISOString();
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: 'New conversation', messages: [], updatedAt: now }
          : s
      )
    );
    pushToast('Conversation Cleared', 'Messages removed from current chat.', 'info');
  }

  async function sendMessage(text) {
    const trimmed = (text ?? chatInput).trim();
    if (!trimmed || sending || !activeSession) return;

    const targetId = activeSession.id;
    const now = new Date().toISOString();
    const userMsg = {
      id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: trimmed,
      timestamp: now,
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === targetId
          ? {
              ...s,
              title: s.messages.length === 0 ? deriveSessionTitle(trimmed) : s.title,
              messages: [...s.messages, userMsg],
              updatedAt: now,
            }
          : s
      )
    );
    setChatInput('');
    setSending(true);

    try {
      const res = await api.chatAi(trimmed, 'auto', isDepartmentMode ? 'department' : 'demo');
      const replyNow = new Date().toISOString();
      const botMsg = {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        source: res.source,
        text: res.reply,
        timestamp: replyNow,
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetId
            ? { ...s, messages: [...s.messages, botMsg], updatedAt: replyNow }
            : s
        )
      );
    } catch (err) {
      const errNow = new Date().toISOString();
      const errMsg = {
        id: `e-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        isError: true,
        retryPrompt: trimmed,
        text: `Backend AI request failed: ${err.message}`,
        timestamp: errNow,
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetId
            ? { ...s, messages: [...s.messages, errMsg], updatedAt: errNow }
            : s
        )
      );
      pushToast('AI Chat Error', err.message, 'danger');
    } finally {
      setSending(false);
    }
  }

  const refreshAll = () => {
    // Manual Refresh AI button explicitly requests a fresh Gemini call (still guarded by backend 429 cooldown)
    fetchSuggestions(true);
    fetchCombined(false); // shares cached 'analysis:campus' result without double-billing quota
    if (tab === 'waste') fetchWasteAnalysis(true);
    if (tab === 'report') fetchReport(month, true);
  };

  const activeSource =
    combinedAnalysis?.source || suggestionsData?.source || wasteAnalysis?.source || report?.source;

  const handleMarkReviewed = useCallback(
    (id) => {
      setReviewedMap((prev) => ({ ...prev, [id]: new Date().toISOString() }));
      pushToast('Alert Reviewed', 'Moved to Alert History (saved locally).', 'success');
    },
    [pushToast]
  );

  const handleReopenAlert = useCallback(
    (id) => {
      setReviewedMap((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      pushToast('Alert Reopened', 'Restored to Active Alerts.', 'info');
    },
    [pushToast]
  );

  const unusualAlerts = useMemo(
    () =>
      normalizeBackendAlerts({
        electricityAlerts: unusualElecRows,
        waterLeakages: waterLeakRows,
        classroomAlerts: classroomAlertRows,
        aiUnusual: combinedAnalysis?.unusual_consumption || [],
        wasteAnalysis,
      }),
    [unusualElecRows, waterLeakRows, classroomAlertRows, combinedAnalysis, wasteAnalysis]
  );
  const activeAlertCount = useMemo(
    () => unusualAlerts.filter((a) => !reviewedMap[a.id]).length,
    [unusualAlerts, reviewedMap]
  );
  const forecast = combinedAnalysis?.forecast_next_month || null;

  // Combine strictly backend-returned recommendations (never invent fake items)
  const recommendedActions =
    report?.recommended_actions?.length > 0
      ? report.recommended_actions
      : suggestionsData?.recommendations || [];

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Premium Muted Dark Eco-Nexa AI Intelligence Center Box */}
      <SpotlightHero className="p-6 sm:p-7 no-print !bg-[#0B1720] !border-[#1B2933]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2E1F4D]/15 border border-[#A78BFA]/30 text-[#2E1F4D] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Eco-Nexa AI · Intelligence Center
              </span>
              {activeSource && <EngineBadge source={activeSource} />}
            </div>
            <h2 className="premium-heading text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-tight">
              Actionable sustainability intelligence powered by live backend APIs.
            </h2>
            <p className="text-sm text-[#2E1F4D]/80 mt-2 leading-relaxed">
              Suggestions, waste analysis, monthly reports, chatbot, combined resource trends, anomaly alerts, next-month forecasts &amp; recommended actions — zero fabricated AI responses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <DataSourceSwitch />
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center min-w-[82px]">
              <p className="text-[10px] text-[#2E1F4D]/75 uppercase font-semibold">Alerts</p>
              <p className="text-xl font-extrabold tabular-nums text-white">{activeAlertCount}</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center min-w-[82px]">
              <p className="text-[10px] text-[#2E1F4D]/75 uppercase font-semibold">Actions</p>
              <p className="text-xl font-extrabold tabular-nums text-white">{recommendedActions.length}</p>
            </div>
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-2 rounded-xl border border-[#A78BFA]/35 bg-white/12 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh AI
            </button>
          </div>
        </div>
      </SpotlightHero>

      {/* Provenance & Tab Bar */}
      {isDepartmentMode && !departmentLoading && !departmentDashboard?.hasData && tab !== 'chat' ? (
        <DepartmentEmptyState section="AI Center" />
      ) : (
        <>
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 no-print">
        <div
          className="inline-flex flex-wrap p-1 rounded-2xl bg-white border border-[#29293E] shadow-[0_1px_2px_rgba(124,58,237,0.04)] gap-1 max-w-full"
          role="tablist"
          aria-label="AI Intelligence Center modules"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all',
                  active
                    ? 'bg-[#7C3AED] text-white shadow-xs'
                    : 'text-[#94A3B8] hover:text-[#7C3AED] hover:bg-[#211A35]'
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="emerald" dot>Backend API Only</Badge>
          <EstimateBadge label="Forecasts Marked as Estimate" />
        </div>
      </div>

      {/* Active View */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* Resource Usage Forecast */}
          <ResourceForecastPanel
            forecast={forecast}
            source={combinedAnalysis?.source}
            loading={loadingCombined}
          />

          {/* Alerts + Recommended Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <UnusualConsumptionAlertsPanel
              alerts={unusualAlerts}
              reviewedMap={reviewedMap}
              onMarkReviewed={handleMarkReviewed}
              onReopen={handleReopenAlert}
              loading={loadingCombined}
              compact
            />
            <RecommendedActionsPanel
              actions={recommendedActions}
              loading={loadingSuggestions}
            />
          </div>

          {/* Combined Resource Analysis */}
          <CombinedResourceAnalysisPanel
            electricityRows={elecRows}
            waterRows={waterRows}
            wasteRows={combinedWasteRows}
            loading={loadingCombined}
            onRetry={fetchCombined}
          />
        </div>
      )}

      {tab === 'suggestions' && (
        <div className="space-y-5">
          <AiSuggestionsPanel
            data={suggestionsData}
            loading={loadingSuggestions}
            error={suggestionsError}
            onRetry={() => fetchSuggestions(true)}
          />
          <UnusualConsumptionAlertsPanel
            alerts={unusualAlerts}
            reviewedMap={reviewedMap}
            onMarkReviewed={handleMarkReviewed}
            onReopen={handleReopenAlert}
            loading={loadingCombined}
          />
        </div>
      )}

      {tab === 'alerts' && (
        <UnusualConsumptionAlertsPanel
          alerts={unusualAlerts}
          reviewedMap={reviewedMap}
          onMarkReviewed={handleMarkReviewed}
          onReopen={handleReopenAlert}
          loading={loadingCombined}
        />
      )}

      {tab === 'waste' && (
        <AiWasteAnalysisPanel
          analysis={wasteAnalysis}
          wasteRecords={wasteRecords}
          loading={loadingWaste}
          error={wasteError}
          onRetry={() => fetchWasteAnalysis(true)}
        />
      )}

      {tab === 'report' && (
        <AiMonthlyReportPanel
          month={month}
          onMonthChange={setMonth}
          report={report}
          loading={loadingReport}
          error={reportError}
          onGenerate={() => fetchReport(month, true)}
          electricityRows={elecRows}
          waterRows={waterRows}
          wasteRows={combinedWasteRows}
          weeklyReport={weeklyReport}
          loadingWeekly={loadingWeekly}
          onRefreshWeekly={handleRefreshWeekly}
          onDownloadPdfToast={() =>
            pushToast(
              'Save as PDF Ready',
              `Select "Save as PDF" in the print dialog for Eco-Nexa-AI-Report-${month}.pdf`,
              'info'
            )
          }
        />
      )}

      {tab === 'chat' && (
        <AiChatbotPanel
          sessions={sessions}
          activeSession={activeSession}
          onSelectSession={setActiveSessionId}
          onNewSession={handleNewSession}
          onDeleteSession={handleDeleteSession}
          onClearSession={handleClearSession}
          input={chatInput}
          onInputChange={setChatInput}
          onSend={sendMessage}
          onRetry={sendMessage}
          sending={sending}
        />
      )}

      {tab === 'combined' && (
        <div className="space-y-5">
          <ResourceForecastPanel
            forecast={forecast}
            source={combinedAnalysis?.source}
            loading={loadingCombined}
          />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <CombinedResourceAnalysisPanel
                electricityRows={elecRows}
                waterRows={waterRows}
                wasteRows={combinedWasteRows}
                loading={loadingCombined}
                onRetry={fetchCombined}
              />
            </div>
            <UnusualConsumptionAlertsPanel
              alerts={unusualAlerts}
              reviewedMap={reviewedMap}
              onMarkReviewed={handleMarkReviewed}
              onReopen={handleReopenAlert}
              loading={loadingCombined}
              compact
            />
          </div>
          {combinedError && (
            <p className="text-xs text-rose-700 font-medium">
              Backend AI analysis error: {combinedError}
            </p>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
}
