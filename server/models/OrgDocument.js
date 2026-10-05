import mongoose from 'mongoose';

const orgDocumentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  description: { type: String, default: '' },

  category: {
    type: String,
    enum: [
      'BID_INSTRUCTION',
      'PROCUREMENT_POLICY',
      'GUIDELINE',
      'TEMPLATE',
      'FORM',
      'ANNOUNCEMENT',
      'LEGAL',
      'OTHER',
    ],
    default: 'OTHER',
  },

  visibility: {
    type: String,
    enum: ['INTERNAL', 'PUBLIC'], 
    default: 'INTERNAL',
  },

  // File metadata
  name: { type: String, required: true },
  fileUrl: { type: String, required: true },
  publicId: String,
  fileSize: Number,
  mimeType: String,
  extension: String,

  // Management
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  uploadedAt: { type: Date, default: Date.now },

  isArchived: { type: Boolean, default: false },
  archivedAt: Date,

  version: { type: Number, default: 1 },

  tags: [String],

  downloadCount: { type: Number, default: 0 },
  viewCount: { type: Number, default: 0 },
}, { timestamps: true });

orgDocumentSchema.index({ category: 1 });
orgDocumentSchema.index({ visibility: 1 });
orgDocumentSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('OrgDocument', orgDocumentSchema);