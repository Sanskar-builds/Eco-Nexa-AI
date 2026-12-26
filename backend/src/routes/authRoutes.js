import { Router } from 'express';
import { login, register, getProfile } from '../controllers/authController.js';
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', login);
router.post('/register', register);
router.get('/me', authenticateToken, getProfile);

// Role-based protected route checks
router.get('/admin-only', authenticateToken, authorizeRoles('admin'), (req, res) => {
  res.json({ success: true, message: 'Admin access granted', user: req.user });
});
router.get('/staff-only', authenticateToken, authorizeRoles('admin', 'staff'), (req, res) => {
  res.json({ success: true, message: 'Staff/Admin access granted', user: req.user });
});

export default router;
