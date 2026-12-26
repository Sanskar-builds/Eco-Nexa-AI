import { Router } from 'express';
import { getAiAnalysis, getMonthlyReport, postAiChat, postWasteAnalysis } from '../controllers/aiController.js';

const router = Router();
router.get('/analysis', getAiAnalysis);
router.post('/suggestions', getAiAnalysis);
router.get('/suggestions', getAiAnalysis);
router.get('/report', getMonthlyReport);
router.get('/report/monthly', getMonthlyReport);
router.post('/chat', postAiChat);
router.post('/waste-analysis', postWasteAnalysis);

export default router;
