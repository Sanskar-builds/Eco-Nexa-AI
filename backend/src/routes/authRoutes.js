import { Router } from 'express';
import {
  login,
  register,
  getProfile,
  googleLogin,
  listUsers,
  upsertUserAccess,
  forgotPassword,
  resetPassword,
} from '../controllers/authController.js';
import { authenticateToken, authorizeRoles } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', login);
router.post('/register', register);
router.post('/google', googleLogin);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticateToken, getProfile);

// Admin Email / Role Access Management
router.get('/users', authenticateToken, authorizeRoles('admin', 'main_admin'), listUsers);
router.post('/users', authenticateToken, authorizeRoles('admin', 'main_admin'), upsertUserAccess);

// Role-based protected route checks
router.get('/admin-only', authenticateToken, authorizeRoles('admin', 'main_admin'), (req, res) => {
  res.json({ success: true, message: 'Admin access granted', user: req.user });
});
router.get('/staff-only', authenticateToken, authorizeRoles('admin', 'staff'), (req, res) => {
  res.json({ success: true, message: 'Staff/Admin access granted', user: req.user });
});

export default router;
