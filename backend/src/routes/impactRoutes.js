import { Router } from 'express';
import { getImpactRecords, previewImpact, createImpact, verifyImpact } from '../controllers/impactController.js';

const router = Router();
router.get('/', getImpactRecords);
router.get('/summary', getImpactRecords);
router.post('/calculate', previewImpact);
router.post('/', createImpact);
router.patch('/:id/verify', verifyImpact);
router.put('/:id/verify', verifyImpact);

export default router;
