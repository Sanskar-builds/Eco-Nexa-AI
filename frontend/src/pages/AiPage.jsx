import { useEffect, useState, useCallback } from 'react';
import {
  Sparkles,
  Lightbulb,
  Recycle,
  FileText,
  MessageSquare,
  Layers,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api.js';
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
import { cn } from '../lib/utils.js';

const TABS = [
  { id: 'overview', label: 'Command Center', icon: LayoutDashboard },
  { id: 'suggestions', label: 'AI Suggestions', icon: Lightbulb },
  { id: 'waste', label: 'Waste Analysis', icon: Recycle },
  { id: 'report', label: 'Monthly Reports', icon: FileText },
  { id: 'chat', label: 'AI Chatbot', icon: MessageSquare },
  { id: 'combined', label: 'Combined Analysis', icon: Layers },
];

export function AiPage() {
  const { refreshTick, pushToast } = useCampus();
  const [tab, setTab] = useState('overview');

  // 1. AI Suggestions (GET /api/ai/suggestions)
  const [suggestionsData, setSuggestionsData] = useState(null);
  const [suggestionsError, setSuggestionsError] = useState('');
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);

  // 2. Waste Analysis (POST /api/ai/waste-analysis + GET /api/waste)
  const [wasteAnalysis, setWasteAnalysis] = useState(null);
  const [wasteRecords, setWasteRecords] = useState([]);
  const [wasteError, setWasteError] = useState('');
  const [loadingWaste, setLoadingWaste] = useState(false);

  // 3. Monthly Report (GET /api/ai/report/monthly?month=...)
  const [month, setMonth] = useState('2026-12');
  const [report, setReport] = useState(null);
  const [reportError, setReportError] = useState('');
  const [loadingReport, setLoadingReport] = useState(false);

  // 4. AI Chatbot (POST /api/ai/chat) — strictly backend replies only
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  // 5. Combined Analysis, Alerts & Forecast (GET /api/ai/analysis + resource lists)
  const [combinedAnalysis, setCombinedAnalysis] = useState(null);
  const [elecRows, setElecRows] = useState([]);
  const [waterRows, setWaterRows] = useState([]);
  const [combinedWasteRows, setCombinedWasteRows] = useState([]);
  const [combinedError, setCombinedError] = useState('');
  const [loadingCombined, setLoadingCombined] = useState(true);

  const fetchSuggestions = useCallback(() => {
    setLoadingSuggestions(true);
    setSuggestionsError('');
    api
      .getAiSuggestions()
      .then((res) => setSuggestionsData(res.data || null))
      .catch((err) => {
        setSuggestionsData(null);
        setSuggestionsError(err.message);
      })
      .finally(() => setLoadingSuggestions(false));
  }, []);

  const fetchWasteAnalysis = useCallback(() => {
    setLoadingWaste(true);
    setWasteError('');
    Promise.all([api.runWasteAnalysis({}), api.getWaste()])
      .then(([aiRes, wasteRes]) => {
        setWasteAnalysis(aiRes.data || null);
        setWasteRecords(wasteRes.data || []);
      })
      .catch((err) => {
        setWasteAnalysis(null);
        setWasteError(err.message);
      })
      .finally(() => setLoadingWaste(false));
  }, []);

  const fetchReport = useCallback((targetMonth) => {
    setLoadingReport(true);
    setReportError('');
    api
      .getMonthlyReport(targetMonth)
      .then((res) => setReport(res.data || null))
      .catch((err) => {
        setReport(null);
        setReportError(err.message);
      })
      .finally(() => setLoadingReport(false));
  }, []);

  const fetchCombined = useCallback(() => {
    setLoadingCombined(true);
    setCombinedError('');
    Promise.all([
      api.getAiAnalysis(),
      api.getElectricity(),
      api.getWater(),
      api.getWaste(),
    ])
      .then(([aRes, eRes, wRes, wsRes]) => {
        setCombinedAnalysis(aRes.data || null);
        setElecRows(eRes.data || []);
        setWaterRows(wRes.data || []);
        setCombinedWasteRows(wsRes.data || []);
      })
      .catch((err) => {
        setCombinedAnalysis(null);
        setCombinedError(err.message);
      })
      .finally(() => setLoadingCombined(false));
  }, []);

  // Load core Command Center data immediately
  useEffect(() => {
    fetchSuggestions();
    fetchCombined();
  }, [fetchSuggestions, fetchCombined, refreshTick]);

  // Lazy-load heavier tabs when opened
  useEffect(() => {
    if (tab === 'waste') fetchWasteAnalysis();
    if (tab === 'report') fetchReport(month);
  }, [tab, month, fetchWasteAnalysis, fetchReport, refreshTick]);

  async function sendMessage(text) {
    const trimmed = (text ?? chatInput).trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setChatInput('');
    setSending(true);
    try {
      const res = await api.chatAi(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          source: res.source,
          text: res.reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          isError: true,
          text: `Backend AI request failed: ${err.message}`,
        },
      ]);
      pushToast('AI Chat Error', err.message, 'danger');
    } finally {
      setSending(false);
    }
  }

  const refreshAll = () => {
    fetchSuggestions();
    fetchCombined();
    if (tab === 'waste') fetchWasteAnalysis();
    if (tab === 'report') fetchReport(month);
  };

  const activeSource =
    combinedAnalysis?.source || suggestionsData?.source || wasteAnalysis?.source || report?.source;

  const unusualAlerts = combinedAnalysis?.unusual_consumption || [];
  const forecast = combinedAnalysis?.forecast_next_month || null;

  // Combine strictly backend-returned recommendations (never invent fake items)
  const recommendedActions =
    report?.recommended_actions?.length > 0
      ? report.recommended_actions
      : suggestionsData?.recommendations || [];

  return (
    <div className="space-y-6 min-w-0 max-w-full overflow-x-clip">
      {/* Premium AI Intelligence Center Hero */}
      <SpotlightHero className="p-6 sm:p-7 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D8F3DC]/15 border border-[#B7E4C7]/30 text-[#D8F3DC] text-[11px] font-semibold">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Eco-Nexa AI · Intelligence Center
              </span>
              {activeSource && <EngineBadge source={activeSource} />}
            </div>
            <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-white leading-tight">
              Actionable sustainability intelligence powered by live backend APIs.
            </h2>
            <p className="text-sm text-[#D8F3DC]/80 mt-2 leading-relaxed">
              Suggestions, waste analysis, monthly reports, chatbot, combined resource trends, anomaly alerts, next-month forecasts &amp; recommended actions — zero fabricated AI responses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center min-w-[82px]">
              <p className="text-[10px] text-[#D8F3DC]/75 uppercase font-semibold">Alerts</p>
              <p className="text-xl font-extrabold tabular-nums text-white">{unusualAlerts.length}</p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center min-w-[82px]">
              <p className="text-[10px] text-[#D8F3DC]/75 uppercase font-semibold">Actions</p>
              <p className="text-xl font-extrabold tabular-nums text-white">{recommendedActions.length}</p>
            </div>
            <button
              type="button"
              onClick={refreshAll}
              className="inline-flex items-center gap-2 rounded-xl border border-[#B7E4C7]/35 bg-white/12 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Refresh AI
            </button>
          </div>
        </div>
      </SpotlightHero>

      {/* Provenance & Tab Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 no-print">
        <div
          className="inline-flex flex-wrap p-1 rounded-2xl bg-white border border-[#E3E8E5] shadow-[0_1px_2px_rgba(27,67,50,0.04)] gap-1 max-w-full"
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
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-[#EEF9F0]'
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
              loading={loadingCombined}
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
        <AiSuggestionsPanel
          data={suggestionsData}
          loading={loadingSuggestions}
          error={suggestionsError}
          onRetry={fetchSuggestions}
        />
      )}

      {tab === 'waste' && (
        <AiWasteAnalysisPanel
          analysis={wasteAnalysis}
          wasteRecords={wasteRecords}
          loading={loadingWaste}
          error={wasteError}
          onRetry={fetchWasteAnalysis}
        />
      )}

      {tab === 'report' && (
        <AiMonthlyReportPanel
          month={month}
          onMonthChange={setMonth}
          report={report}
          loading={loadingReport}
          error={reportError}
          onRetry={() => fetchReport(month)}
        />
      )}

      {tab === 'chat' && (
        <AiChatbotPanel
          messages={messages}
          input={chatInput}
          onInputChange={setChatInput}
          onSend={sendMessage}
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
              loading={loadingCombined}
            />
          </div>
          {combinedError && (
            <p className="text-xs text-rose-700 font-medium">
              Backend AI analysis error: {combinedError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
