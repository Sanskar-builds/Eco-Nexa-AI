import { useEffect, useState, useRef } from 'react';
import {
  Sparkles,
  FileText,
  MessageSquare,
  AlertTriangle,
  TrendingDown,
  Lightbulb,
  Send,
  Printer,
  Bot,
  User,
  Zap,
  Droplets,
  Recycle,
  RefreshCw,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useCampus } from '../context/CampusContext.jsx';
import { formatNumber, MONTHS_OPTIONS } from '../lib/format.js';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { LoadingState, primaryBtnClass, secondaryBtnClass } from '../components/ui/EmptyState.jsx';

const TABS = [
  { id: 'analysis', label: 'Anomaly Analysis', icon: Sparkles },
  { id: 'report', label: 'Monthly Report', icon: FileText },
  { id: 'chat', label: 'Eco AI Chatbot', icon: MessageSquare },
];

const QUICK_PROMPTS = [
  'Which block needs urgent water attention?',
  'Give me a summary of current campus resource usage.',
  'How can we reduce electricity spikes in Lab-101?',
  'What is our recycling rate right now?',
];

export function AiPage() {
  const { refreshTick, pushToast } = useCampus();
  const [tab, setTab] = useState('analysis');

  // Analysis state
  const [analysis, setAnalysis] = useState(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(true);

  // Report state
  const [month, setMonth] = useState('2026-12');
  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  // Chat state
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      source: 'system',
      text: 'Hello! I am Eco-Nexa AI. Ask me about electricity spikes, water tank leakages, waste recycling rates, or sustainability tips for your campus.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);

  const loadAnalysis = () => {
    setLoadingAnalysis(true);
    api
      .getAiAnalysis()
      .then((res) => setAnalysis(res.data))
      .catch((err) => pushToast('AI Analysis Error', err.message, 'danger'))
      .finally(() => setLoadingAnalysis(false));
  };

  const loadReport = (selectedMonth) => {
    setLoadingReport(true);
    api
      .getMonthlyReport(selectedMonth)
      .then((res) => setReport(res.data))
      .catch((err) => pushToast('Report Error', err.message, 'danger'))
      .finally(() => setLoadingReport(false));
  };

  useEffect(() => {
    loadAnalysis();
  }, [refreshTick]);

  useEffect(() => {
    if (tab === 'report') {
      loadReport(month);
    }
  }, [tab, month]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendMessage(text) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const res = await api.chatAi(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', source: res.source, text: res.reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', source: 'error', text: `Could not reach AI: ${err.message}` },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex p-1 rounded-2xl bg-white border border-[#E2EBE6] shadow-xs">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1B4332] text-white shadow-sm'
                    : 'text-[#4B5D55] hover:text-[#1B4332] hover:bg-[#EEF9F0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === 'analysis' && (
          <button type="button" onClick={loadAnalysis} className={secondaryBtnClass}>
            <RefreshCw className="w-3.5 h-3.5" />
            Re-run Analysis
          </button>
        )}

        {tab === 'report' && (
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="rounded-xl border border-[#D4E0DA] bg-white px-3 py-2 text-xs font-semibold text-[#0F241C]"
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
          </div>
        )}
      </div>

      {/* TAB 1: Analysis */}
      {tab === 'analysis' && (
        loadingAnalysis ? (
          <Card><LoadingState label="Running Eco-Nexa AI diagnostics..." /></Card>
        ) : analysis ? (
          <div className="space-y-5">
            <div className="rounded-2xl bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] p-6 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <Badge tone="emerald" className="!bg-emerald-400/20 !text-emerald-200 !border-emerald-300/30 mb-2">
                  Engine: {analysis.source === 'gemini-ai' ? 'Gemini AI Live' : 'Smart Rule-Based Fallback'}
                </Badge>
                <h2 className="text-xl font-bold tracking-tight">Live Sustainability Diagnostics</h2>
                <p className="text-sm text-emerald-100/75 mt-1 max-w-2xl">
                  {analysis.summary ||
                    `Top performing department is ${analysis.top_department || 'ECE'}. There are ${
                      analysis.pending_complaints_count ?? 0
                    } open maintenance complaints requiring follow-up.`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                  <p className="text-[10.5px] text-emerald-200/75 uppercase font-semibold">Open Issues</p>
                  <p className="text-2xl font-extrabold tabular-nums">{analysis.pending_complaints_count ?? 0}</p>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-center">
                  <p className="text-[10.5px] text-emerald-200/75 uppercase font-semibold">Leader</p>
                  <p className="text-lg font-extrabold truncate max-w-[120px]">
                    {analysis.top_department?.split(' ')[0] || 'ECE'}
                  </p>
                </div>
              </div>
            </div>

            {/* Forecast */}
            {analysis.forecast_next_month && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Card>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-[#5B7469]">Next Month Electricity Forecast</p>
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-[#0F241C]">
                    {formatNumber(analysis.forecast_next_month.electricity_kwh_projected, 1)}{' '}
                    <span className="text-sm font-medium text-[#647D72]">kWh</span>
                  </p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Projected -8% with interventions
                  </p>
                </Card>

                <Card>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                      <Droplets className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-[#5B7469]">Next Month Water Forecast</p>
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-[#0F241C]">
                    {formatNumber(analysis.forecast_next_month.water_liters_projected, 1)}{' '}
                    <span className="text-sm font-medium text-[#647D72]">L</span>
                  </p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1 inline-flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Projected -12% after leak fixes
                  </p>
                </Card>

                <Card>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Recycle className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-semibold text-[#5B7469]">Recycling Rate Target</p>
                  </div>
                  <p className="text-2xl font-bold tabular-nums text-[#0F241C]">
                    {formatNumber(analysis.forecast_next_month.waste_recycling_rate_target_pct, 1)}
                    <span className="text-sm font-medium text-[#647D72]">%</span>
                  </p>
                  <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                    Target improvement next month
                  </p>
                </Card>
              </div>
            )}

            {/* Unusual Consumption + Recommendations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card>
                <CardHeader
                  title="Unusual Consumption Detected"
                  subtitle="Anomalies flagged by Eco-Nexa AI"
                  icon={AlertTriangle}
                  iconTone="rose"
                />
                {analysis.unusual_consumption?.length > 0 ? (
                  <div className="space-y-3">
                    {analysis.unusual_consumption.map((u, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border p-3.5 ${
                          u.type === 'water'
                            ? 'bg-rose-50/70 border-rose-200'
                            : 'bg-amber-50/70 border-amber-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-sm font-bold text-[#0F241C]">{u.location}</span>
                          <Badge tone={u.type === 'water' ? 'rose' : 'amber'} className="capitalize">
                            {u.type}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#4A6358]">{u.detail}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[#647D72]">No unusual consumption detected.</p>
                )}
              </Card>

              <Card>
                <CardHeader
                  title="Recommended Actions"
                  subtitle="Prioritized steps to lower campus waste"
                  icon={Lightbulb}
                  iconTone="emerald"
                />
                <ul className="space-y-2.5">
                  {(analysis.recommendations || []).map((rec, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-xl bg-[#F6FAF8] border border-[#E4EDE8] p-3.5 text-[13px] text-[#1D362C]"
                    >
                      <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        ) : null
      )}

      {/* TAB 2: Monthly Report */}
      {tab === 'report' && (
        loadingReport ? (
          <Card><LoadingState label="Generating monthly sustainability report..." /></Card>
        ) : report ? (
          <Card className="print-full max-w-4xl mx-auto p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2EBE6] pb-5">
              <div>
                <Badge tone="violet" className="mb-2">
                  {report.source === 'gemini-ai' ? 'Generated by Gemini AI' : 'Executive Snapshot'}
                </Badge>
                <h2 className="text-2xl font-extrabold text-[#0F241C] tracking-tight">
                  {report.title || `Sustainability Report — ${month}`}
                </h2>
                <p className="text-xs text-[#647D72] mt-1">Reporting period: {report.month || month}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-emerald-700">Eco-Nexa AI</p>
                <p className="text-[11px] text-[#7A9186]">Smart Campus Audit</p>
              </div>
            </div>

            {report.executive_summary && (
              <p className="text-sm text-[#2E483E] leading-relaxed">{report.executive_summary}</p>
            )}

            {report.comparison && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#647D72] mb-3">
                  Resource Summary
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-[#F8FBFA] border border-[#E4EDE8] p-3.5">
                    <p className="text-[11px] text-[#647D72]">Electricity</p>
                    <p className="text-lg font-bold tabular-nums text-[#0F241C]">
                      {formatNumber(report.comparison.electricity_kwh ?? report.comparison.electricity?.total_kwh)} kWh
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FBFA] border border-[#E4EDE8] p-3.5">
                    <p className="text-[11px] text-[#647D72]">Water Consumed</p>
                    <p className="text-lg font-bold tabular-nums text-[#0F241C]">
                      {formatNumber(report.comparison.water_liters ?? report.comparison.water?.total_liters_consumed)} L
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FBFA] border border-[#E4EDE8] p-3.5">
                    <p className="text-[11px] text-[#647D72]">Recycling Rate</p>
                    <p className="text-lg font-bold tabular-nums text-emerald-700">
                      {formatNumber(report.comparison.recycling_rate_pct ?? report.comparison.waste?.recycling_rate_pct, 1)}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-xl bg-rose-50/50 border border-rose-200/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 mb-2.5">
                  Key Problem Areas
                </h3>
                <ul className="space-y-1.5 text-sm text-rose-950/90 list-disc list-inside">
                  {(report.problem_areas || []).map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2.5">
                  Recommended Actions
                </h3>
                <ul className="space-y-1.5 text-sm text-emerald-950/90 list-disc list-inside">
                  {(report.recommended_actions || []).map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            {report.top_performer && (
              <div className="rounded-xl bg-[#1B4332] text-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-emerald-300 tracking-wide">
                    Top Green Performer
                  </p>
                  <p className="text-base font-bold mt-0.5">
                    {report.top_performer.department_name} ({report.top_performer.class_or_room})
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-extrabold text-emerald-300 tabular-nums">
                    {report.top_performer.total_eco_score}
                  </p>
                  <p className="text-[11px] text-emerald-100/70">{report.top_performer.badge}</p>
                </div>
              </div>
            )}
          </Card>
        ) : null
      )}

      {/* TAB 3: Chatbot */}
      {tab === 'chat' && (
        <Card className="p-0 overflow-hidden flex flex-col h-[580px] max-w-4xl mx-auto">
          <div className="px-5 py-4 border-b border-[#EDF2EF] flex items-center justify-between bg-[#F9FCFA]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F241C]">Eco-Nexa AI Assistant</h3>
                <p className="text-[11.5px] text-[#647D72]">Connected to live campus telemetry</p>
              </div>
            </div>
            <Badge tone="emerald" dot>Online</Badge>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role !== 'user' && (
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1B4332] text-white rounded-br-sm'
                      : 'bg-[#F5F7F6] text-[#12211B] border border-[#E3E8E5] rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
                {m.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-[#0C1F18] text-white flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="flex gap-3 items-center text-xs text-[#647D72]">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                Analyzing live campus data...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick prompts */}
          <div className="px-5 py-2.5 border-t border-[#EDF2EF] bg-[#FAFDFB] flex gap-2 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="shrink-0 px-3 py-1.5 rounded-full border border-[#D4E0DA] bg-white text-[11.5px] font-medium text-[#2E483E] hover:border-emerald-400 hover:bg-emerald-50 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-[#E2EBE6] bg-white flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about campus electricity, water leaks, waste, or eco tips..."
              className="flex-1 rounded-xl border border-[#D4E0DA] px-4 py-2.5 text-sm text-[#0F241C] focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
            />
            <button type="submit" disabled={sending || !input.trim()} className={primaryBtnClass}>
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </Card>
      )}
    </div>
  );
}
