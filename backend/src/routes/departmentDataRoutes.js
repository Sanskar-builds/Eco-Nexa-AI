import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import {
  createDepartmentRecord,
  getDepartmentDashboard,
  listDepartmentRecords,
  updateDepartmentRecord,
} from '../controllers/departmentDataController.js';

const router = Router();

router.use(authenticateToken);

router.get('/', listDepartmentRecords);
router.get('/dashboard', getDepartmentDashboard);
router.post('/', createDepartmentRecord);
router.put('/:id', updateDepartmentRecord);

export default router;
