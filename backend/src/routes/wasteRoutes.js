import { Router } from 'express';
import { listWaste, addWaste } from '../controllers/wasteController.js';

const router = Router();
router.get('/', listWaste);
router.post('/', addWaste);

export default router;
