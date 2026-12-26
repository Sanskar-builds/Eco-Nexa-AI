import { Router } from 'express';
import { getAiAnalysis, getMonthlyReport, postAiChat } from '../controllers/aiController.js';

const router = Router();
router.get('/analysis', getAiAnalysis);
router.get('/report', getMonthlyReport);
router.post('/chat', postAiChat);

export default router;
