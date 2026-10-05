import User from '../models/User.js';
import Bidder from '../models/Bidder.js';
import notificationService from '../services/notification.service.js';
import mongoose from 'mongoose';


export const bidderSignup = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const raw = req.body.data ? JSON.parse(req.body.data) : req.body;

    const {
      companyName,
      registrationNumber,
      taxId,
      type,
      contactInfo,
      primaryContact,
      financialInfo,
      categories,
      password,
    } = raw;

    if (!companyName?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Company name is required' });
    }
    if (!registrationNumber?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Registration number is required' });
    }
    if (!primaryContact?.email?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Primary contact email is required' });
    }
    if (!password || password.length < 8) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
    }

    const loginEmail = primaryContact.email.toLowerCase().trim();

    /* ── 2. Duplicate checks ── */
    const [existingUser, existingBidder] = await Promise.all([
      User.findOne({ email: loginEmail }).session(session),
      Bidder.findOne({
        $or: [{ companyName }, { registrationNumber }],
      }).session(session),
    ]);

    if (existingUser) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists. Try logging in instead.',
      });
    }

    if (existingBidder) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'A bidder with this company name or registration number is already registered.',
      });
    }

   
    const user = await User.create(
      [
        {
          employeeId: `BID-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          email: loginEmail,
          password,
          fullName: primaryContact.name || companyName,
          role: 'BIDDER',
          department: 'EXTERNAL',
          position: primaryContact.position || 'Supplier Representative',
          phone: primaryContact.phone || '',
          permissions: ['VIEW_TENDERS'],
          isActive: false,             
          approvalStatus: 'PENDING',
        },
      ],
      { session }
    ).then((docs) => docs[0]);

    const uploadedDocs = [];
    if(req.files && req.files.length > 0) {
        const types = Array.isArray(raw.documentTypes)
        ? raw.documentTypes
        : [raw.documentTypes].filter(Boolean);

        req.files.forEach((file, idx) => {
            uploadedDocs.push({
                 type: types[idx] || 'OTHER',
                name: file.originalname,
                fileUrl: file.path,
                publicId: file.filename,
                fileSize: file.size,
                mimeType: file.mimetype,
                uploadedBy: user._id,
                uploadedAt: new Date(),
                verified: false,
            })
        })
    }

    const bidder = await Bidder.create(
      [
        {
          companyName: companyName.trim(),
          registrationNumber: registrationNumber.trim(),
          taxId: taxId || '',
          type: type || 'MANUFACTURER',
          contactInfo: contactInfo || {},
          primaryContact: {
            ...primaryContact,
            email: loginEmail,
          },
          financialInfo: financialInfo || {},
          categories: categories || [],
          status: 'PENDING_VERIFICATION',
          approvalStatus: 'PENDING',
          selfRegistered: true,
          user: user._id,                    // ✅ LINK
          registrationDate: new Date(),
        },
      ],
      { session }
    ).then((docs) => docs[0]);

    await session.commitTransaction();

    console.log(`✅ Self-registered bidder: ${companyName} (${loginEmail})`);

    /* ── 5. Send notifications (fire-and-forget) ── */
    Promise.allSettled([
      notificationService.sendBidderApplicationReceived(loginEmail, {
        companyName,
        bidderId: bidder._id,
      }),
      notificationService.notifyAdminsNewBidderApplication({
        companyName,
        registrationNumber,
        contactName: primaryContact.name,
        contactEmail: loginEmail,
        bidderId: bidder._id,
      }),
    ]).catch((err) => console.error('Notification error:', err.message));

    res.status(201).json({
      success: true,
      message:
        'Application submitted successfully. Our procurement team will review and notify you by email.',
      data: {
        bidderId: bidder._id,
        documentCount:uploadedDocs.length,
        status: 'PENDING_APPROVAL',
      },
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Bidder signup error:', error);

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'A duplicate record already exists.',
      });
    }

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }

    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  } finally {
    session.endSession();
  }
};


export const getPendingBidders = async (req, res) => {
  try {
    const bidders = await Bidder.find({
      approvalStatus: 'PENDING',
      selfRegistered: true,
    })
      .populate('user', 'email fullName phone')
      .sort('-createdAt')
      .lean();

    res.json({ success: true, data: bidders, count: bidders.length });
  } catch (error) {
    console.error('Get pending bidders error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};


export const getBidderApplication = async (req, res) => {
  try {
    const bidder = await Bidder.findById(req.params.id)
      .populate('user', 'email fullName phone createdAt')
      .populate('approvedBy', 'fullName');

    if (!bidder) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    res.json({ success: true, data: bidder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


export const approveBidder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const bidder = await Bidder.findById(req.params.id).session(session);
    if (!bidder) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (bidder.approvalStatus !== 'PENDING') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Application already ${bidder.approvalStatus.toLowerCase()}`,
      });
    }

    const now = new Date();

    // Update Bidder
    bidder.status = 'ACTIVE';
    bidder.approvalStatus = 'APPROVED';
    bidder.approvalNotes = req.body.notes || 'Approved';
    bidder.approvedBy = req.user._id;
    bidder.approvedAt = now;
    await bidder.save({ session });

    // Update linked User
    let linkedUser = null;
    if (bidder.user) {
      linkedUser = await User.findByIdAndUpdate(
        bidder.user,
        {
          isActive: true,
          approvalStatus: 'APPROVED',
          approvalNotes: req.body.notes || 'Approved',
          approvedBy: req.user._id,
          approvedAt: now,
        },
        { new: true, session }
      );
    }

    // Audit trail
    bidder.auditTrail = bidder.auditTrail || [];
    bidder.auditTrail.push({
      action: 'APPROVED',
      user: req.user._id,
      timestamp: now,
      details: { notes: req.body.notes, approvedEmail: linkedUser?.email },
    });
    await bidder.save({ session });

    await session.commitTransaction();

    // Send approval email
    if (linkedUser?.email) {
      notificationService
        .sendBidderApproved(linkedUser.email, {
          companyName: bidder.companyName,
          loginEmail: linkedUser.email,
          loginUrl: `${process.env.CLIENT_URL}/login`,
        })
        .catch((err) => console.error('Approve email failed:', err.message));
    }

    console.log(`✅ Bidder approved: ${bidder.companyName}`);
    res.json({
      success: true,
      message: 'Bidder approved successfully',
      data: bidder,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Approve bidder error:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};


export const rejectBidder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { reason } = req.body;

    if (!reason || reason.trim().length < 5) {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: 'Please provide a rejection reason (min 5 characters)',
      });
    }

    const bidder = await Bidder.findById(req.params.id).session(session);
    if (!bidder) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (bidder.approvalStatus !== 'PENDING') {
      await session.abortTransaction();
      return res.status(400).json({
        success: false,
        message: `Application already ${bidder.approvalStatus.toLowerCase()}`,
      });
    }

    const now = new Date();

    bidder.status = 'REJECTED';
    bidder.approvalStatus = 'REJECTED';
    bidder.approvalNotes = reason;
    bidder.approvedBy = req.user._id;
    bidder.approvedAt = now;
    await bidder.save({ session });

    let linkedUser = null;
    if (bidder.user) {
      linkedUser = await User.findByIdAndUpdate(
        bidder.user,
        {
          isActive: false,
          approvalStatus: 'REJECTED',
          approvalNotes: reason,
          approvedBy: req.user._id,
          approvedAt: now,
        },
        { new: true, session }
      );
    }

    bidder.auditTrail = bidder.auditTrail || [];
    bidder.auditTrail.push({
      action: 'REJECTED',
      user: req.user._id,
      timestamp: now,
      details: { reason },
    });
    await bidder.save({ session });

    await session.commitTransaction();

    if (linkedUser?.email) {
      notificationService
        .sendBidderRejected(linkedUser.email, {
          companyName: bidder.companyName,
          reason,
        })
        .catch((err) => console.error('Reject email failed:', err.message));
    }

    console.log(`❌ Bidder rejected: ${bidder.companyName}`);
    res.json({
      success: true,
      message: 'Bidder application rejected',
      data: bidder,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Reject bidder error:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    session.endSession();
  }
};


export const getPendingCount = async (req, res) => {
  try {
    const count = await Bidder.countDocuments({
      approvalStatus: 'PENDING',
      selfRegistered: true,
    });
    res.json({ success: true, data: { count } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};