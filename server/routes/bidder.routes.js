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
import { deleteMyDocument, getBidderDocumentsAsAdmin, listMyDocuments, updateMyDocument, uploadMyDocument, verifyBidderDocument } from '../controllers/bidderDocument.controller.js';
import { uploadBidDoc } from '../config/cloudinary.js';



const router = express.Router();

const debugMulter = (uploader) => (req, res, next) => {
  console.log('🔍 Multer middleware invoked');
  console.log('  Content-Type:', req.headers['content-type']);
  console.log('  Content-Length:', req.headers['content-length']);

  uploader(req, res, (err) => {
    if (err) {
      console.error('🔴 MULTER ERROR:');
      console.error('  typeof:', typeof err);
      console.error('  constructor:', err?.constructor?.name);
      console.error('  keys:', err ? Object.keys(err) : 'null');
      console.error('  message:', err?.message);
      console.error('  code:', err?.code);
      console.error('  http_code:', err?.http_code);
      console.error('  string:', String(err));
      console.error('  JSON:', JSON.stringify(err, Object.getOwnPropertyNames(err || {})));
      return res.status(400).json({
        success: false,
        message: err?.message || err?.error?.message || String(err) || 'Upload failed',
        debug: {
          type: typeof err,
          keys: err ? Object.keys(err) : null,
          code: err?.code,
        },
      });
    }
    console.log('✅ Multer finished OK. req.file:', req.file ? req.file.originalname : 'NO FILE');
    next();
  });
};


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

router.post(
  '/', 
  protect, 
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  uploadBidDoc.array('documents', 10), 
  bidderValidation, 
  registerBidder);
router.get('/my-profile', protect, getMyBidderProfile)
router.get('/stats', protect, getBidderStats);
router.get('/', protect, getBidders);
router.get('/admin/pending', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), getPendingBidders);
router.get('/admin/pending/count', protect,authorize('ADMIN', 'PROCUREMENT_OFFICER'), getPendingCount);
router.get('/admin/:id/application', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), getBidderApplication);
router.post('/admin/:id/approve', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), approveBidder);
router.post('/admin/:id/reject', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), rejectBidder);
router.get('/my-documents', protect, listMyDocuments);

router.post('/my-documents',protect, debugMulter(uploadBidDoc.single('document')), uploadMyDocument);

router.put('/my-documents/:docId', protect, uploadBidDoc.single('document'), updateMyDocument);
router.delete('/my-document/docId', protect, deleteMyDocument);
router.get('/admin/:id/documents', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), getBidderDocumentsAsAdmin);
router.post(
  '/admin/:bidderId/documents/:docId/verify',
  protect,
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  verifyBidderDocument
);

router.delete(
  '/admin/:bidderId/documents/:docId',
  protect,
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  async (req, res) => {
    try {
      const Bidder = (await import('../models/Bidder.js')).default;
      const { deleteFromCloudinary } = await import('../config/cloudinary.js');

      const bidder = await Bidder.findById(req.params.bidderId);
      if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

      const doc = bidder.documents.id(req.params.docId);
      if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

      if (doc.publicId) {
        try { await deleteFromCloudinary(doc.publicId); }
        catch (e) { console.error('Delete from cloud failed:', e.message); }
      }

      bidder.documents.pull(req.params.docId);
      await bidder.save();

      res.json({ success: true, message: 'Document deleted' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);
router.get('/:id', protect, getBidder);
router.put('/:id', protect, updateBidder);
router.post('/:id/verify', protect, authorize('ADMIN', 'PROCUREMENT_OFFICER'), verifyBidder);
router.post('/:id/blacklist', protect, authorize('ADMIN'), blacklistBidder);

export default router;