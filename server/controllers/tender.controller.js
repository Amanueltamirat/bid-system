import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';
import mongoose from 'mongoose';
import EvaluationService from '../services/evaluation.service.js';
import AutoAwardService from '../services/autoAward.service.js';
import notificationService from '../services/notification.service.js';
import { emitToBidders } from '../config/socket.js';


// POST /api/tenders
export const createTender = async (req, res) => {
  try {
    // If using FormData, parse the tenderData
    let tenderData;
    if (req.body.tenderData) {
      tenderData = JSON.parse(req.body.tenderData);
    } else {
      tenderData = req.body;
    }

    // Add the current user as creator
    tenderData.createdBy = req.user._id;

    // Create the tender
    const tender = await Tender.create(tenderData);

    // If there are uploaded files, add them to the tender
    if (req.files && req.files.length > 0) {
      const documents = req.files.map(file => ({
        name: file.originalname,
        url: `/uploads/${file.filename}`,
        type: 'TENDER_DOCUMENT',
        uploadedAt: new Date(),
        uploadedBy: req.user._id,
        fileSize: file.size,
        mimeType: file.mimetype
      }));
      
      tender.documents = documents;
      await tender.save();
    }

    res.status(201).json({
      success: true,
      data: tender,
      message: 'Tender created successfully'
    });

  } catch (error) {
    console.error('Create tender error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages.join(', ')
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create tender'
    });
  }
};

// PUT /api/tenders/:id
export const updateTender = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tender ID'
      });
    }

    const tender = await Tender.findById(id);

    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    // Don't allow editing if tender is not in DRAFT status
    if (tender.status !== 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: 'Can only edit tenders in DRAFT status'
      });
    }

    // Update fields
    const allowedFields = [
      'title', 'description', 'department', 'category',
      'items', 'evaluationCriteria', 'timeline'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        tender[field] = req.body[field];
      }
    });

    await tender.save();

    res.json({
      success: true,
      data: tender,
      message: 'Tender updated successfully'
    });

  } catch (error) {
    console.error('Update tender error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update tender'
    });
  }
};
// @route   POST /api/tenders/:id/publish
export const publishTender = async (req, res) => {
  try {
    const { id } = req.params;
    
    const tender = await Tender.findById(id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (tender.status !== 'DRAFT' && tender.status !== 'PENDING_APPROVAL') {
      return res.status(400).json({ 
        success: false, 
        message: 'Only draft tenders can be published' 
      });
    }

    // Validate tender has items
    if (!tender.items || tender.items.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tender must have at least one item before publishing' 
      });
    }

    // Update tender status
    tender.status = 'PUBLISHED';
    tender.timeline.publishedDate = new Date();
    await tender.save();

    try {
      emitToBidders('notification', {
        id: tender._id,
        type: 'TENDER_PUBLISHED',
        title: '📢 New tender available',
        message: `${tender.title} (${tender.department})`,
        tenderId: tender._id,
        tenderNumber: tender.tenderNumber,
        deadline: tender.timeline.submissionDeadline,
        timestamp: new Date().toISOString(),
        priority: 'info',
      });
    } catch (err) {
      console.error('Socket emit failed:', err.message);
    }

    // ✅ Try to send notifications, but don't fail if it doesn't work
    // let notificationResult = { notified: 0, message: 'Notifications not sent' };
    
    // try {
    //   const result = await notificationService.notifyBiddersNewTender(id);
    //   if (result) {
    //     notificationResult = result;
    //   }
    //   console.log('📧 Notification result:', notificationResult);
    // } catch (notifError) {
    //   console.error('⚠️ Notification failed (tender still published):', notifError.message);
    //   // Don't fail the publish - just log the error
    // }

    res.json({
      success: true,
      data: tender,
      message: 'Tender published successfully',
      notification: {
        biddersNotified: notificationResult?.notified || 0,
        message: notificationResult?.message || 'Notifications skipped'
      }
    });

  } catch (error) {
    console.error('Publish tender error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/tenders/:id/cancel
export const cancelTender = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tender ID'
      });
    }

    const tender = await Tender.findById(id);

    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    // Check if tender can be cancelled
    if (tender.status === 'AWARDED' || tender.status === 'COMPLETED') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel an awarded or completed tender'
      });
    }

    // Update status and add cancellation reason
    tender.status = 'CANCELLED';
    tender.cancellationReason = reason || 'Cancelled by user';
    
    await tender.save();

    console.log(`❌ Tender ${tender.tenderNumber} cancelled`);

    res.json({
      success: true,
      data: tender,
      message: 'Tender cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel tender error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel tender'
    });
  }
};

// @route   POST /api/tenders/:id/award
export const awardTender = async (req, res) => {
  try {
    const { id } = req.params;
    const { awardedBids, committeeDecision } = req.body;

    console.log('🏆 Awarding tender:', id);
    console.log('📦 Body:', req.body);

    const tender = await Tender.findById(id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Weighted voting enforcement
        const totalMembers = tender.committeeMembers?.length || 0;
        const votedMembers = tender.committeeMembers?.filter((m) => m.hasVoted).length || 0;
        const approveWeight = tender.committeeMembers
          ?.filter((m) => m.vote === 'APPROVE')
          .reduce((sum, m) => sum + (m.weight || 1), 0) || 0;
        const rejectWeight = tender.committeeMembers
          ?.filter((m) => m.vote === 'REJECT')
          .reduce((sum, m) => sum + (m.weight || 1), 0) || 0;
        const quorumRequired = totalMembers > 0 ? Math.ceil(totalMembers * 0.5) : 0;

        if (totalMembers === 0) {
          return res.status(400).json({
            success: false,
            message: 'No committee members. Cannot award tender.',
          });
        }
        if (votedMembers < quorumRequired) {
          return res.status(400).json({
            success: false,
            message: `Committee quorum not reached (${votedMembers}/${totalMembers} voted).`,
          });
        }
        if (approveWeight <= rejectWeight) {
          return res.status(400).json({
            success: false,
            message: 'Committee has not approved by weighted majority.',
          });
        }

    if (tender.status !== 'UNDER_EVALUATION') {
      return res.status(400).json({ 
        success: false, 
        message: `Tender must be UNDER_EVALUATION. Current: ${tender.status}` 
      });
    }

    // Get winning bid IDs
    const winningBidIds = Array.isArray(awardedBids) 
      ? awardedBids.map(a => a.bidId || a)
      : [awardedBids];

    // ============================================
    // ✅ POPULATE WINNER DETAILS WITH ITEMS
    // ============================================
    const awardedBidsData = [];
    const allItemWinners = [];

    for (const bidId of winningBidIds) {
      const bid = await Bid.findById(bidId).populate('bidder', 'companyName registrationNumber contactInfo');
      
      if (bid) {
        // Update bid status
        bid.status = 'AWARDED';
        await bid.save();

        // Get items from this bid
        const bidItems = bid.lineItems.map(item => {
          // Find matching tender item
          const tenderItem = tender.items.find(
            ti => ti._id.toString() === item.tenderItemId?.toString()
          );
          
          return {
            itemCode: item.itemCode || tenderItem?.itemCode || 'N/A',
            itemName: item.itemName || tenderItem?.itemName || 'N/A',
            quantity: item.quantity || tenderItem?.quantity || 0,
            unit: tenderItem?.unit || 'Piece',
            unitPrice: item.unitPrice || 0,
            totalPrice: (item.unitPrice || 0) * (item.quantity || 0),
            manufacturer: item.manufacturer?.name || 'N/A',
            deliveryDays: item.deliverySchedule?.leadTimeDays || 30
          };
        });

        // Add to awarded bids
        awardedBidsData.push({
          bid: bid._id,
          bidderName: bid.bidder?.companyName || 'Unknown',
          bidNumber: bid.bidNumber,
          items: bidItems,
          awardValue: bid.totalBidValue || 0
        });

        // Add to item winners list
        bidItems.forEach(item => {
          allItemWinners.push({
            itemCode: item.itemCode,
            itemName: item.itemName,
            winner: bid.bidder?.companyName || 'Unknown',
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            bidId: bid._id
          });
        });
      }
    }

    // Update tender
    tender.status = 'AWARDED';
    tender.timeline.awardDate = new Date();
    tender.awardDetails = {
      awardedBids: awardedBidsData,
      totalAwardValue: awardedBidsData.reduce((sum, a) => sum + (a.awardValue || 0), 0),
      awardDate: new Date(),
      awardMethod: 'MANUAL',
      itemWinners: allItemWinners
    };
   // SEND AWARD NOTIFICATIONS TO WINNERS

   try {
  const notifResult = await notificationService.notifyWinnersOfAward(id);
  console.log('📧 Award notifications:', notifResult);
} catch (emailErr) {
  console.error('⚠️ Award notification failed:', emailErr.message);
}

    // Reject other bids
    const allBidIds = await Bid.find({ tender: id }).distinct('_id');
    const rejectIds = allBidIds.filter(bidId => !winningBidIds.includes(bidId.toString()));
    await Bid.updateMany({ _id: { $in: rejectIds } }, { status: 'REJECTED' });

    // Audit trail
    tender.auditTrail = tender.auditTrail || [];
    tender.auditTrail.push({
      action: 'TENDER_AWARDED',
      user: req.user._id,
      timestamp: new Date(),
      details: { 
        winners: awardedBidsData.length,
        itemsAwarded: allItemWinners.length,
        totalValue: awardedBidsData.reduce((sum, a) => sum + (a.awardValue || 0), 0)
      }
    });

    await tender.save();

    console.log('✅ Tender awarded:', {
      winners: awardedBidsData.length,
      items: allItemWinners.length,
      totalValue: tender.awardDetails.totalAwardValue
    });

        for (const award of tender.awardDetails.awardedBids) {
        const bid = await Bid.findById(award.bid).populate('bidder');
        if (bid?.bidder?.user) {
          emitToUser(bid.bidder.user, 'notification', {
            id: award.bid,
            type: 'BID_AWARDED',
            title: '🏆 Your bid was awarded!',
            message: `${tender.title} — $${award.awardValue.toLocaleString()}`,
            tenderId: tender._id,
            amount: award.awardValue,
            timestamp: new Date().toISOString(),
            priority: 'success',
          });
        }
      }

    emitToStaff('notification', {
      type: 'TENDER_AWARDED',
      title: '✅ Tender awarded',
      message: `${tender.tenderNumber} awarded to ${tender.awardDetails.awardedBids.length} bidder(s)`,
      tenderId: tender._id,
      timestamp: new Date().toISOString(),
      priority: 'success',
    });
    res.json({
      success: true,
      message: 'Tender awarded successfully',
      data: { 
        tender, 
        winners: awardedBidsData,
        itemWinners: allItemWinners,
        totalAwardValue: tender.awardDetails.totalAwardValue
      }
    });

  } catch (error) {
    console.error('Award error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   DELETE /api/tenders/:id
export const deleteTender = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tender ID'
      });
    }

    const tender = await Tender.findById(id);

    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    // Only allow deleting DRAFT tenders
    if (tender.status !== 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: 'Can only delete tenders in DRAFT status'
      });
    }

    await tender.deleteOne();

    res.json({
      success: true,
      message: 'Tender deleted successfully'
    });

  } catch (error) {
    console.error('Delete tender error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete tender'
    });
  }
};
// @route   GET /api/tenders
export const getTenders = async (req, res) => {
  try {
    const { 
      search, department, status, category,
      sortBy = 'createdAt', sortOrder = 'desc',
      page = 1, limit = 12 
    } = req.query;

    // Build filter
    const filter = {};
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { tenderNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    if (department) filter.department = department;
    if (status) {
      const statuses = status.split(',').map(s => s.trim());
      filter.status = { $in: statuses };
    }
    if (category) filter.category = category;

    // Count total
    const total = await Tender.countDocuments(filter);

    // Get tenders
    const tenders = await Tender.find(filter)
      .populate('createdBy', 'fullName email')
      .populate('committeeMembers.user', 'fullName email')
      .select('tenderNumber title description department category status items timeline bidStatistics budget createdAt')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Add bid counts
    const tendersWithCounts = await Promise.all(
      tenders.map(async (tender) => {
        const bidCount = await Bid.countDocuments({ tender: tender._id });
        return {
          ...tender.toObject(),
          bidCount,
          totalEstimatedValue: tender.items.reduce((sum, item) => sum + (item.estimatedBudget || 0), 0)
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        tenders: tendersWithCounts,
        total,
        page: parseInt(page),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get tenders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tenders'
    });
  }
};

// @route   GET /api/tenders/:id
export const getTender = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tender ID'
      });
    }

    const tender = await Tender.findById(id)
      .populate('createdBy', 'fullName email')
      .populate('committeeMembers.user', 'fullName email department');

    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    // Convert to object and add computed values
    const tenderData = tender.toObject();
    
    // Safely compute total estimated value
    tenderData.totalEstimatedValue = (tender.items || []).reduce(
      (sum, item) => sum + (item.estimatedBudget || 0), 0
    );

    // Get bid count
    const bidCount = await Bid.countDocuments({ tender: id });
    tenderData.bidCount = bidCount;

    res.status(200).json({
      success: true,
      data: tenderData
    });
  } catch (error) {
    console.error('Get tender error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch tender'
    });
  }
};

// @route   GET /api/tenders/active
export const getActiveTenders = async (req, res) => {
  try {
    const tenders = await Tender.find({ 
      status: 'PUBLISHED',
      'timeline.submissionDeadline': { $gt: new Date() }
    })
      .select('tenderNumber title department timeline')
      .sort({ 'timeline.submissionDeadline': 1 })
      .limit(10);

    res.status(200).json({
      success: true,
      data: tenders
    });
  } catch (error) {
    console.error('Get active tenders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active tenders'
    });
  }
};

// @route   GET /api/tenders/filter-options
export const getFilterOptions = async (req, res) => {
  try {
    const departments = await Tender.distinct('department');
    const categories = await Tender.distinct('category');

    res.status(200).json({
      success: true,
      data: { departments, categories }
    });
  } catch (error) {
    console.error('Get filter options error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch filter options'
    });
  }
};

// @route   POST /api/tenders/:id/start-evaluation
export const startEvaluation = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid tender ID' 
      });
    }

    const tender = await Tender.findById(id);

    if (!tender) {
      return res.status(404).json({ 
        success: false, 
        message: 'Tender not found' 
      });
    }

    // Only allow starting evaluation if tender is PUBLISHED
    if (tender.status !== 'PUBLISHED') {
      return res.status(400).json({ 
        success: false, 
        message: 'Tender must be published before evaluation can start' 
      });
    }

    // Check if there are bids to evaluate
    const bids = await Bid.find({ tender: id, status: { $ne: 'DRAFT' } });
    
    if (bids.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'No bids have been submitted for this tender' 
      });
    }

    // Evaluate all bids using EvaluationService
    const evaluatedBids = await EvaluationService.evaluateAllBids(id);

    // Update tender status
    tender.status = 'UNDER_EVALUATION';
    tender.timeline.evaluationStartDate = new Date();
    
    // Add to audit trail
    tender.auditTrail = tender.auditTrail || [];
    tender.auditTrail.push({
      action: 'EVALUATION_STARTED',
      user: req.user._id,
      timestamp: new Date(),
      details: { 
        bidsEvaluated: evaluatedBids.length,
        startedBy: req.user.fullName 
      }
    });

    await tender.save();
    await tender.updateBidStatistics();

    // Generate evaluation report
    const report = EvaluationService.generateEvaluationReport(evaluatedBids, tender);

    res.json({
      success: true,
      data: {
        tender,
        bidsEvaluated: evaluatedBids.length,
        report
      },
      message: `Evaluation started successfully. ${evaluatedBids.length} bids scored.`
    });

  } catch (error) {
    console.error('Start evaluation error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to start evaluation',
      error: error.message 
    });
  }
};

// @route   POST /api/tenders/:id/auto-award
export const autoAwardTender = async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await AutoAwardService.awardTenderById(id);
    
    res.json({
      success: true,
      message: 'Tender auto-awarded successfully',
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/tenders/auto-award-all
export const autoAwardAllTenders = async (req, res) => {
  try {
    const result = await AutoAwardService.processExpiredTenders();
    
    res.json({
      success: true,
      message: 'Auto-award process completed',
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// @desc    Get winners for a tender
// @route   GET /api/tenders/:id/winners
export const getWinners = async (req, res) => {
  try {
    const { id } = req.params;

    const tender = await Tender.findById(id)
      .select('tenderNumber title department awardDetails status items');

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Get awarded bids with full details
    const Bid = (await import('../models/Bid.js')).default;
    const awardedBids = await Bid.find({ 
      tender: id, 
      status: 'AWARDED' 
    }).populate('bidder', 'companyName registrationNumber contactInfo');

    let winners = [];
    let allItemWinners = [];

    if (awardedBids.length === 0) {
      // Try to get from awardDetails
      if (tender.awardDetails?.awardedBids?.length > 0) {
        // Build from awardDetails
        for (const award of tender.awardDetails.awardedBids) {
          const bid = await Bid.findById(award.bid || award.bidId).populate('bidder', 'companyName');
          
          const items = (award.items?.length > 0 ? award.items : (bid?.lineItems || [])).map(li => {
            // ✅ Find matching tender item to get the name
            const tenderItem = tender.items?.find(
              ti => ti._id?.toString() === li.tenderItemId?.toString()
            );
            
            return {
              itemCode: li.itemCode || tenderItem?.itemCode || 'N/A',
              itemName: li.itemName || tenderItem?.itemName || 'Unknown Item', // ✅ Use tender item name as fallback
              quantity: li.quantity || tenderItem?.quantity || 0,
              unit: li.unit || tenderItem?.unit || 'Piece',
              unitPrice: li.unitPrice || 0,
              totalPrice: li.totalPrice || ((li.unitPrice || 0) * (li.quantity || 1)),
              manufacturer: li.manufacturer?.name || li.manufacturer || 'N/A',
              deliveryDays: li.deliverySchedule?.leadTimeDays || li.leadTimeDays || 30
            };
          });

          const winnerData = {
            bidderName: award.bidderName || bid?.bidder?.companyName || 'Unknown Winner', // ✅ Get winner name
            bidId: bid?._id || award.bid || award.bidId,
            bidNumber: bid?.bidNumber || award.bidNumber || 'N/A',
            items: items,
            awardValue: award.awardValue || items.reduce((sum, i) => sum + (i.totalPrice || 0), 0),
            itemCount: items.length
          };

          winners.push(winnerData);

          // Add to item winners
          items.forEach(item => {
            allItemWinners.push({
              itemCode: item.itemCode,
              itemName: item.itemName,
              winner: winnerData.bidderName,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
              bidId: winnerData.bidId,
              quantity: item.quantity,
              unit: item.unit,
              manufacturer: item.manufacturer,
              deliveryDays: item.deliveryDays
            });
          });
        }
      }
    } else {
      // Build from awarded bids
      for (const bid of awardedBids) {
        const items = (bid.lineItems || []).map(li => {
          // ✅ Find matching tender item
          const tenderItem = tender.items?.find(
            ti => ti._id?.toString() === li.tenderItemId?.toString()
          );
          
          return {
            itemCode: li.itemCode || tenderItem?.itemCode || 'N/A',
            itemName: li.itemName || tenderItem?.itemName || `Item ${li.itemCode || ''}`, // ✅ Use itemName from lineItem or tenderItem
            quantity: li.quantity || tenderItem?.quantity || 0,
            unit: li.unit || tenderItem?.unit || 'Piece',
            unitPrice: li.unitPrice || 0,
            totalPrice: li.totalPrice || ((li.unitPrice || 0) * (li.quantity || 1)),
            manufacturer: li.manufacturer?.name || (typeof li.manufacturer === 'string' ? li.manufacturer : 'N/A'),
            deliveryDays: li.deliverySchedule?.leadTimeDays || 30
          };
        });

        // ✅ Get bidder name properly
        const bidderName = bid.bidder?.companyName || 
                          bid.bidder?.name || 
                          'Unknown Winner';

        const winnerData = {
          bidderName: bidderName, // ✅ This was showing "Unknown"
          bidId: bid._id,
          bidNumber: bid.bidNumber || 'N/A',
          items: items,
          awardValue: bid.totalBidValue || items.reduce((sum, i) => sum + (i.totalPrice || 0), 0),
          itemCount: items.length
        };

        winners.push(winnerData);

        // Add to item winners
        items.forEach(item => {
          allItemWinners.push({
            itemCode: item.itemCode,
            itemName: item.itemName,
            winner: bidderName, // ✅ This was showing "Unknown"
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
            bidId: bid._id,
            quantity: item.quantity,
            unit: item.unit,
            manufacturer: item.manufacturer,
            deliveryDays: item.deliveryDays
          });
        });
      }
    }

    const totalAwardValue = winners.reduce((sum, w) => sum + (w.awardValue || 0), 0);

    console.log(`✅ Winners: ${winners.length}, Items: ${allItemWinners.length}`);
    
    // Debug - log first winner
    if (winners.length > 0) {
      console.log('Winner:', winners[0].bidderName);
      console.log('Items:', winners[0].items?.map(i => i.itemName));
    }

    console.log(allItemWinners)
    res.json({
      success: true,
      data: {
        tenderId: tender._id,
        tenderNumber: tender.tenderNumber,
        title: tender.title,
        department: tender.department,
        totalAwardValue: tender.awardDetails?.totalAwardValue || totalAwardValue,
        awardDate: tender.awardDetails?.awardDate || tender.timeline?.awardDate,
        awardMethod: tender.awardDetails?.awardMethod || 'MANUAL',
        winners,
        itemWinners: allItemWinners,
        awardDetails: tender.awardDetails
      }
    });

  } catch (error) {
    console.error('Get winners error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};