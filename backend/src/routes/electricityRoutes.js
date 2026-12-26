import { Router } from 'express';
import { listElectricity, addElectricity } from '../controllers/electricityController.js';

const router = Router();
router.get('/', listElectricity);
router.post('/', addElectricity);

export default router;
