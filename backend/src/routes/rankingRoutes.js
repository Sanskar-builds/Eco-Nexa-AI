import { Router } from 'express';
import { listRankings, submitRanking } from '../controllers/rankingController.js';

const router = Router();
router.get('/leaderboard', listRankings);
router.post('/', submitRanking);

export default router;
