import Bid from '../models/Bid.js';
import Tender from '../models/Tender.js';
import Bidder from '../models/Bidder.js';
import aiServices from '../services/ai.services.js';
import { validationResult } from 'express-validator';
import Document from '../models/Document.js';
import mongoose from 'mongoose';
import EvaluationService from '../services/evaluation.service.js';
import { blockBidders, isBidder, getLinkedBidder } from '../middleware/role.middleware.js'; 
import { emitToStaff, emitToUser } from '../config/socket.js';
// Get comparison matrix for all bid in a tender

export const getComparisionMatrix = async(req, res, next) =>{

    try {
        
       if (isBidder(req)) {
      return res.status(403).json({
        success: false,
        message: 'Bidders cannot view the comparison matrix.',
      });
    }

        const {tenderId} = req.params;

        const tender = await Tender.findById(tenderId).populate('item');
        const bids = await Bid.find({tender:tenderId})
        .populate('bidder', 'companyName registrationNumber',)
        .sort('-totalWeightedScore');

        if(!tender) {
            return res.status(404).json({message: 'Tender not found'});
        }

        const matrix = {
            tenderInfo: {
                number: tender.tenderNumber,
                title:tender.title,
                items:tender.items
            },
            bidders: bids.map(bid => ({
                id:bid.bidder._id,
                name:bid.bidder.companyName,
                bidNumber: bid.bidNumber,
                totalValue: bid.totalBidValue,
                scores: {
                    technical:bid.technicalScore,
                    financial:bid.financialScore,
                    delivery:bid.deliveryScore,
                    compliance:bid.complianceScore,
                    weighted: bid.totalWeightedScore
                },
                status: bid.status,
                riskLevel: bid.aiAnalysis?.riskLevel || 'UNKNOWN'
            })),
            itemComparison: []
        }
        // Build item-by-item comparison
        tender.items.forEach( tenderItem => {
            const itemRow = {
                itemCode: tenderItem.itemCode,
                itemName: tenderItem.itemName,
                quantity: tenderItem.quantity,
                unit: tenderItem.unit,
                bids:[]
            };

            bids.forEach(bid => {
                const bidItem = bid.lineItems.find(
                    item => item.tenderItemId.toString() === tenderItem._id.toString()
                );

                if(bidItem) {
                    itemRow.bids.push({
                        bidderId: bid.bidder._id,
                        bidderName: bid.bidder.companyName,
                        unitPrice: bidItem.unitPrice,
                        totalPrice: bidItem.totalPrice,
                        manufacturer: bidItem.manufacturer.name,
                        country: bidItem.manufacturer.country,
                        deliveryDays: bidItem.deliverySchedule.leadTimeDays,
                        compliant: bidItem.technicalSpecs.compliesWithTender,
                        equivalencyScore: bidItem.technicalSpecs.equivalencyScore,
                        shelfLifeRemaining: bidItem.qualityMetrics?.shelfLife?.remainingMonths,
                        regulatoryIssues: bidItem.technicalSpecs.deviations || []
                    });
                }
            });

             // Find best price for this item
      if (itemRow.bids.length > 0) {
        const compliantBids = itemRow.bids.filter(b => b.compliant);
        if (compliantBids.length > 0) {
          itemRow.bestPrice = Math.min(...compliantBids.map(b => b.unitPrice));
          itemRow.bestBidder = compliantBids.find(b => b.unitPrice === itemRow.bestPrice)?.bidderName;
        }
          const allPrices = itemRow.bids.map(b => b.unitPrice);
        itemRow.averagePrice = allPrices.reduce((a, b) => a + b, 0) / allPrices.length;
        itemRow.priceRange = {
          min: Math.min(...allPrices),
          max: Math.max(...allPrices)
        };
      }
      matrix.itemComparison.push(itemRow);
        })
        // Calculate rankings
        matrix.rankings = bids.map((bid, index) => ({
            rank: index + 1,
            bidderName:bid.bidder.companyName,
            weightedScore:bid.totalWeightedScore,
            totalValue:bid.totalBidValue,
            aiRecommendation:bid.aiAnalysis?.recommendation
        }));

        // AI-powered insights

        matrix.aiInsights = {
            topPerformer: matrix.rankings[0],
            valueForMoney: matrix.rankings.find(b => b.weightedScore > 80 && b.totalValue < tender.totalEstimatedValue),
            complianceConcerns: bids
            .filter(b => b.aiAnalysis?.riskLevel === 'HIGH')
            .map(b => ({
                bidder: b.bidder.companyName,
                issues: b.aiAnalysis?.complianceFlags || []
            })),
            recommendationSummary: await generateOverallRecommendation(matrix, tender)
        };

        res.json({
            success:true,
            data:matrix
        });

    } catch (error) {
        next(error)
    }
}

async function generateOverallRecommendation( matrix, tender) {
    const topBids = matrix.rankings.slice(0,3);
    const totalBudget = tender.totalEstimatedValue;

    let recommendation = '';

    if(topBids[0].weightedScore > 85 && topBids[0].totalValue <= totalBudget) {
        recommendation = `
        Strongly recommend ${topBids[0].bidderName}. Excellent technical compliance and competitive pricing within budget.`;
    } else if (topBids[0].weightedScore > 75) {
        recommendation = ` ${topBids[0].bidderName} id the leading candidate. consider requesting clarification on minor deviations`;
    } else {
        recommendation = 'Multiple bids require clarification. Committee review recommended before award.';
    }
    return recommendation
}

//  AI-powered document verification

export const verifyDocuments = async(req, res, next) =>{

    try {

       if (isBidder(req)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

        const {bidId} = req.params;
        const bid = await Bid.findById(bidId);

        if(!bid) {
            return res.status(404).json({message: 'Bid not found'});
        }

        const verificationResults = [];

        for (const doc of bid.complianceDocuments) {
        // In production, download and analyze document
        // For now, use AI to verify based on metadata
        const verificationPrompt = `
         Verify this compliance document:

         Type: ${doc.type}
         Name: ${doc.name}
         For Medical Device Procurement

         Is this document type typically required for hospital tenders? 
         What should be checked>
        `;

        // Simulate AI verification

        doc.verifiedByAI = true;
        doc.aiConfidence = 85 + Math.random() * 15;
        doc.aiNotes = 'Document appears valid. Manual verification recommended';

        verificationResults.push({
            document:doc.name,
            verified:doc.verifiedByAI,
            confidence:doc.aiConfidence,
            notes:doc.aiNotes
        });
        }

        await bid.save();

        res.json({
            success:true,
            data: verificationResults
        });

    } catch (error) {
        next(error)
    }
}

// Award tender to winning bidder(s)

export const awardTender = async(req, res, next)=>{
    try {
        
       
         if (isBidder(req)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

        const {tenderId} = req.params;
        const {awardedBids, commmitteeDecision} = req.body;

        const tender = await Tender.findById(tenderId);

        if(!tender) {
            return res.status(404).json({message: 'Tender not found'});
        }

        // Update awarded bids

        for ( const award of awardedBids) {
            await Bid.findByIdAndUpdate(award.bidId, {
                status: 'AWARDED',
                'evaluationComments': {
                    user:req.user.id,
                    Comment:`Awarded by committee. ${commmitteeDecision}`,
                    timestamp: new Date(),
                    category: 'AWARD'
                }
            });
        }
        // update tender status
        tender.status = 'AWARDED',
        tender.timeline.awardDate = new Date();

        // Record committee decision
         tender.auditTrail.push({
            action: 'TENDER_AWARDED',
            user: req.user.id,
            timestamp: new Date(),
            details: {
                awardedBids,
                commmitteeDecision,
                totalAwardedValue: awardedBids.reduce((sum, a) => sum + a.awardValue, 0)
            }
         });

         await tender.save();

         // Generate award notification
         const notification = {
            subject:`Tender Award Notification - ${tender.tenderNumber}       
            `,
            message: `The tender evaluation is complete. Award decision have beem made.`,
            awardedBids: awardedBids
         };
         
         res.json({
            success: true,
            message: 'Tender awarded successfully',
            notification
         })

    } catch (error) {
        next(error)
    }
}

// @desc    Submit bid with file upload (FormData)
// @route   POST /api/bids/with-documents
export const submitBidWithDocuments = async (req, res, next) => {
  try {
    // Parse tender data from FormData
    let bidData;
    if (req.body.data) {
      bidData = JSON.parse(req.body.data);
    } else {
      bidData = req.body;
    }

    const { tenderId, bidderId, lineItems, paymentTerms, validityPeriod } = bidData;

    // Validate tender
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    if (tender.status !== 'PUBLISHED') {
      return res.status(400).json({
        success: false,
        message: 'Tender is not accepting bids'
      });
    }

    if (tender.timeline.submissionDeadline < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Submission deadline has passed'
      });
    }

    // Verify bidder
    const bidder = await Bidder.findById(bidderId);
    if (!bidder || bidder.status === 'BLACKLISTED') {
      return res.status(400).json({
        success: false,
        message: 'Bidder not eligible'
      });
    }

    // Create bid
    const bid = new Bid({
      tender: tenderId,
      bidder: bidderId,
      submittedBy: req.user.id,
      lineItems: typeof lineItems === 'string' ? JSON.parse(lineItems) : lineItems,
      paymentTerms,
      validityPeriod,
      status: 'SUBMITTED',
      submittedAt: new Date()
    });

    // Process line items (same AI logic as above)
    for (const item of bid.lineItems) {
      const tenderItem = tender.items.id(item.tenderItemId);
      if (!tenderItem) continue;

      if (item.qualityMetrics?.shelfLife) {
        const shelfLifeCheck = await aiServices.checkShelfLifeCompliance(
          item.qualityMetrics.shelfLife.manufacturingDate,
          item.qualityMetrics.shelfLife.expiryDate,
          tenderItem.shelfLifeRequirement.minRemainingMonths
        );
        item.qualityMetrics.shelfLife = { 
          ...item.qualityMetrics.shelfLife, 
          ...shelfLifeCheck 
        };
      }

      const complianceCheck = await aiServices.verifyRegulatoryCompliance(
        item,
        tenderItem.regulatoryRequirements
      );
      item.technicalSpecs.compliesWithTender = complianceCheck.compliant;

      if (!complianceCheck.compliant) {
        item.technicalSpecs.deviations = complianceCheck.issues;
      }

      item.totalPrice = item.unitPrice * item.quantity * (1 + item.taxRate / 100);
    }

    await bid.save();
    await bid.calculateScores();

    // Generate AI analysis
    const aiAnalysis = await aiServices.generateBidSummary(bid, tender);
    bid.aiAnalysis = {
      ...aiAnalysis,
      generatedAt: new Date()
    };

    // Handle uploaded documents
    if (req.files && req.files.length > 0) {
      const docs = req.files.map(file => ({
        type: file.fieldname === 'complianceDoc' ? 'COMPLIANCE_CERT' : 'OTHER',
        name: file.originalname,
        fileUrl: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        uploadedAt: new Date()
      }));

      bid.complianceDocuments = docs;

      // Also create Document records
      await Promise.all(
        req.files.map(file =>
          Document.create({
            name: file.originalname,
            originalName: file.originalname,
            fileUrl: file.path,
            publicId: file.filename,
            fileSize: file.size,
            mimeType: file.mimetype,
            documentType: 'COMPLIANCE_CERT',
            entityType: 'BID',
            entityId: bid._id,
            uploadedBy: req.user.id
          })
        )
      );
    }

    // Audit log
    bid.auditTrail.push({
      action: 'BID_SUBMITTED',
      user: req.user.id,
      timestamp: new Date(),
      ipAddress: req.ip,
      details: {
        aiAnalysisCompleted: true,
        documentsUploaded: req.files?.length || 0
      }
    });

    await bid.save();
    await tender.updateBidStatistics();

    await bid.populate('bidder', 'companyName registrationNumber');
    await bid.populate('tender', 'tenderNumber title');

    res.status(201).json({
      success: true,
      data: bid,
      message: 'Bid submitted successfully with documents'
    });

  } catch (error) {
    console.error('Submit bid with documents error:', error);
    next(error);
  }
};

// ============================================
// SUBMIT BID
// ============================================
export const submitBid = async (req, res, next) => {
  try {
    const { tenderId, bidderId, lineItems, paymentTerms, validityPeriod } = req.body;

    console.log('📤 Bid Submission Started');
    console.log('  User:', req.user._id, '-', req.user.email);
    console.log('  Bidder:', bidderId);
    console.log('  Tender:', tenderId);

    // ============================================
    // SECURITY: Verify the bidder belongs to this user
    // ============================================
    const bidder = await Bidder.findById(bidderId);
    if (!bidder) {
      return res.status(404).json({ success: false, message: 'Bidder not found' });
    }

    // Check if this bidder is linked to the current user
    const isOwner = 
      bidder.user?.toString() === req.user._id.toString() || 
      bidder.registeredBy?.toString() === req.user._id.toString() ||
      bidder.primaryContact?.email === req.user.email ||
      bidder.contactInfo?.email === req.user.email;

    if (!isOwner) {
      console.error('❌ SECURITY: User tried to submit bid for another bidder');
      return res.status(403).json({ 
        success: false, 
        message: 'You are not authorized to submit bids for this bidder. Please use your own bidder account.' 
      });
    }

    console.log('✅ Ownership verified:', bidder.companyName);

    // Check bidder status
    if (bidder.status !== 'ACTIVE') {
      return res.status(400).json({ 
        success: false, 
        message: `Your bidder account is ${bidder.status}. Only ACTIVE bidders can submit bids.` 
      });
    }

    // ============================================
    // VALIDATE TENDER
    // ============================================
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Check if tender is CLOSED or deadline passed
    if (tender.status === 'CLOSED') {
      return res.status(400).json({ success: false, message: 'This tender is CLOSED and no longer accepting bids.' });
    }

    if (tender.status !== 'PUBLISHED') {
      return res.status(400).json({ 
        success: false, 
        message: `Tender is not accepting bids. Current status: ${tender.status}.` 
      });
    }

    // Check deadline
    const now = new Date();
    const deadline = tender.timeline?.submissionDeadline ? new Date(tender.timeline.submissionDeadline) : null;
    
    if (deadline && deadline < now) {
      tender.status = 'CLOSED';
      await tender.save();
      return res.status(400).json({ 
        success: false, 
        message: `Submission deadline has passed (${deadline.toLocaleDateString()}). This tender is now CLOSED.` 
      });
    }

    // ============================================
    // CHECK FOR EXISTING BID (Duplicate Prevention)
    // ============================================
    const existingBid = await Bid.findOne({
      tender: tenderId,
      bidder: bidderId,
      status: { $ne: 'DRAFT' }
    });

    if (existingBid) {
      console.log('❌ Duplicate bid detected:', existingBid.bidNumber);
      return res.status(400).json({
        success: false,
        message: `You have already submitted a bid (#${existingBid.bidNumber}) for this tender. One bid per bidder per tender.`,
        existingBid: {
          bidNumber: existingBid.bidNumber,
          totalBidValue: existingBid.totalBidValue,
          submittedAt: existingBid.submittedAt,
          status: existingBid.status
        }
      });
    }

    // Also check if user submitted bid via a different bidder
    const existingByUser = await Bid.findOne({
      tender: tenderId,
      submittedBy: req.user._id,
      status: { $ne: 'DRAFT' }
    });

    if (existingByUser) {
      console.log('❌ User already submitted bid:', existingByUser.bidNumber);
      return res.status(400).json({
        success: false,
        message: `You have already submitted a bid (#${existingByUser.bidNumber}) for this tender.`
      });
    }

    console.log('✅ No duplicate bid found');

    // ============================================
    // VALIDATE LINE ITEMS
    // ============================================
    if (!lineItems || !Array.isArray(lineItems) || lineItems.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one line item is required' });
    }

    for (const item of lineItems) {
      if (!item.unitPrice || parseFloat(item.unitPrice) <= 0) {
        return res.status(400).json({ success: false, message: `Invalid unit price: ${item.unitPrice}` });
      }
    }

// ============================================
// CREATE BID - Fix manufacturer format
// ============================================
const simplifiedLineItems = lineItems.map(item => {

  let manufacturerObj = { name: 'N/A', country: 'ETH' };
  
  if (typeof item.manufacturer === 'string') {
    manufacturerObj = { name: item.manufacturer, country: 'ETH' };
  } else if (typeof item.manufacturer === 'object' && item.manufacturer !== null) {
    manufacturerObj = {
      name: item.manufacturer.name || 'N/A',
      country: item.manufacturer.country || 'ETH'
    };
  }

  return {
    tenderItemId: item.tenderItemId,
    itemCode: String(item.itemCode || ''),
    itemName: String(item.itemName || ''),
    quantity: parseInt(item.quantity) || 0,
    unitPrice: parseFloat(item.unitPrice) || 0,
    taxRate: 0,
    totalPrice: (parseFloat(item.unitPrice) || 0) * (parseInt(item.quantity) || 0),
    manufacturer: manufacturerObj,  // ✅ Proper object
    technicalSpecs: {
      compliesWithTender: item.compliesWithTender !== false,
      equivalencyScore: 100,
      deviations: []
    },
    regulatoryInfo: {},
    qualityMetrics: {
      shelfLife: {
        manufacturingDate: new Date('2024-01-01'),
        expiryDate: new Date('2027-01-01'),
        remainingMonths: 24,
        remainingPercent: 80,
        compliesWithRequirement: true
      },
      warrantyMonths: 12
    },
    deliverySchedule: {
      leadTimeDays: 30,
      deliveryTerms: 'FOB'
    }
  };
});

    const bid = new Bid({
      tender: tenderId,
      bidder: bidderId,
      submittedBy: req.user.id,
      lineItems: simplifiedLineItems,
      paymentTerms: paymentTerms || '60_DAYS',
      validityPeriod: validityPeriod || { validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), extensionPossible: true },
      status: 'SUBMITTED',
      submittedAt: new Date()
    });

    await bid.save();
    try {
      const payload = {
        id: bid._id,
        type: 'BID_SUBMITTED',
        title: '📋 New bid received',
        message: `${bidder.companyName} submitted a bid for ${tender.title}`,
        amount: bid.totalBidValue,
        tenderId: tender._id,
        tenderNumber: tender.tenderNumber,
        timestamp: new Date().toISOString(),
        priority: 'normal',
      };

  // Notify all staff
      emitToStaff('notification', payload);

      // Confirm to bidder (different view)
      emitToUser(req.user._id, 'notification', {
        ...payload,
        title: '✅ Bid confirmed',
        message: `Your bid of $${bid.totalBidValue.toLocaleString()} was received`,
        priority: 'success',
      });
    } catch (err) {
      console.error('Socket emit failed:', err.message);
    }
    console.log('✅ Bid saved:', bid.bidNumber);

    // Update tender statistics
    try {
      await tender.updateBidStatistics();
    } catch (err) {
      console.error('⚠️ Stats update failed:', err.message);
    }

    // Send confirmation email
    try {
      if (bidder.primaryContact?.email) {
        await notificationService.sendBidConfirmation(bidder.primaryContact.email, {
          bidderName: bidder.companyName,
          bidNumber: bid.bidNumber,
          tenderTitle: tender.title,
          tenderNumber: tender.tenderNumber,
          totalValue: bid.totalBidValue,
          itemsCount: lineItems.length,
          submittedAt: bid.submittedAt,
          tenderId: tender._id
        });
      }
    } catch (emailErr) {
      console.error('⚠️ Email failed:', emailErr.message);
    }

    res.status(201).json({
      success: true,
      data: bid,
      message: 'Bid submitted successfully'
    });

  } catch (error) {
    console.error('❌ Submit bid error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    
    res.status(500).json({ success: false, message: error.message || 'Failed to submit bid' });
  }
};

export const getMyBid = async (req, res, next) => {
  try {
    const { tenderId } = req.params;
    const bidder = await getLinkedBidder(req);

    if (!bidder) {
      return res.json({ success: true, data: null });
    }

    const bid = await Bid.findOne({ tender: tenderId, bidder: bidder._id })
      .select('bidNumber totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore lineItems createdAt submittedAt')
      .populate('tender', 'tenderNumber title');

    res.json({ success: true, data: bid });
  } catch (error) {
    next(error);
  }
};



export const getMyWonBids = async (req, res) => {
  try {
    const bidder = await Bidder.findOne({
      $or: [
        { user: req.user._id },
        { registeredBy: req.user._id },
        { 'primaryContact.email': req.user.email },
      ],
    });

    if (!bidder) {
      return res.json({ success: true, data: [] });
    }

    const wonBids = await Bid.find({ bidder: bidder._id, status: 'AWARDED' })
      .populate('tender', 'tenderNumber title department awardDetails')
      .sort('-createdAt');

    res.json({ success: true, data: wonBids });
  } catch (err) {
    console.error('getMyWonBids error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};
// @desc    Get my bids
// @route   GET /api/bids/my-bids
export const getMyBids = async (req, res, next) => {
  try {
    const bidder = await getLinkedBidder(req);
    if (!bidder) {
      return res.json({ success: true, data: [], count: 0 });
    }

    const bids = await Bid.find({ bidder: bidder._id })
      .populate('tender', 'tenderNumber title department status timeline')
      .populate('bidder', 'companyName registrationNumber')
      .sort('-createdAt');

    res.json({ success: true, data: bids, count: bids.length });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a draft bid
// @route   PUT /api/bids/:bidId
export const updateBid = async (req, res, next) => {
  try {
    const { bidId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid bid ID'
      });
    }

    const bid = await Bid.findById(bidId);

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Only allow updating DRAFT bids
    if (bid.status !== 'DRAFT') {
      return res.status(400).json({
        success: false,
        message: 'Only draft bids can be updated'
      });
    }

    // Update allowed fields
    const allowedFields = ['lineItems', 'paymentTerms', 'validityPeriod'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        bid[field] = req.body[field];
      }
    });

    await bid.save();

    res.json({
      success: true,
      data: bid,
      message: 'Bid updated successfully'
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get bid comparison
// @route   GET /api/bids/comparison/:tenderId
export const getBidComparison = async (req, res, next) => {
  try {
     
      if (isBidder(req)) {
      return res.status(403).json({
        success: false,
        message: 'Bidders cannot view the comparison matrix.',
      });
    }


    const { tenderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(tenderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid tender ID'
      });
    }

    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({
        success: false,
        message: 'Tender not found'
      });
    }

    const bids = await Bid.find({ tender: tenderId, status: { $ne: 'DRAFT' } })
      .populate('bidder', 'companyName registrationNumber')
      .sort('-totalWeightedScore');

    // Build comparison matrix
    const matrix = buildComparisonMatrix(tender, bids);

    res.json({
      success: true,
      data: matrix
    });

  } catch (error) {
    next(error);
  }
};

// Helper function to build comparison matrix
function buildComparisonMatrix(tender, bids) {
  const bidders = bids.map(bid => ({
    id: bid.bidder?._id,
    name: bid.bidder?.companyName || 'Unknown',
    bidId: bid._id,
    bidNumber: bid.bidNumber,
    totalValue: bid.totalBidValue,
    scores: {
      technical: bid.technicalScore || 0,
      financial: bid.financialScore || 0,
      delivery: bid.deliveryScore || 0,
      compliance: bid.complianceScore || 0,
      weighted: bid.totalWeightedScore || 0
    },
    status: bid.status,
    riskLevel: bid.aiAnalysis?.riskLevel || 'UNKNOWN',
    submittedAt: bid.submittedAt
  }));

  const itemComparison = tender.items.map(tenderItem => {
    const itemBids = bids.map(bid => {
      const bidItem = bid.lineItems.find(
        item => item.tenderItemId?.toString() === tenderItem._id.toString()
      );
      return {
        bidderId: bid.bidder?._id,
        bidderName: bid.bidder?.companyName,
        unitPrice: bidItem?.unitPrice || null,
        totalPrice: bidItem?.totalPrice || null,
        manufacturer: bidItem?.manufacturer?.name || 'N/A',
        deliveryDays: bidItem?.deliverySchedule?.leadTimeDays || 0,
        compliant: bidItem?.technicalSpecs?.compliesWithTender !== false
      };
    });

    return {
      itemCode: tenderItem.itemCode,
      itemName: tenderItem.itemName,
      quantity: tenderItem.quantity,
      unit: tenderItem.unit,
      estimatedBudget: tenderItem.estimatedBudget,
      bids: itemBids
    };
  });

  return {
    tenderInfo: {
      number: tender.tenderNumber,
      title: tender.title,
      department: tender.department
    },
    bidders,
    itemComparison,
    totalBids: bids.length
  };
}

// ============================================
// WITHDRAW BID
// ============================================
export const withdrawBid = async (req, res) => {
  try {
    const { bidId } = req.params;
    const { reason } = req.body;

    const bid = await Bid.findById(bidId);
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Only allow bidder who submitted to withdraw
    const bidder = await Bidder.findOne({
      $or: [
        { 'primaryContact.email': req.user.email },
        { registeredBy: req.user._id }
      ]
    });

    if (!bidder || bid.bidder.toString() !== bidder._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (bid.status !== 'SUBMITTED') {
      return res.status(400).json({ success: false, message: 'Only submitted bids can be withdrawn' });
    }

    bid.status = 'WITHDRAWN';
    bid.auditTrail.push({
      action: 'WITHDRAWN',
      user: req.user.id,
      timestamp: new Date(),
      details: { reason }
    });

    await bid.save();

    const tender = await Tender.findById(bid.tender);
    if (tender) await tender.updateBidStatistics();

    res.json({ success: true, data: bid, message: 'Bid withdrawn' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { buildComparisonMatrix };