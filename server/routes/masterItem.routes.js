import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
  getMasterItems,
  getMasterItem,
  createMasterItem,
  updateMasterItem,
  deleteMasterItem,
  getDepartments,
} from '../controllers/masterItem.controller.js';

const router = express.Router();

// All master item routes require ADMIN or PROCUREMENT_OFFICER for modifications
router.get('/departments', protect, getDepartments);
router.get('/', protect, getMasterItems);
router.get('/:id', protect, getMasterItem);

// Admin/Procurement only for mutations
router.post('/', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), createMasterItem);
router.put('/:id', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), updateMasterItem);
router.delete('/:id', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), deleteMasterItem);

export default router;