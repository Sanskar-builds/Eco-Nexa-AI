import { Router } from 'express';
import {
  listRankings,
  listDepartmentRankings,
  listClassRankings,
  listRewards,
  submitRanking,
} from '../controllers/rankingController.js';

const router = Router();
router.get('/', listRankings);
router.get('/leaderboard', listRankings);
router.get('/departments', listDepartmentRankings);
router.get('/classes', listClassRankings);
router.get('/rewards', listRewards);
router.post('/', submitRanking);

export default router;
