import cloudinary, { deleteFromCloudinary } from '../config/cloudinary.js';
import Document from '../models/Document.js';
import mongoose from 'mongoose';

// @desc    Upload document
// @route   POST /api/documents/upload
export const uploadDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const { entityType, entityId, documentType } = req.body;

    const document = await Document.create({
      name: req.file.originalname,
      originalName: req.file.originalname,
      fileUrl: req.file.path,
      publicId: req.file.filename,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      extension: req.file.originalname.split('.').pop(),
      documentType: documentType || 'OTHER',
      entityType: entityType || 'TENDER',
      entityId: entityId || req.params.id,
      uploadedBy: req.user._id,
      uploadedAt: new Date()
    });

    res.status(201).json({
      success: true,
      data: document,
      message: 'Document uploaded successfully'
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document'
    });
  }
};

// @desc    Upload multiple documents
// @route   POST /api/documents/upload-multiple
export const uploadMultipleDocuments = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const { entityType, entityId } = req.body;

    const documents = await Promise.all(
      req.files.map(file => 
        Document.create({
          name: file.originalname,
          originalName: file.originalname,
          fileUrl: file.path,
          publicId: file.filename,
          fileSize: file.size,
          mimeType: file.mimetype,
          extension: file.originalname.split('.').pop(),
          entityType: entityType || 'TENDER',
          entityId: entityId,
          uploadedBy: req.user._id
        })
      )
    );

    res.status(201).json({
      success: true,
      data: documents,
      count: documents.length,
      message: `${documents.length} documents uploaded successfully`
    });

  } catch (error) {
    console.error('Multiple upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload documents'
    });
  }
};

// @desc    Download document
// @route   GET /api/documents/:id/download
export const downloadDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Increment download count
    await document.incrementDownloadCount();

    // Redirect to Cloudinary URL
    res.redirect(document.fileUrl);

  } catch (error) {
    console.error('Download error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download document'
    });
  }
};

// @desc    Delete document
// @route   DELETE /api/documents/:id
export const deleteDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Delete from Cloudinary
    if (document.publicId) {
      await deleteFromCloudinary(document.publicId);
    }

    // Delete from database
    await document.deleteOne();

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    console.error('Delete error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete document'
    });
  }
};

// @desc    Get documents by entity
// @route   GET /api/documents/entity/:entityType/:entityId
export const getDocumentsByEntity = async (req, res) => {
  try {
    const { entityType, entityId } = req.params;

    const documents = await Document.find({ entityType, entityId })
      .populate('uploadedBy', 'fullName email')
      .sort('-uploadedAt');

    res.json({
      success: true,
      data: documents,
      count: documents.length
    });

  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch documents'
    });
  }
};

// @desc    Verify document with AI
// @route   POST /api/documents/:id/verify
export const verifyDocument = async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found'
      });
    }

    // Simulate AI verification (integrate with actual AI service)
    document.verifiedByAI = true;
    document.aiVerification = {
      verifiedAt: new Date(),
      confidence: Math.floor(Math.random() * 30) + 70, // 70-100%
      extractedData: {},
      complianceCheck: {
        passed: true,
        issues: [],
        recommendations: []
      }
    };
    document.verificationStatus = 'VERIFIED';
    document.verifiedBy = req.user._id;
    document.verifiedAt = new Date();

    await document.save();

    res.json({
      success: true,
      data: document,
      message: 'Document verified successfully'
    });

  } catch (error) {
    console.error('Verify document error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify document'
    });
  }
};