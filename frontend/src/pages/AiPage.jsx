import { useEffect, useState, useRef, useMemo } from 'react';
import {
  Sparkles,
  Lightbulb,
  Recycle,
  FileText,
  MessageSquare,
  Layers,
  AlertTriangle,
  TrendingDown,
  Send,
  Printer,
  Bot,
  User,
  Zap,
  Droplets,
  RefreshCw,
  ServerOff,
  Building2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, MONTHS_OPTIONS } from '../lib/format.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { ChartCard } from '../components/ui/ChartCard.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import {
  LoadingState,
  EmptyState,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/EmptyState.jsx';

const TABS = [
  { id: 'suggestions', label: 'AI Suggestions', icon: Lightbulb },
  { id: 'waste', label: 'Waste Analysis', icon: Recycle },
  { id: 'report', label: 'AI Report Generator', icon: FileText },
  { id: 'chat', label: 'Pramsathi AI', icon: MessageSquare },
  { id: 'combined', label: 'Combined Analysis', icon: Layers },
];

const QUICK_PROMPTS = [
  "How was this month's electricity usage?",
  'Which department uses the most water?',
  'How can we improve campus sustainability?',
];

function EngineBadge({ source }) {
  if (!source) return null;
  const isGemini = source === 'gemini-ai';
  return (
    <Badge tone={isGemini ? 'emerald' : 'slate'} dot>
      {isGemini ? 'Gemini AI (Live)' : 'Backend Rule-Based Engine'}
    </Badge>
  );
}

function ApiErrorState({ title, error, onRetry }) {
  return (
    <Card>
      <EmptyState
        icon={ServerOff}
        title={title}
        description={error || 'Unable to reach the backend AI endpoint. No placeholder answers are invented.'}
        action={
          onRetry && (
            <button type="button" onClick={onRetry} className={secondaryBtnClass}>
              <RefreshCw className="w-3.5 h-3.5" />
              Retry Request
            </button>
          )
        }
      />
    </Card>
  );
}

export function AiPage() {
  const { refreshTick, pushToast } = useCampus();
  const [tab, setTab] = useState('suggestions');

  // 1. AI Suggestions & 5. Combined Resource Analysis share /api/ai/suggestions & /api/ai/analysis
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

  // 4. AI Chatbot (POST /api/ai/chat) — no fabricated responses
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [voiceLang, setVoiceLang] = useState('hi-IN');
  const [listening, setListening] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const recognitionRef = useRef(null);
  const chatEndRef = useRef(null);

  // 5. Combined Resource Analysis (live /api/ai/analysis + /api/electricity + /api/water + /api/waste)
  const [combinedAnalysis, setCombinedAnalysis] = useState(null);
  const [elecRows, setElecRows] = useState([]);
  const [waterRows, setWaterRows] = useState([]);
  const [combinedWasteRows, setCombinedWasteRows] = useState([]);
  const [combinedError, setCombinedError] = useState('');
  const [loadingCombined, setLoadingCombined] = useState(false);

  function fetchSuggestions() {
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
  }

  function fetchWasteAnalysis() {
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
  }

  function fetchReport(targetMonth) {
    setLoadingReport(true);
    setReportError('');
    Promise.all([api.getMonthlyReport(targetMonth), api.getWeeklyReport().catch(() => null)])
      .then(([monthlyRes, weeklyRes]) => {
        const baseReport = monthlyRes.data || null;
        if (weeklyRes?.data && baseReport) {
          baseReport.weeklyMeta = {
            last_updated_at: weeklyRes.data.last_updated_at,
            next_auto_update_at: weeklyRes.data.next_auto_update_at,
            trigger_mode: weeklyRes.data.trigger_mode,
          };
        }
        setReport(baseReport);
      })
      .catch((err) => {
        setReport(null);
        setReportError(err.message);
      })
      .finally(() => setLoadingReport(false));
  }

  async function handleManualReportRefresh() {
    setLoadingReport(true);
    setReportError('');
    try {
      const res = await api.refreshWeeklyReport();
      const updated = res.data?.report || null;
      if (updated) {
        updated.weeklyMeta = {
          last_updated_at: res.data.last_updated_at,
          next_auto_update_at: res.data.next_auto_update_at,
          trigger_mode: res.data.trigger_mode,
        };
      }
      setReport(updated);
      pushToast('Report Updated', 'Weekly sustainability report manually regenerated.', 'success');
    } catch (err) {
      setReportError(err.message);
      pushToast('Update Failed', err.message, 'danger');
    } finally {
      setLoadingReport(false);
    }
  }

  function fetchCombined() {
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
  }

  useEffect(() => {
    fetchSuggestions();
  }, [refreshTick]);

  useEffect(() => {
    if (tab === 'waste') fetchWasteAnalysis();
    if (tab === 'report') fetchReport(month);
    if (tab === 'combined') fetchCombined();
  }, [tab, month, refreshTick]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  function speakReply(text) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#`_]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const hasDevanagari = /[\u0900-\u097F]/.test(cleanText);
    utterance.lang = hasDevanagari ? 'hi-IN' : voiceLang === 'hi-IN' ? 'en-IN' : voiceLang;
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
  }

  function toggleVoiceListening() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      pushToast('Voice Not Supported', 'Please use Chrome or Edge for Hindi/English voice input.', 'warning');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        pushToast('Voice Error', `Mic error: ${event.error}`, 'danger');
      }
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput(transcript);
        sendMessage(transcript, true);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }

  async function sendMessage(text, fromVoice = false) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.chatAi(trimmed, fromVoice ? voiceLang : 'auto');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          source: res.source,
          text: res.reply,
        },
      ]);
      if (voiceReplyEnabled && (fromVoice || tab === 'chat')) {
        speakReply(res.reply);
      }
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

  // Real department-wise waste aggregation from GET /api/waste (no mock numbers)
  const wasteByDept = useMemo(() => {
    const map = new Map();
    wasteRecords.forEach((r) => {
      const key = r.department_code || `Dept-${r.department_id}`;
      const existing = map.get(key) || {
        dept: key,
        name: r.department_name || key,
        wet: 0,
        dry: 0,
        recyclable: 0,
        total: 0,
      };
      existing.wet = +(existing.wet + Number(r.wet_waste_kg || 0)).toFixed(2);
      existing.dry = +(existing.dry + Number(r.dry_waste_kg || 0)).toFixed(2);
      existing.recyclable = +(existing.recyclable + Number(r.recyclable_kg || 0)).toFixed(2);
      existing.total = +(existing.wet + existing.dry).toFixed(2);
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [wasteRecords]);

  const highestWasteDept = wasteByDept[0] || null;

  // Real combined resource dataset by department from /api/electricity, /api/water, /api/waste
  const combinedByDept = useMemo(() => {
    const map = new Map();
    const ensure = (code) => {
      if (!map.has(code)) {
        map.set(code, { dept: code, electricity: 0, waterScaled: 0, waste: 0 });
      }
      return map.get(code);
    };
    elecRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.electricity = +(e.electricity + Number(r.kwh_used || 0)).toFixed(1);
    });
    waterRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waterScaled = Math.round(e.waterScaled + Number(r.liters_consumed || 0) / 10);
    });
    combinedWasteRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waste = +(e.waste + Number(r.wet_waste_kg || 0) + Number(r.dry_waste_kg || 0)).toFixed(1);
    });
    return Array.from(map.values());
  }, [elecRows, waterRows, combinedWasteRows]);

  return (
    <div className="space-y-5">
      {/* Header Toolbar & 5 Feature Tabs */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 no-print">
        <div
          className="inline-flex flex-wrap p-1 rounded-2xl bg-white border border-[#E3E8E5] shadow-[0_1px_2px_rgba(27,67,50,0.04)] gap-1"
          role="tablist"
          aria-label="AI Assistant features"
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
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1B4332] text-white shadow-xs'
                    : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-[#EEF9F0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'suggestions' && (
            <button type="button" onClick={fetchSuggestions} className={secondaryBtnClass}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Suggestions
            </button>
          )}
          {tab === 'waste' && (
            <button type="button" onClick={fetchWasteAnalysis} className={secondaryBtnClass}>
              <RefreshCw className="w-3.5 h-3.5" />
              Re-run Waste Analysis
            </button>
          )}
          {tab === 'combined' && (
            <button type="button" onClick={fetchCombined} className={secondaryBtnClass}>
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Analysis
            </button>
          )}
          {tab === 'report' && (
            <>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                aria-label="Select report month"
                className="rounded-xl border border-[#D4DDD8] bg-white px-3 py-2 text-xs font-semibold text-[#12211B]"
              >
                {MONTHS_OPTIONS.filter((m) => m.value).map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => window.print()} className={primaryBtnClass}>
                <Printer className="w-4 h-4" />
                Print Report
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Backend Notice */}
      <div className="rounded-2xl border border-[#B7E4C7] bg-[#EEF9F0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1B4332] no-print">
        <span className="inline-flex items-center gap-2 font-medium">
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          All AI insights, waste analysis, reports, forecasts &amp; chat replies are loaded directly from the backend API — no fabricated answers.
        </span>
        <Badge tone="emerald">API Connected</Badge>
      </div>

      {/* 1. AI SUGGESTIONS */}
      {tab === 'suggestions' && (
        loadingSuggestions ? (
          <Card><LoadingState label="Fetching live AI suggestions from /api/ai/suggestions..." /></Card>
        ) : suggestionsError ? (
          <ApiErrorState
            title="Could not load AI Suggestions"
            error={suggestionsError}
            onRetry={fetchSuggestions}
          />
        ) : suggestionsData ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] p-6 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="mb-2">
                  <EngineBadge source={suggestionsData.source} />
                </div>
                <h2 className="text-xl font-bold tracking-tight">Resource-Saving AI Suggestions</h2>
                <p className="text-sm text-[#D8F3DC]/80 mt-1 max-w-2xl">
                  {suggestionsData.summary ||
                    `Generated from live campus telemetry. Leading department: ${suggestionsData.top_department || 'N/A'}. Open complaints: ${suggestionsData.pending_complaints_count ?? 0}.`}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                <p className="text-[10.5px] text-[#D8F3DC]/80 uppercase font-semibold">Suggestions</p>
                <p className="text-2xl font-extrabold tabular-nums">
                  {suggestionsData.recommendations?.length || 0}
                </p>
              </div>
            </div>

            <Card>
              <CardHeader
                title="Actionable Recommendations"
                subtitle="Returned live by GET /api/ai/suggestions"
                icon={Lightbulb}
                iconTone="emerald"
              />
              {suggestionsData.recommendations?.length > 0 ? (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {suggestionsData.recommendations.map((rec, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-xl bg-[#F6FAF8] border border-[#E3E8E5] p-4 text-[13px] text-[#12211B]"
                    >
                      <span className="w-7 h-7 rounded-lg bg-[#1B4332] text-[#D8F3DC] text-xs font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Lightbulb}
                  title="No recommendations returned"
                  description="The backend returned an empty recommendations array."
                />
              )}
            </Card>
          </div>
        ) : null
      )}

      {/* 2. WASTE ANALYSIS */}
      {tab === 'waste' && (
        loadingWaste ? (
          <Card><LoadingState label="Running backend AI waste analysis..." /></Card>
        ) : wasteError ? (
          <ApiErrorState
            title="Could not load Waste Analysis"
            error={wasteError}
            onRetry={fetchWasteAnalysis}
          />
        ) : (
          <div className="space-y-5">
            {wasteAnalysis && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-[#54675F]">Segregation Status</span>
                    <EngineBadge source={wasteAnalysis.source} />
                  </div>
                  <p className="text-2xl font-extrabold text-[#1B4332] mt-1">
                    {wasteAnalysis.segregation_status || 'N/A'}
                  </p>
                  <p className="text-[11px] text-[#61736B] mt-1">
                    Recycling rate: {formatNumber(wasteAnalysis.waste_summary?.recycling_rate_pct ?? 0, 1)}%
                  </p>
                </Card>

                <Card>
                  <p className="text-xs font-semibold text-[#54675F] mb-1">Highest Waste Generator</p>
                  <p className="text-2xl font-extrabold text-rose-700 mt-1">
                    {highestWasteDept ? highestWasteDept.dept : 'N/A'}
                  </p>
                  <p className="text-[11px] text-[#61736B] mt-1">
                    {highestWasteDept
                      ? `${formatNumber(highestWasteDept.total, 1)} kg (Wet + Dry from /api/waste)`
                      : 'No department waste data returned'}
                  </p>
                </Card>

                <Card>
                  <p className="text-xs font-semibold text-[#54675F] mb-1">Total Tracked Waste</p>
                  <p className="text-2xl font-extrabold text-[#12211B] tabular-nums mt-1">
                    {formatNumber(
                      (wasteAnalysis.waste_summary?.total_wet_kg || 0) +
                        (wasteAnalysis.waste_summary?.total_dry_kg || 0),
                      1
                    )}{' '}
                    <span className="text-sm font-medium text-[#61736B]">kg</span>
                  </p>
                  <p className="text-[11px] text-[#61736B] mt-1">
                    Recovered: {formatNumber(wasteAnalysis.waste_summary?.total_recyclable_kg || 0, 1)} kg
                  </p>
                </Card>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <ChartCard
                className="lg:col-span-2"
                title="Department-wise Waste Generation"
                subtitle="Live backend data from GET /api/waste (sorted highest first)"
                icon={Building2}
                iconTone="emerald"
                height={275}
                isEmpty={wasteByDept.length === 0}
                emptyTitle="No waste records in backend"
                emptyDescription="Add waste entries to populate department-wise analysis."
              >
                <BarChart data={wasteByDept} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                  <XAxis dataKey="dept" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
                  <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }} formatter={(v, n) => [`${formatNumber(v, 1)} kg`, n]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="wet" name="Wet (kg)" stackId="a" fill="#1B4332" maxBarSize={40} />
                  <Bar dataKey="dry" name="Dry (kg)" stackId="a" fill="#73857D" maxBarSize={40} />
                  <Bar dataKey="recyclable" name="Recyclable (kg)" fill="#52B788" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ChartCard>

              <Card>
                <CardHeader
                  title="Recycling Opportunities"
                  subtitle="From POST /api/ai/waste-analysis"
                  icon={Recycle}
                  iconTone="emerald"
                />
                {wasteAnalysis?.recycling_opportunities?.length > 0 ? (
                  <ul className="space-y-2.5">
                    {wasteAnalysis.recycling_opportunities.map((op, i) => (
                      <li
                        key={i}
                        className="rounded-xl bg-[#EEF9F0] border border-[#D8F3DC] p-3 text-xs text-[#1B4332] leading-relaxed"
                      >
                        {op}
                      </li>
                    ))}
                  </ul>
                ) : wasteAnalysis?.analysis ? (
                  <p className="text-xs text-[#374840] whitespace-pre-wrap leading-relaxed">
                    {wasteAnalysis.analysis}
                  </p>
                ) : (
                  <p className="text-xs text-[#61736B]">No waste opportunities returned.</p>
                )}
              </Card>
            </div>
          </div>
        )
      )}

      {/* 3. AI REPORT GENERATOR */}
      {tab === 'report' && (
        loadingReport ? (
          <Card><LoadingState label="Generating monthly report via /api/ai/report/monthly..." /></Card>
        ) : reportError ? (
          <ApiErrorState
            title="Could not generate Monthly Report"
            error={reportError}
            onRetry={() => fetchReport(month)}
          />
        ) : report ? (
          <Card className="print-full max-w-4xl mx-auto p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E3E8E5] pb-5">
              <div>
                <div className="mb-2">
                  <EngineBadge source={report.source} />
                </div>
                <h2 className="text-2xl font-extrabold text-[#12211B] tracking-tight">
                  {report.title || `Monthly Sustainability Report (${month})`}
                </h2>
                <p className="text-xs text-[#61736B] mt-1">
                  Reporting period: {report.month || month} · Source: backend API
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="text-right">
                  <p className="text-xs font-bold text-[#1B4332]">Eco-Nexa AI</p>
                  <p className="text-[11px] text-[#73857D]">Auto-Weekly + Manual Audit</p>
                </div>
                <button
                  type="button"
                  onClick={handleManualReportRefresh}
                  disabled={loadingReport}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingReport ? 'animate-spin' : ''}`} />
                  Update Report Now
                </button>
                {report.weeklyMeta?.last_updated_at && (
                  <p className="text-[10.5px] text-[#61736B]">
                    Updated: {new Date(report.weeklyMeta.last_updated_at).toLocaleString()} ({report.weeklyMeta.trigger_mode})
                  </p>
                )}
              </div>
            </div>

            {report.executive_summary && (
              <p className="text-sm text-[#2E4038] leading-relaxed">{report.executive_summary}</p>
            )}

            {report.report_markdown && (
              <div className="rounded-xl bg-[#F6F8F7] border border-[#E3E8E5] p-4 text-xs text-[#2E4038] whitespace-pre-wrap leading-relaxed">
                {report.report_markdown}
              </div>
            )}

            {report.comparison && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#61736B] mb-3">
                  Monthly Resource Comparison
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-[#F8FAF9] border border-[#E3E8E5] p-3.5">
                    <p className="text-[11px] text-[#61736B]">Electricity</p>
                    <p className="text-lg font-bold tabular-nums text-[#12211B]">
                      {formatNumber(report.comparison.electricity_kwh ?? report.comparison.electricity?.total_kwh)} kWh
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF9] border border-[#E3E8E5] p-3.5">
                    <p className="text-[11px] text-[#61736B]">Water Consumed</p>
                    <p className="text-lg font-bold tabular-nums text-[#12211B]">
                      {formatNumber(report.comparison.water_liters ?? report.comparison.water?.total_liters_consumed)} L
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF9] border border-[#E3E8E5] p-3.5">
                    <p className="text-[11px] text-[#61736B]">Water Wasted</p>
                    <p className="text-lg font-bold tabular-nums text-rose-700">
                      {formatNumber(report.comparison.water_wasted_liters ?? report.comparison.water?.total_liters_wasted)} L
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAF9] border border-[#E3E8E5] p-3.5">
                    <p className="text-[11px] text-[#61736B]">Recycling Rate</p>
                    <p className="text-lg font-bold tabular-nums text-[#1B4332]">
                      {formatNumber(report.comparison.recycling_rate_pct ?? report.comparison.waste?.recycling_rate_pct, 1)}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl bg-rose-50/50 border border-rose-200/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-2.5">
                  Problem Areas / Increases
                </h3>
                <ul className="space-y-1.5 text-sm text-rose-950/90 list-disc list-inside">
                  {(report.problem_areas || []).map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-[#EEF9F0] border border-[#B7E4C7] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-2.5">
                  Recommendations
                </h3>
                <ul className="space-y-1.5 text-sm text-[#12211B] list-disc list-inside">
                  {(report.recommended_actions || []).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            {report.top_performer && (
              <div className="rounded-xl bg-[#1B4332] text-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#95D5B2] tracking-wide">
                    Top Green Performer
                  </p>
                  <p className="text-base font-bold mt-0.5">
                    {report.top_performer.department_name} ({report.top_performer.class_or_room})
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-[#D8F3DC] tabular-nums">
                    {report.top_performer.total_eco_score}
                  </p>
                  <p className="text-[11px] text-[#D8F3DC]/75">{report.top_performer.badge}</p>
                </div>
              </div>
            )}
          </Card>
        ) : null
      )}

      {/* 4. AI CHATBOT */}
      {tab === 'chat' && (
        <Card className="p-0 overflow-hidden flex flex-col h-[560px] max-w-4xl mx-auto">
          <div className="px-5 py-4 border-b border-[#EDF1EF] flex flex-wrap items-center justify-between gap-2 bg-[#F8FAF9]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#1B4332] text-[#D8F3DC] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#12211B]">Pramsathi AI — Voice &amp; Chat Assistant</h3>
                <p className="text-[11.5px] text-[#61736B]">
                  Speak or type in <strong>Hindi / English</strong> · <code className="font-mono">POST /api/ai/chat</code>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value)}
                aria-label="Voice language"
                className="rounded-lg border border-[#D4DDD8] bg-white px-2.5 py-1 text-xs font-semibold text-[#12211B]"
              >
                <option value="hi-IN">हिंदी (Hindi)</option>
                <option value="en-IN">English (IN)</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (voiceReplyEnabled) window.speechSynthesis?.cancel();
                  setVoiceReplyEnabled((v) => !v);
                }}
                title={voiceReplyEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  voiceReplyEnabled
                    ? 'border-[#B7E4C7] bg-[#EEF9F0] text-[#1B4332]'
                    : 'border-[#D4DDD8] bg-white text-[#61736B]'
                }`}
              >
                {voiceReplyEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                {voiceReplyEnabled ? 'Voice ON' : 'Voice OFF'}
              </button>
              <Badge tone="emerald" dot>Backend Linked</Badge>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="w-12 h-12 rounded-2xl bg-[#EEF9F0] border border-[#D8F3DC] text-[#1B4332] flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-[#12211B]">Ask Pramsathi AI a question</p>
                <p className="text-xs text-[#61736B] mt-1 max-w-md">
                  Every reply comes directly from the backend AI service using live campus metrics. Select one of the quick admin prompts below or type your own.
                </p>
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role !== 'user' && (
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${m.isError ? 'bg-rose-100 text-rose-700' : 'bg-[#EEF9F0] text-[#1B4332]'}`}>
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div className="max-w-[80%] space-y-1">
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#1B4332] text-white rounded-br-sm'
                        : m.isError
                        ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-sm'
                        : 'bg-[#F5F7F6] text-[#12211B] border border-[#E3E8E5] rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                  {m.source && (
                    <div className="pl-1 flex items-center gap-2">
                      <EngineBadge source={m.source} />
                      {m.role === 'assistant' && !m.isError && (
                        <button
                          type="button"
                          onClick={() => speakReply(m.text)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B4332] hover:underline"
                        >
                          <Volume2 className="w-3 h-3" /> Listen
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-[#2D6A4F] text-white flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex gap-3 items-center text-xs text-[#61736B]">
                <div className="w-8 h-8 rounded-full bg-[#EEF9F0] text-[#1B4332] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                Waiting for backend AI reply...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Exact 3 Suggested Admin Questions */}
          <div className="px-5 py-2.5 border-t border-[#EDF1EF] bg-[#FAFBFB] flex gap-2 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="shrink-0 px-3 py-1.5 rounded-full border border-[#D4DDD8] bg-white text-[11.5px] font-medium text-[#2E4038] hover:border-[#2D6A4F] hover:bg-[#EEF9F0] transition-colors disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[#E3E8E5] bg-white flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={toggleVoiceListening}
              disabled={sending}
              title={listening ? 'Stop listening' : 'Speak in Hindi or English'}
              className={`shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-xl border transition-all ${
                listening
                  ? 'border-rose-400 bg-rose-600 text-white animate-pulse'
                  : 'border-[#D4DDD8] bg-[#F8FAF9] text-[#1B4332] hover:bg-[#EEF9F0] hover:border-[#2D6A4F]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening... बोलिए या English में पूछें...' : 'Ask or speak in Hindi / English about electricity, water, waste...'}
              aria-label="Ask AI Chatbot"
              className="flex-1 rounded-xl border border-[#D4DDD8] px-4 py-2.5 text-sm text-[#12211B] focus:outline-none focus:ring-2 focus:ring-[#2D6A4F]/25 focus:border-[#2D6A4F]"
            />
            <button type="submit" disabled={sending || !input.trim()} className={primaryBtnClass}>
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </Card>
      )}

      {/* 5. COMBINED RESOURCE ANALYSIS */}
      {tab === 'combined' && (
        loadingCombined ? (
          <Card><LoadingState label="Loading combined electricity, water & waste analysis..." /></Card>
        ) : combinedError ? (
          <ApiErrorState
            title="Could not load Combined Resource Analysis"
            error={combinedError}
            onRetry={fetchCombined}
          />
        ) : (
          <div className="space-y-5">
            {/* Next-Month Forecasts (only when returned by backend) */}
            {combinedAnalysis?.forecast_next_month && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#54675F]">
                      <Zap className="w-4 h-4 text-amber-600" /> Electricity Forecast
                    </span>
                    <EngineBadge source={combinedAnalysis.source} />
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-[#12211B]">
                    {formatNumber(combinedAnalysis.forecast_next_month.electricity_kwh_projected, 1)}{' '}
                    <span className="text-sm font-medium text-[#61736B]">kWh</span>
                  </p>
                  <p className="text-[11px] text-[#1B4332] font-semibold mt-1 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Next-month projection
                  </p>
                </Card>

                <Card>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#54675F] mb-2">
                    <Droplets className="w-4 h-4 text-sky-600" /> Water Forecast
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-[#12211B]">
                    {formatNumber(combinedAnalysis.forecast_next_month.water_liters_projected, 1)}{' '}
                    <span className="text-sm font-medium text-[#61736B]">L</span>
                  </p>
                  <p className="text-[11px] text-[#1B4332] font-semibold mt-1 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Next-month projection
                  </p>
                </Card>

                <Card>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#54675F] mb-2">
                    <Recycle className="w-4 h-4 text-[#2D6A4F]" /> Recycling Target
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-[#1B4332]">
                    {formatNumber(combinedAnalysis.forecast_next_month.waste_recycling_rate_target_pct, 1)}
                    <span className="text-sm font-medium text-[#61736B]">%</span>
                  </p>
                  <p className="text-[11px] text-[#54675F] font-medium mt-1">
                    Next-month diversion target
                  </p>
                </Card>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <ChartCard
                className="lg:col-span-2"
                title="Combined Electricity, Water & Waste by Department"
                subtitle="Live backend telemetry (Electricity kWh, Water ÷10 L, Waste kg)"
                icon={Layers}
                iconTone="emerald"
                height={290}
                isEmpty={combinedByDept.length === 0}
                emptyTitle="No combined telemetry available"
                emptyDescription="Add electricity, water & waste records in the backend to view trends."
              >
                <BarChart data={combinedByDept} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EBF1EE" vertical={false} />
                  <XAxis dataKey="dept" tick={{ fill: '#4B5D55', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#E3E8E5' }} tickLine={false} />
                  <YAxis tick={{ fill: '#61736B', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #DCE4DF', fontSize: 12 }}
                    formatter={(v, name) =>
                      name === 'Water (÷10 L)'
                        ? [`${formatNumber(v * 10)} L`, 'Water']
                        : name === 'Waste (kg)'
                        ? [`${formatNumber(v, 1)} kg`, 'Waste']
                        : [`${formatNumber(v, 1)} kWh`, 'Electricity']
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="electricity" name="Electricity (kWh)" fill="#D97706" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="waterScaled" name="Water (÷10 L)" fill="#0284C7" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="waste" name="Waste (kg)" fill="#1B4332" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ChartCard>

              <Card>
                <CardHeader
                  title="Unusual Usage Alerts"
                  subtitle="Flagged by GET /api/ai/analysis"
                  icon={AlertTriangle}
                  iconTone="rose"
                />
                {combinedAnalysis?.unusual_consumption?.length > 0 ? (
                  <div className="space-y-3">
                    {combinedAnalysis.unusual_consumption.map((u, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border p-3.5 ${
                          u.type === 'water'
                            ? 'bg-rose-50/70 border-rose-200'
                            : 'bg-amber-50/70 border-amber-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-bold text-[#12211B]">{u.location}</span>
                          <Badge tone={u.type === 'water' ? 'rose' : 'amber'} className="capitalize">
                            {u.type}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#4B5D55]">{u.detail}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#61736B]">No unusual usage alerts reported by backend.</p>
                )}
              </Card>
            </div>
          </div>
        )
      )}
    </div>
  );
}
