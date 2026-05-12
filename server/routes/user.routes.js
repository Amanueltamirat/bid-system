import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
  getUsers, createUser, updateUser, changeUserRole,
  toggleUserStatus, deleteUser, getUserStats
} from '../controllers/user.controller.js';

const router = express.Router();

// All routes require ADMIN role
router.use(protect);
router.use(authorize('ADMIN'));

router.get('/', getUsers);
router.get('/stats', getUserStats);
router.post('/', createUser);
router.put('/:id', updateUser);
router.put('/:id/role', changeUserRole);
router.put('/:id/toggle-status', toggleUserStatus);
router.delete('/:id', deleteUser);

export default router;