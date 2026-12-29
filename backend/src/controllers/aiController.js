import {
  runAiAnalysis,
  generateMonthlyReport,
  chatWithEcoAi,
  runWasteAnalysis,
  getWeeklyReport,
  refreshWeeklyReport,
  getAiQuotaStatus,
} from '../services/aiService.js';
import { buildFullCorporateReport, renderCorporateReportHtml } from '../services/fullReportService.js';
import { getCampusOverview } from '../services/trackingService.js';
import { getLeaderboard } from '../services/rankingService.js';
import { listComplaints } from '../services/actionService.js';

function shouldForceRefresh(req) {
  return req.query?.forceRefresh === 'true' || req.body?.forceRefresh === true;
}

export async function getAiAnalysis(req, res) {
  try {
    const data = await runAiAnalysis({ forceRefresh: shouldForceRefresh(req) });
    res.json({ success: true, data, quota: getAiQuotaStatus() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getMonthlyReport(req, res) {
  try {
    const month = req.query.month || '2026-12';
    const data = await generateMonthlyReport(month, { forceRefresh: shouldForceRefresh(req) });
    res.json({ success: true, data, quota: getAiQuotaStatus() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function postAiChat(req, res) {
  try {
    const { message, language, source } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'message is required' });
    }
    const data = await chatWithEcoAi(message, language, source);
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function postWasteAnalysis(req, res) {
  try {
    const { forceRefresh: bodyForce, ...payload } = req.body || {};
    const forceRefresh = req.query?.forceRefresh === 'true' || bodyForce === true;
    const data = await runWasteAnalysis(payload, { forceRefresh });
    res.json({ success: true, data, quota: getAiQuotaStatus() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function exportReport(req, res) {
  try {
    const month = req.query.month || '2026-12';
    const format = (req.query.format || 'csv').toLowerCase();
    const [overview, leaderboard, complaints] = await Promise.all([
      getCampusOverview(),
      getLeaderboard({ month }),
      listComplaints(),
    ]);

    if (format === 'json') {
      res.setHeader('Content-Disposition', `attachment; filename="ecocampus-report-${month}.json"`);
      return res.json({ success: true, month, overview, leaderboard, complaints });
    }

    const lines = [
      'Section,Metric/Item,Value,Details',
      `Electricity,Total Consumption (kWh),${overview.electricity.total_kwh},Unusual Alerts: ${overview.electricity.unusual_alerts_count}`,
      `Water,Total Consumed (Liters),${overview.water.total_liters_consumed},Wasted: ${overview.water.total_liters_wasted} L | Leakages: ${overview.water.leakage_alerts_count}`,
      `Waste,Wet / Dry (kg),${overview.waste.total_wet_kg} / ${overview.waste.total_dry_kg},Recycling Rate: ${overview.waste.recycling_rate_pct}%`,
      '',
      'Rank,Department,Eco Score,Badge',
      ...leaderboard.map((r) => `${r.rank},"${r.department_name}",${r.total_eco_score},"${r.badge}"`),
      '',
      'Complaint ID,Title,Location,Status',
      ...complaints.map((c) => `${c.id},"${c.title.replace(/"/g, '""')}","${c.location}",${c.status}`),
    ];

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="ecocampus-report-${month}.csv"`);
    return res.send(lines.join('\n'));
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getWeeklyReportHandler(_req, res) {
  try {
    const data = await getWeeklyReport();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function refreshWeeklyReportHandler(req, res) {
  try {
    const io = req.app.get('io');
    const forceRefresh = req.query?.forceRefresh !== 'false';
    const data = await refreshWeeklyReport('manual', io, { forceRefresh });
    res.json({ success: true, message: 'Weekly report manually updated', data, quota: getAiQuotaStatus() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getFullCorporateReport(req, res) {
  try {
    const month = req.query.month || '2026-12';
    const format = (req.query.format || 'json').toLowerCase();
    const autoprint = req.query.autoprint === '1';
    const report = await buildFullCorporateReport(month);
    if (format === 'html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(renderCorporateReportHtml(report, { autoprint }));
    }
    res.json({ success: true, data: report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
