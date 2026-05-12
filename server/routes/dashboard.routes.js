import express from 'express';
import {protect}  from '../middleware/auth.middleware.js';
import { getStats, getActiveTenders, getRecentActivities, getAnalytics } from '../controllers/dashboard.controller.js';
const router = express.Router();

router.get('/stats', protect, getStats);
router.get('/active-tenders', protect, getActiveTenders);
router.get('/recent-activities', protect, getRecentActivities);
router.get('/analytics', protect, getAnalytics);

export default router;