import { Router } from 'express';
import {
  getAiAnalysis,
  getMonthlyReport,
  postAiChat,
  postWasteAnalysis,
  exportReport,
  getWeeklyReportHandler,
  refreshWeeklyReportHandler,
  getFullCorporateReport,
} from '../controllers/aiController.js';

const router = Router();
router.get('/analysis', getAiAnalysis);
router.post('/suggestions', getAiAnalysis);
router.get('/suggestions', getAiAnalysis);
router.get('/report', getMonthlyReport);
router.get('/report/monthly', getMonthlyReport);
router.get('/report/weekly', getWeeklyReportHandler);
router.post('/report/weekly/refresh', refreshWeeklyReportHandler);
router.get('/report/full', getFullCorporateReport);
router.get('/report/export', exportReport);
router.post('/chat', postAiChat);
router.post('/waste-analysis', postWasteAnalysis);

export default router;
