import { Router } from 'express';
import {
  listElectricity,
  listUnusualElectricity,
  listApplianceStatus,
  addElectricity,
  checkClassroomReadings,
  listSchedules,
  createSchedule,
  listClassroomAlerts,
} from '../controllers/electricityController.js';

const router = Router();
router.get('/', listElectricity);
router.get('/unusual', listUnusualElectricity);
router.get('/appliances', listApplianceStatus);
router.get('/schedules', listSchedules);
router.post('/schedules', createSchedule);
router.post('/classroom-check', checkClassroomReadings);
router.get('/classroom-alerts', listClassroomAlerts);
router.post('/', addElectricity);

export default router;
