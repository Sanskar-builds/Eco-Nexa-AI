import { runAiAnalysis, generateMonthlyReport, chatWithEcoAi, runWasteAnalysis } from '../services/aiService.js';

export async function getAiAnalysis(_req, res) {
  try {
    const data = await runAiAnalysis();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getMonthlyReport(req, res) {
  try {
    const month = req.query.month || '2026-12';
    const data = await generateMonthlyReport(month);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function postAiChat(req, res) {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'message is required' });
    }
    const data = await chatWithEcoAi(message);
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function postWasteAnalysis(req, res) {
  try {
    const data = await runWasteAnalysis(req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
}
