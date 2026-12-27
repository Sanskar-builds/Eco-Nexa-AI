import { useMemo, useState } from 'react';
import {
  Download,
  FileDown,
  FileText,
  Printer,
  RefreshCw,
  Sparkles,
  Zap,
  Droplets,
  Recycle,
  TrendingUp,
  TrendingDown,
  Building2,
  AlertTriangle,
  CheckCircle2,
  Radio,
  FlaskConical,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { api } from '../../lib/api.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { formatNumber } from '../../lib/format.js';
import { Card } from '../ui/Card.jsx';
import { Badge } from '../ui/Badge.jsx';
import {
  LoadingState,
  EmptyState,
  primaryBtnClass,
  secondaryBtnClass,
} from '../ui/EmptyState.jsx';
import { EngineBadge, AiApiErrorState } from './AiShared.jsx';
import { SeriesFilterBar, resolveSingleSelection } from '../ui/SeriesFilterBar.jsx';
import { cn } from '../../lib/utils.js';

const MONTH_OPTIONS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const YEAR_OPTIONS = ['2024', '2025', '2026', '2027'];

function ActualPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#211A35] border border-[#A78BFA] px-2 py-0.5 text-[9.5px] font-bold text-[#7C3AED] whitespace-nowrap">
      <Radio className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      ACTUAL
    </span>
  );
}

function AiPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-300 px-2 py-0.5 text-[9.5px] font-bold text-amber-800 whitespace-nowrap">
      <FlaskConical className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      AI ESTIMATE
    </span>
  );
}

export function AiMonthlyReportPanel({
  month,
  onMonthChange,
  report,
  loading,
  error,
  onGenerate,
  electricityRows = [],
  waterRows = [],
  wasteRows = [],
  weeklyReport,
  loadingWeekly = false,
  onRefreshWeekly,
  onDownloadPdfToast,
}) {
  const { isDark } = useTheme();
  const [selectedDeptMetric, setSelectedDeptMetric] = useState('electricity');
  const [selectedYear, selectedMonth] = String(month || '2026-12').split('-');
  const csvUrl = api.exportReportCsvUrl(month);

  const monthLabel =
    MONTH_OPTIONS.find((m) => m.value === selectedMonth)?.label || selectedMonth;

  // Actual department-wise comparison aggregated from live backend rows
  const deptComparison = useMemo(() => {
    const map = new Map();
    const ensure = (code) => {
      if (!map.has(code)) {
        map.set(code, { dept: code, electricity: 0, waterScaled: 0, waste: 0 });
      }
      return map.get(code);
    };
    electricityRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.electricity = +(e.electricity + Number(r.kwh_used || 0)).toFixed(1);
    });
    waterRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waterScaled = Math.round(e.waterScaled + Number(r.liters_consumed || 0) / 10);
    });
    wasteRows.forEach((r) => {
      const e = ensure(r.department_code || `Dept-${r.department_id}`);
      e.waste = +(
        e.waste +
        Number(r.wet_waste_kg || 0) +
        Number(r.dry_waste_kg || 0)
      ).toFixed(1);
    });
    return Array.from(map.values());
  }, [electricityRows, waterRows, wasteRows]);

  // Actual resource metrics for increase/decrease vs baseline analysis
  const actualStats = useMemo(() => {
    const totalElec = electricityRows.reduce((s, r) => s + Number(r.kwh_used || 0), 0);
    const baselineElec = electricityRows.reduce((s, r) => s + Number(r.baseline_kwh || 0), 0);
    const elecAlerts = electricityRows.filter((r) => r.is_unusual).length;

    const totalWater = waterRows.reduce((s, r) => s + Number(r.liters_consumed || 0), 0);
    const wastedWater = waterRows.reduce((s, r) => s + Number(r.liters_wasted || 0), 0);
    const leakAlerts = waterRows.filter((r) => r.leakage_detected).length;

    const wetWaste = wasteRows.reduce((s, r) => s + Number(r.wet_waste_kg || 0), 0);
    const dryWaste = wasteRows.reduce((s, r) => s + Number(r.dry_waste_kg || 0), 0);
    const recWaste = wasteRows.reduce((s, r) => s + Number(r.recyclable_kg || 0), 0);
    const totalWaste = wetWaste + dryWaste;
    const recyclingRate = totalWaste > 0 ? (recWaste / totalWaste) * 100 : 0;

    const elecDeltaPct = baselineElec > 0 ? ((totalElec - baselineElec) / baselineElec) * 100 : null;
    const waterWastagePct = totalWater > 0 ? (wastedWater / totalWater) * 100 : 0;

    return {
      totalElec,
      baselineElec,
      elecAlerts,
      elecDeltaPct,
      totalWater,
      wastedWater,
      leakAlerts,
      waterWastagePct,
      wetWaste,
      dryWaste,
      recWaste,
      totalWaste,
      recyclingRate,
    };
  }, [electricityRows, waterRows, wasteRows]);

  const handleDownloadPdf = () => {
    const prevTitle = document.title;
    document.title = `Eco-Nexa-AI-Report-${month}`;
    onDownloadPdfToast?.();
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.title = prevTitle;
      }, 600);
    }, 80);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5 min-w-0 max-w-full">
      {/* Generator Controls Bar */}
      <Card padding="p-4" className="no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold text-[#7C3AED] inline-flex items-center gap-1.5">
              <FileText className="w-4 h-4" aria-hidden="true" />
              Report Period:
            </span>
            <select
              value={selectedMonth || '12'}
              onChange={(e) => onMonthChange?.(`${selectedYear || '2026'}-${e.target.value}`)}
              aria-label="Select report month"
              className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-semibold text-[#F8FAFC]"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            <select
              value={selectedYear || '2026'}
              onChange={(e) => onMonthChange?.(`${e.target.value}-${selectedMonth || '12'}`)}
              aria-label="Select report year"
              className="rounded-xl border border-[#34344A] bg-white px-3 py-2 text-xs font-semibold text-[#F8FAFC]"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onGenerate}
              disabled={loading}
              className={primaryBtnClass}
            >
              <Sparkles className={cn('w-4 h-4', loading && 'animate-pulse')} aria-hidden="true" />
              {loading ? 'Generating...' : 'Generate Report'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={csvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryBtnClass}
              title="Download CSV report from GET /api/ai/report/export"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </a>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!report}
              className={secondaryBtnClass}
              title="Opens print dialog configured for Save as PDF"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={!report}
              className={secondaryBtnClass}
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Report
            </button>
            <a
              href={`/api/ai/report/full?format=html&month=${encodeURIComponent(month)}`}
              target="_blank"
              rel="noreferrer"
              className={primaryBtnClass}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Full 11-Section Report
            </a>
          </div>
        </div>
      </Card>

      {/* Live Auto-Scheduled Weekly Summary Card (GET /api/ai/report/weekly) */}
      {(weeklyReport || loadingWeekly) && (
        <Card className="p-4 sm:p-5 border-[#A78BFA] bg-[#211A35]/45 space-y-2.5 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald" dot>Weekly Auto-Report</Badge>
              <span className="text-xs font-bold text-[#F8FAFC]">
                {weeklyReport?.title || 'Latest 7-Day Sustainability Digest'}
              </span>
            </div>
            {onRefreshWeekly && (
              <button
                type="button"
                onClick={onRefreshWeekly}
                disabled={loadingWeekly}
                className={secondaryBtnClass}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingWeekly ? 'animate-spin' : ''}`} />
                Refresh Weekly
              </button>
            )}
          </div>
          {weeklyReport?.summary || weeklyReport?.executive_summary ? (
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {weeklyReport.summary || weeklyReport.executive_summary}
            </p>
          ) : loadingWeekly ? (
            <p className="text-xs text-[#94A3B8]">Loading weekly digest from /api/ai/report/weekly...</p>
          ) : null}
        </Card>
      )}

      {/* Report Preview Canvas */}
      {loading ? (
        <Card>
          <LoadingState label={`Generating ${monthLabel} ${selectedYear} report via /api/ai/report/monthly...`} />
        </Card>
      ) : error ? (
        <AiApiErrorState
          title="Could not generate Monthly Report"
          error={error}
          onRetry={onGenerate}
        />
      ) : !report ? (
        <Card>
          <EmptyState
            icon={FileText}
            title="Ready to generate your monthly report"
            description="Choose a month & year above and click Generate Report to load the backend AI audit."
            action={
              <button type="button" onClick={onGenerate} className={primaryBtnClass}>
                <Sparkles className="w-4 h-4" />
                Generate Report
              </button>
            }
          />
        </Card>
      ) : (
        <Card className="print-full max-w-5xl mx-auto p-6 sm:p-8 space-y-6">
          {/* Executive Report Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#29293E] pb-5">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <EngineBadge source={report.source} />
                <ActualPill />
                <AiPill />
              </div>
              <h2 className="text-2xl font-extrabold text-[#F8FAFC] tracking-tight">
                {report.title || `Monthly Sustainability Report — ${monthLabel} ${selectedYear}`}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-1">
                Period: {monthLabel} {selectedYear} ({report.month || month}) · Actual metrics come from backend records; summaries &amp; recommendations come from the backend AI engine.
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-extrabold text-[#7C3AED]">Eco-Nexa AI</p>
              <p className="text-[11px] text-[#94A3B8]">Official Campus Audit</p>
            </div>
          </div>

          {/* AI Executive Summary */}
          {(report.executive_summary || report.report_markdown) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F8FAFC]">
                  Executive Summary
                </span>
                <AiPill />
              </div>
              {report.executive_summary && (
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{report.executive_summary}</p>
              )}
              {report.report_markdown && (
                <p className="text-xs text-[#E2E8F0] whitespace-pre-wrap leading-relaxed pt-1">
                  {report.report_markdown}
                </p>
              )}
            </div>
          )}

          {/* 3-Domain Actual Analysis: Electricity, Water, Waste (+ Increase/Decrease) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                Resource Analysis &amp; Usage Changes
              </h3>
              <ActualPill />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Electricity Analysis */}
              <div className="rounded-2xl border border-[#29293E] bg-[#151525] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Zap className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    Electricity Analysis
                  </span>
                  <ActualPill />
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-[#F8FAFC]">
                  {formatNumber(
                    report.comparison?.electricity_kwh ??
                      report.comparison?.electricity?.total_kwh ??
                      actualStats.totalElec
                  )}{' '}
                  <span className="text-xs font-medium text-[#94A3B8]">kWh</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {actualStats.elecDeltaPct !== null && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 font-bold tabular-nums',
                        actualStats.elecDeltaPct > 0 ? 'text-rose-700' : 'text-emerald-700'
                      )}
                    >
                      {actualStats.elecDeltaPct > 0 ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                      {actualStats.elecDeltaPct > 0 ? '+' : ''}
                      {actualStats.elecDeltaPct.toFixed(1)}% vs baseline
                    </span>
                  )}
                  <span className="text-[#94A3B8]">· {actualStats.elecAlerts} spike(s)</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] tabular-nums">
                  Baseline: {formatNumber(actualStats.baselineElec)} kWh
                </p>
              </div>

              {/* Water Analysis */}
              <div className="rounded-2xl border border-[#29293E] bg-[#151525] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Droplets className="w-4 h-4 text-sky-600" aria-hidden="true" />
                    Water Analysis
                  </span>
                  <ActualPill />
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-[#F8FAFC]">
                  {formatNumber(
                    report.comparison?.water_liters ??
                      report.comparison?.water?.total_liters_consumed ??
                      actualStats.totalWater
                  )}{' '}
                  <span className="text-xs font-medium text-[#94A3B8]">L</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-0.5 font-bold tabular-nums text-rose-700">
                    <TrendingUp className="w-3.5 h-3.5" />
                    {formatNumber(
                      report.comparison?.water_wasted_liters ??
                        report.comparison?.water?.total_liters_wasted ??
                        actualStats.wastedWater
                    )}{' '}
                    L wasted ({actualStats.waterWastagePct.toFixed(1)}%)
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8]">
                  Active leakage events: {actualStats.leakAlerts}
                </p>
              </div>

              {/* Waste Analysis */}
              <div className="rounded-2xl border border-[#29293E] bg-[#151525] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Recycle className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
                    Waste Analysis
                  </span>
                  <ActualPill />
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-[#F8FAFC]">
                  {formatNumber(actualStats.totalWaste, 1)}{' '}
                  <span className="text-xs font-medium text-[#94A3B8]">kg</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-0.5 font-bold tabular-nums text-emerald-700">
                    <TrendingDown className="w-3.5 h-3.5" />
                    {formatNumber(
                      report.comparison?.recycling_rate_pct ??
                        report.comparison?.waste?.recycling_rate_pct ??
                        actualStats.recyclingRate,
                      1
                    )}
                    % recycled
                  </span>
                  <span className="text-[#94A3B8]">({formatNumber(actualStats.recWaste, 1)} kg)</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] tabular-nums">
                  Wet: {formatNumber(actualStats.wetWaste, 1)} kg · Dry: {formatNumber(actualStats.dryWaste, 1)} kg
                </p>
              </div>
            </div>
          </div>

          {/* Department Comparison Chart */}
          {deptComparison.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">Department Comparison</h3>
                    <p className="text-[11px] text-[#94A3B8]">
                      Actual recorded usage — select one colour series at a time
                    </p>
                  </div>
                </div>
                <ActualPill />
              </div>
              <div className="w-full h-[250px]" data-chart-stage="illumination-ready">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptComparison} barGap={4} accessibilityLayer>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(130, 146, 158, 0.14)" vertical={false} />
                    <XAxis dataKey="dept" tick={{ fill: '#82929E', fontSize: 12, fontWeight: 600 }} axisLine={{ stroke: '#1B2933' }} tickLine={false} />
                    <YAxis tick={{ fill: '#82929E', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(0, 229, 255, 0.08)' }}
                      contentStyle={{ borderRadius: 12, border: '1px solid rgba(0, 229, 255, 0.35)', fontSize: 12 }}
                      formatter={(v, name) =>
                        name === 'Water (÷10 L)'
                          ? [`${formatNumber(v * 10)} L`, 'Water']
                          : name === 'Waste (kg)'
                          ? [`${formatNumber(v, 1)} kg`, 'Waste']
                          : [`${formatNumber(v, 1)} kWh`, 'Electricity']
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {selectedDeptMetric === 'electricity' && (
                      <Bar dataKey="electricity" name="Electricity (kWh)" fill="#20D6A0" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    )}
                    {selectedDeptMetric === 'waterScaled' && (
                      <Bar dataKey="waterScaled" name="Water (÷10 L)" fill="#FFB547" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    )}
                    {selectedDeptMetric === 'waste' && (
                      <Bar dataKey="waste" name="Waste (kg)" fill="#F472B6" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <SeriesFilterBar
                items={[
                  { id: 'electricity', label: 'Green · Electricity (kWh)', color: '#20D6A0' },
                  { id: 'waterScaled', label: 'Yellow · Water (÷10 L)', color: '#FFB547' },
                  { id: 'waste', label: 'Pink · Waste (kg)', color: '#F472B6' },
                ]}
                selectedId={selectedDeptMetric}
                onSelect={(id) => setSelectedDeptMetric(resolveSingleSelection(id, ['electricity', 'waterScaled', 'waste']))}
                ariaLabel="Select department comparison metric"
              />
            </div>
          )}

          {/* Usage Increases (Problem Areas) vs AI Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  Usage Increases / Problem Areas
                </h3>
                <AiPill />
              </div>
              {(report.problem_areas || []).length > 0 ? (
                <ul className="space-y-1.5 text-sm text-rose-950/90 list-disc list-inside">
                  {report.problem_areas.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#94A3B8]">No problem areas reported by backend.</p>
              )}
            </div>

            <div className="rounded-2xl bg-[#211A35] border border-[#A78BFA] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#7C3AED] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  AI Recommendations
                </h3>
                <AiPill />
              </div>
              {(report.recommended_actions || []).length > 0 ? (
                <ul className="space-y-1.5 text-sm text-[#F8FAFC] list-disc list-inside">
                  {report.recommended_actions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#94A3B8]">No recommendations returned by backend.</p>
              )}
            </div>
          </div>

          {/* Top Green Performer Spotlight */}
          {report.top_performer && (
            <div className="rounded-2xl bg-[#7C3AED] text-white p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#C4B5FD] tracking-wide">
                  Top Green Performer (Actual Leaderboard)
                </p>
                <p className="text-base font-bold mt-0.5">
                  {report.top_performer.department_name} ({report.top_performer.class_or_room})
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-extrabold text-[#2E1F4D] tabular-nums">
                  {report.top_performer.total_eco_score}
                </p>
                <p className="text-[11px] text-[#2E1F4D]/75">{report.top_performer.badge}</p>
              </div>
            </div>
          )}

          {/* Print Disclaimer Footer */}
          <div className="pt-3 border-t border-[#25253A] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#94A3B8]">
            <span>Generated by Eco-Nexa AI · Source API: GET /api/ai/report/monthly?month={month}</span>
            <span>ACTUAL = measured backend readings · AI ESTIMATE = backend AI generated narrative &amp; advice</span>
          </div>
        </Card>
      )}
    </div>
  );
}
