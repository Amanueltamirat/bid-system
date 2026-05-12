import express from 'express';
import {protect}  from '../middleware/auth.middleware.js';
const router = express.Router();

// Placeholder for AI routes
router.get('/dashboard-insights', protect, async (req, res) => {
  res.json({
    success: true,
    data: {
      topFindings: [
        {
          id: '1',
          type: 'info',
          message: 'Stryker Corporation provides best value for surgical instruments with 18% below budget.',
          action: { label: 'View Analysis', link: '/tenders/comparison' }
        },
        {
          id: '2',
          type: 'warning',
          message: 'Tender TND/0001 deadline approaching in 5 days. 3 bids received so far.',
          action: { label: 'Review Bids', link: '/tenders' }
        }
      ],
      pendingActions: [
        { title: 'Evaluate submitted bids for Surgical Tender', priority: 'HIGH' },
        { title: 'Review committee member assignments', priority: 'MEDIUM' }
      ]
    }
  });
});

export default router;