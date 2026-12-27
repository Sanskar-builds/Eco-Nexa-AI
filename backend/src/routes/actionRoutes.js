import { Router } from 'express';
import {
  getComplaints,
  submitComplaint,
  assignAction,
  changeActionStatus,
  listActionHistory,
  getQrRoomTemplate,
  submitQrComplaint,
  triggerWhatsAppAlert,
  listWhatsAppAlerts,
  triggerDemoIncident,
} from '../controllers/actionController.js';

const router = Router();
router.get('/', getComplaints);
router.get('/complaints', getComplaints);
router.post('/complaint', submitComplaint);
router.post('/complaints', submitComplaint);

router.put('/:id/assign', assignAction);
router.patch('/:id/assign', assignAction);
router.put('/complaints/:id/assign', assignAction);
router.patch('/complaints/:id/assign', assignAction);

router.put('/:id/status', changeActionStatus);
router.patch('/:id/status', changeActionStatus);
router.put('/complaints/:id/status', changeActionStatus);
router.patch('/complaints/:id/status', changeActionStatus);

router.get('/history', listActionHistory);
router.get('/qr/:room', getQrRoomTemplate);
router.post('/qr/:room', submitQrComplaint);
router.post('/whatsapp-alert', triggerWhatsAppAlert);
router.get('/whatsapp-logs', listWhatsAppAlerts);
router.post('/demo-incident', triggerDemoIncident);

export default router;
