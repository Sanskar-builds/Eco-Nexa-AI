import { Router } from 'express';
import { listWater, addWater } from '../controllers/waterController.js';

const router = Router();
router.get('/', listWater);
router.post('/', addWater);

export default router;
