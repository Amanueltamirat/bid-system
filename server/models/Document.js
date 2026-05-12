import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Document name is required']
  },
  originalName: String,
  description: String,
  fileUrl: {
    type: String,
    required: [true, 'File URL is required']
  },
  publicId: String, // For Cloudinary
  fileSize: {
    type: Number,
    required: [true, 'File size is required']
  },
  mimeType: {
    type: String,
    required: [true, 'MIME type is required']
  },
  extension: String,
  documentType: {
    type: String,
    enum: ['TENDER_DOCUMENT', 'BID_DOCUMENT', 'COMPLIANCE_CERT', 'INVOICE', 
           'CONTRACT', 'REPORT', 'SPECIFICATION', 'OTHER'],
    default: 'OTHER'
  },
  entityType: {
    type: String,
    enum: ['TENDER', 'BID', 'BIDDER', 'USER', 'CONTRACT'],
    required: [true, 'Entity type is required']
  },
  entityId: {
    type: mongoose.Schema.Types.ObjectId,
    required: [true, 'Entity ID is required'],
    refPath: 'entityType'
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Uploader is required']
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  verifiedByAI: {
    type: Boolean,
    default: false
  },
  aiVerification: {
    verifiedAt: Date,
    confidence: {
      type: Number,
      min: 0,
      max: 100
    },
    extractedData: mongoose.Schema.Types.Mixed,
    complianceCheck: {
      passed: Boolean,
      issues: [String],
      recommendations: [String]
    },
    summary: String
  },
  verifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verifiedAt: Date,
  verificationStatus: {
    type: String,
    enum: ['PENDING', 'VERIFIED', 'REJECTED', 'EXPIRED'],
    default: 'PENDING'
  },
  expiryDate: Date,
  isPublic: {
    type: Boolean,
    default: false
  },
  accessControl: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    permission: {
      type: String,
      enum: ['VIEW', 'DOWNLOAD', 'DELETE']
    }
  }],
  metadata: {
    pages: Number,
    author: String,
    createdAt: Date,
    modifiedAt: Date,
    keywords: [String],
    customFields: mongoose.Schema.Types.Mixed
  },
  versions: [{
    version: Number,
    fileUrl: String,
    fileSize: Number,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: Date,
    changeNote: String
  }],
  downloadCount: {
    type: Number,
    default: 0
  },
  lastDownloadedAt: Date,
  tags: [String],
  isArchived: {
    type: Boolean,
    default: false
  },
  archivedAt: Date,
  retentionPeriod: {
    type: Number, // Days
    default: 2555 // 7 years for medical records
  }
}, {
  timestamps: true
});

// Indexes
documentSchema.index({ entityType: 1, entityId: 1 });
documentSchema.index({ documentType: 1 });
documentSchema.index({ verificationStatus: 1 });
documentSchema.index({ uploadedBy: 1 });
documentSchema.index({ tags: 1 });
documentSchema.index({ 'metadata.keywords': 1 });

// Virtual for download URL
documentSchema.virtual('downloadUrl').get(function() {
  return `/api/documents/${this._id}/download`;
});

// Virtual for preview URL
documentSchema.virtual('previewUrl').get(function() {
  if (this.mimeType?.startsWith('image/') || this.mimeType === 'application/pdf') {
    return this.fileUrl;
  }
  return null;
});

// Increment download count
documentSchema.methods.incrementDownloadCount = function() {
  this.downloadCount += 1;
  this.lastDownloadedAt = new Date();
  return this.save();
};

// Add version
documentSchema.methods.addVersion = function(fileUrl, fileSize, userId, changeNote) {
  const newVersion = (this.versions?.length || 0) + 1;
  this.versions = this.versions || [];
  this.versions.push({
    version: newVersion,
    fileUrl,
    fileSize,
    uploadedBy: userId,
    uploadedAt: new Date(),
    changeNote
  });
  return this.save();
};

// Check if expired
documentSchema.methods.isExpired = function() {
  if (!this.retentionPeriod) return false;
  const expiryDate = new Date(this.createdAt);
  expiryDate.setDate(expiryDate.getDate() + this.retentionPeriod);
  return new Date() > expiryDate;
};

const Document = mongoose.model('Document', documentSchema);

export default Document;