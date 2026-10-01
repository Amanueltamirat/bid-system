import express from 'express';
import { protect, authorize } from '../middleware/auth.middleware.js';
import { body } from 'express-validator';
import {
  registerBidder,
  getBidders,
  getBidder,
  updateBidder,
  verifyBidder,
  blacklistBidder,
  getBidderStats,
  getMyBidderProfile
} from '../controllers/bidder.controller.js';
import { approveBidder, getBidderApplication, getPendingBidders, getPendingCount, rejectBidder } from '../controllers/bidderSignup.controller.js';



const router = express.Router();

// Validation rules
const bidderValidation = [
  body('companyName').notEmpty().withMessage('Company name is required'),
  body('registrationNumber').notEmpty().withMessage('Registration number is required'),
  body('type').isIn(['MANUFACTURER', 'DISTRIBUTOR', 'IMPORTER', 'SERVICE_PROVIDER', 'WHOLESALER'])
    .withMessage('Invalid bidder type'),
  body('primaryContact.name').notEmpty().withMessage('Contact name is required'),
  body('primaryContact.email').isEmail().withMessage('Valid email is required'),
  body('contactInfo.country').notEmpty().withMessage('Country is required')
];

router.post('/', protect,bidderValidation, registerBidder);
router.get('/my-profile', protect, getMyBidderProfile)
router.get('/stats', protect, getBidderStats);
router.get('/', protect, getBidders);
router.get('/admin/pending', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), getPendingBidders);
router.get('/admin/pending/count', protect,authorize('ADMIN', 'PROCUREMENT_OFFICER'), getPendingCount);
router.get('/admin/:id/application', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), getBidderApplication);
router.post('/admin/:id/approve', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), approveBidder);
router.post('/admin/:id/reject', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), rejectBidder);
router.get('/:id', protect, getBidder);
router.put('/:id', protect, updateBidder);
router.post('/:id/verify', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), verifyBidder);
router.post('/:id/blacklist', protect, authorize('ADMIN'), blacklistBidder);

export default router;