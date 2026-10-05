import OrgDocument from '../models/OrgDocument.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';

/* ── List (internal) ── */
export const listOrgDocuments = async (req, res) => {
  try {
    const { category, search, visibility } = req.query;
    const filter = { isArchived: false };

    // Bidders only see PUBLIC docs
    if (req.user.role === 'BIDDER') {
      filter.visibility = 'PUBLIC';
    } else if (visibility) {
      filter.visibility = visibility;
    }

    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const docs = await OrgDocument.find(filter)
      .populate('uploadedBy', 'fullName email')
      .sort('-uploadedAt')
      .lean();

    res.json({ success: true, data: docs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Get single ── */
export const getOrgDocument = async (req, res) => {
  try {
    const doc = await OrgDocument.findById(req.params.id)
      .populate('uploadedBy', 'fullName email');

    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    // Bidders only see PUBLIC
    if (req.user.role === 'BIDDER' && doc.visibility !== 'PUBLIC') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Upload (admin/procurement) ── */
export const uploadOrgDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const {
      title,
      description = '',
      category = 'OTHER',
      visibility = 'INTERNAL',
      tags = '',
    } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const doc = await OrgDocument.create({
      title: title.trim(),
      description,
      category,
      visibility,
      name: req.file.originalname,
      fileUrl: req.file.path,
      publicId: req.file.filename,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      extension: req.file.originalname.split('.').pop().toLowerCase(),
      uploadedBy: req.user._id,
      tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    });

    await doc.populate('uploadedBy', 'fullName email');

    res.status(201).json({
      success: true,
      data: doc,
      message: 'Document uploaded successfully',
    });
  } catch (err) {
    console.error('Upload org document error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Update metadata ── */
export const updateOrgDocument = async (req, res) => {
  try {
    const doc = await OrgDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    const allowed = ['title', 'description', 'category', 'visibility', 'tags'];
    allowed.forEach(k => {
      if (req.body[k] !== undefined) {
        doc[k] = k === 'tags' && typeof req.body[k] === 'string'
          ? req.body[k].split(',').map(t => t.trim()).filter(Boolean)
          : req.body[k];
      }
    });

    // If a new file is uploaded, replace it
    if (req.file) {
      if (doc.publicId) {
        try { await deleteFromCloudinary(doc.publicId); }
        catch (e) { console.error('Cloudinary delete failed:', e.message); }
      }
      doc.fileUrl = req.file.path;
      doc.publicId = req.file.filename;
      doc.fileSize = req.file.size;
      doc.mimeType = req.file.mimetype;
      doc.name = req.file.originalname;
      doc.extension = req.file.originalname.split('.').pop().toLowerCase();
      doc.version += 1;
    }

    await doc.save();
    await doc.populate('uploadedBy', 'fullName email');

    res.json({ success: true, data: doc, message: 'Document updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Delete ── */
export const deleteOrgDocument = async (req, res) => {
  try {
    const doc = await OrgDocument.findById(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    if (doc.publicId) {
      try { await deleteFromCloudinary(doc.publicId); }
      catch (e) { console.error('Cloudinary delete failed:', e.message); }
    }

    await doc.deleteOne();
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Increment view count ── */
export const trackView = async (req, res) => {
  try {
    await OrgDocument.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

/* ── Increment download count ── */
export const trackDownload = async (req, res) => {
  try {
    await OrgDocument.findByIdAndUpdate(req.params.id, { $inc: { downloadCount: 1 } });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};