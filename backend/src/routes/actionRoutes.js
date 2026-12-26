import { Router } from 'express';
import {
  getComplaints,
  submitComplaint,
  assignAction,
  changeActionStatus,
  listActionHistory,
} from '../controllers/actionController.js';

const router = Router();
router.get('/complaints', getComplaints);
router.post('/complaints', submitComplaint);
router.patch('/complaints/:id/assign', assignAction);
router.patch('/complaints/:id/status', changeActionStatus);
router.get('/history', listActionHistory);

export default router;
