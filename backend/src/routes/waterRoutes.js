import { Router } from 'express';
import { listWater, listWaterLeakages, listWaterTanks, addWater } from '../controllers/waterController.js';

const router = Router();
router.get('/', listWater);
router.get('/leakages', listWaterLeakages);
router.get('/tanks', listWaterTanks);
router.post('/', addWater);

export default router;
