import express from 'express';
import { authorize, protect } from '../middleware/auth.middleware.js';
import { uploadOrgDocs, uploadTenderDoc } from '../config/cloudinary.js';
import {
  uploadDocument,
  uploadMultipleDocuments,
  downloadDocument,
  deleteDocument,
  getDocumentsByEntity,
  verifyDocument,
  getPreviewUrl
} from '../controllers/upload.controller.js';
import { deleteOrgDocument, getOrgDocument, listOrgDocuments, trackDownload, trackView, updateOrgDocument, uploadOrgDocument } from '../controllers/orgDocument.controller.js';

const router = express.Router();

router.get('/organizational', protect, listOrgDocuments);
router.get('/organizational/:id', protect, getOrgDocument);
router.post('/organizational/:id/view', protect, trackView);
router.post('/organizational/:id/download', protect, trackDownload);

router.post(
  '/organizational',
  protect,
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  uploadOrgDocs.single('document'),
  uploadOrgDocument
);

router.put(
  '/organizational/:id',
  protect,
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  uploadOrgDocs.single('document'),
  updateOrgDocument
);

router.delete(
  '/organizational/:id',
  protect,
  authorize('ADMIN', 'PROCUREMENT_OFFICER'),
  deleteOrgDocument
);

router.get('/:id/preview-url', protect, getPreviewUrl);

export default router;