import { Router } from 'express';
import { listElectricity, listUnusualElectricity, addElectricity } from '../controllers/electricityController.js';

const router = Router();
router.get('/', listElectricity);
router.get('/unusual', listUnusualElectricity);
router.post('/', addElectricity);

export default router;
