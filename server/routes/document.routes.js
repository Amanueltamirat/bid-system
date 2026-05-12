import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { uploadTenderDoc } from '../config/cloudinary.js';
import {
  uploadDocument,
  uploadMultipleDocuments,
  downloadDocument,
  deleteDocument,
  getDocumentsByEntity,
  verifyDocument
} from '../controllers/upload.controller.js';

const router = express.Router();

// Upload single document
router.post('/upload', protect, uploadTenderDoc.single('document'), uploadDocument);

// Upload multiple documents
router.post('/upload-multiple', protect, uploadTenderDoc.array('documents', 10), uploadMultipleDocuments);

// Download document
router.get('/:id/download', protect, downloadDocument);

// Delete document
router.delete('/:id', protect, deleteDocument);

// Get documents by entity
router.get('/entity/:entityType/:entityId', protect, getDocumentsByEntity);

// Verify document with AI
router.post('/:id/verify', protect, verifyDocument);

export default router;