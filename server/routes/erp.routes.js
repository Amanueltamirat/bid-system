import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import {
  getERPItems, getERPItemByCode, getStockBatch,
  getERPSuppliers, verifySupplier,
  getERPBudgets, checkBudget, getSyncLogs,
} from '../controllers/erp.controller.js';

const router = express.Router();

// Items & stock (all authenticated users can read)
router.get('/items', protect, getERPItems);
router.get('/items/:code', protect, getERPItemByCode);
router.post('/items/stock-batch', protect, getStockBatch);

// Suppliers
router.get('/suppliers', protect, getERPSuppliers);
router.post('/suppliers/verify', protect, verifySupplier);

// Budgets (finance/procurement/admin)
router.get('/budgets', protect, authorize('ADMIN', 'CFO', 'PROCUREMENT_OFFICER'), getERPBudgets);
router.post('/budgets/check', protect, checkBudget);

// Sync logs (admin only)
router.get('/sync-logs', protect, authorize('ADMIN'), getSyncLogs);

export default router;