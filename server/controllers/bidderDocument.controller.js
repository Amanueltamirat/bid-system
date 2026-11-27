console.log('🚀 Loading bidderDocument.controller');
import Bidder from '../models/Bidder.js';
import { deleteFromCloudinary } from '../config/cloudinary.js';
import { emitToUser } from '../config/socket.js';
console.log('✅ bidderDocument.controller loaded, deleteFromCloudinary =', typeof deleteFromCloudinary);
/* ── Helper ── */
async function getOwnBidder(req) {
  return Bidder.findOne({
    $or: [
      { user: req.user._id },
      { registeredBy: req.user._id },
      { 'primaryContact.email': req.user.email },
    ],
  });
}


export const listMyDocuments = async (req, res) => {
  try {
    const bidder = await getOwnBidder(req);
    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

    res.json({ success: true, data: bidder.documents || [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const uploadMyDocument = async (req, res) => {


  try {
    const bidder = await getOwnBidder(req);
    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

    const { type = 'OTHER', description = '', isPublic = 'false' } = req.body;

    bidder.documents.push({
      type,
      name: req.file.originalname,
      description,
      fileUrl: req.file.path,
      publicId: req.file.filename,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
      isPublic: isPublic === 'true',
      verified: false,
    });

    await bidder.save();
   console.log('✅ Document saved:', req.file.originalname);

    res.status(201).json({
      success: true,
      data: bidder.documents[bidder.documents.length - 1],
      message: 'Document uploaded successfully',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


export const updateMyDocument = async (req, res) => {
  try {
    const bidder = await getOwnBidder(req);
    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

    const doc = bidder.documents.id(req.params.docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    // If a new file is uploaded, replace it
    if (req.file) {
      // Delete old from Cloudinary
      if (doc.publicId) {
        try { await deleteFromCloudinary(doc.publicId); }
        catch (e) { console.error('Cloudinary delete failed:', e.message); }
      }
      doc.fileUrl = req.file.path;
      doc.publicId = req.file.filename;
      doc.fileSize = req.file.size;
      doc.mimeType = req.file.mimetype;
      doc.name = req.file.originalname;
      doc.uploadedAt = new Date();
      doc.verified = false;   // reset verification
    }

    if (req.body.type) doc.type = req.body.type;
    if (req.body.description !== undefined) doc.description = req.body.description;
    if (req.body.isPublic !== undefined) doc.isPublic = req.body.isPublic === 'true';

    await bidder.save();

    res.json({ success: true, data: doc, message: 'Document updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


export const deleteMyDocument = async (req, res) => {
  try {
    const bidder = await getOwnBidder(req);
    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

    const doc = bidder.documents.id(req.params.docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    // Remove from Cloudinary
    if (doc.publicId) {
      try { await deleteFromCloudinary(doc.publicId); }
      catch (e) { console.error('Cloudinary delete failed:', e.message); }
    }

    bidder.documents.pull(req.params.docId);
    await bidder.save();

    res.json({ success: true, message: 'Document deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


export const getBidderDocumentsAsAdmin = async (req, res) => {
  try {
    const bidder = await Bidder.findById(req.params.id)
      .select('companyName documents')
      .populate('documents.uploadedBy', 'fullName');

    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });
    res.json({ success: true, data: bidder.documents });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


export const verifyBidderDocument = async (req, res) => {
  try {
    const bidder = await Bidder.findById(req.params.bidderId);
    if (!bidder) return res.status(404).json({ success: false, message: 'Bidder not found' });

    const doc = bidder.documents.id(req.params.docId);
    if (!doc) return res.status(404).json({ success: false, message: 'Document not found' });

    doc.verified = req.body.verified !== false;
    doc.verifiedBy = req.user._id;
    doc.verifiedAt = new Date();
    doc.notes = req.body.notes || '';

    await bidder.save();
    if (bidder.user) {
      emitToUser(bidder.user, 'notification', {
        type: 'DOCUMENT_VERIFIED',
        title: '✅ Document verified',
        message: `${req.body.verified ? 'Verified' : 'Unverified'}: ${doc.name}`,
        bidderId: bidder._id,
        timestamp: new Date().toISOString(),
        priority: req.body.verified ? 'success' : 'warning',
      });
    }
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};