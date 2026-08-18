import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { uploadBidDoc } from '../config/cloudinary.js';
import { submitBid, submitBidWithDocuments } from '../controllers/bid.controller.js';
import Bid from '../models/Bid.js';
import Tender from '../models/Tender.js';
import Document from '../models/Document.js';
import mongoose from 'mongoose';
import Bidder from '../models/Bidder.js';

const router = express.Router();

// ============================================
// POST /api/bids - Submit a new bid (JSON)
// ============================================
router.post('/', protect, submitBid);

// ============================================
// POST /api/bids/with-documents - Submit bid with files
// ============================================
router.post('/with-documents', protect, uploadBidDoc.array('documents', 10), submitBidWithDocuments);

// ============================================
// GET /api/bids/comparison/:tenderId
// Get comparison matrix for all bids in a tender
// ============================================
router.get('/comparison/:tenderId', protect, async (req, res) => {
  try {
    const { tenderId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(tenderId)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }

    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    const bids = await Bid.find({ tender: tenderId, status: { $ne: 'DRAFT' } })
      .populate('bidder', 'companyName registrationNumber contactInfo')
      .sort('-totalWeightedScore');

    // Build tender info
    const tenderInfo = {
      _id: tender._id,
      number: tender.tenderNumber,
      title: tender.title,
      department: tender.department,
      items: tender.items.map(item => ({
        _id: item._id,
        itemCode: item.itemCode,
        itemName: item.itemName,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
        estimatedBudget: item.estimatedBudget,
        category: item.category
      }))
    };

    // Build bidders summary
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
      recommendation: bid.aiAnalysis?.recommendation || null,
      submittedAt: bid.submittedAt
    }));

    // Build item-by-item comparison
    const itemComparison = tender.items.map(tenderItem => {
      const itemRow = {
        itemId: tenderItem._id,
        itemCode: tenderItem.itemCode,
        itemName: tenderItem.itemName,
        quantity: tenderItem.quantity,
        unit: tenderItem.unit,
        estimatedBudget: tenderItem.estimatedBudget,
        bids: []
      };

      bids.forEach(bid => {
        const bidItem = bid.lineItems.find(
          item => item.tenderItemId?.toString() === tenderItem._id.toString()
        );

        if (bidItem) {
          itemRow.bids.push({
            bidderId: bid.bidder?._id,
            bidderName: bid.bidder?.companyName || 'Unknown',
            bidId: bid._id,
            unitPrice: bidItem.unitPrice,
            totalPrice: bidItem.totalPrice || (bidItem.unitPrice * bidItem.quantity),
            manufacturer: bidItem.manufacturer?.name || 'N/A',
            deliveryDays: bidItem.deliverySchedule?.leadTimeDays || 0,
            compliant: bidItem.technicalSpecs?.compliesWithTender !== false,
            equivalencyScore: bidItem.technicalSpecs?.equivalencyScore || 0,
            shelfLifeRemaining: bidItem.qualityMetrics?.shelfLife?.remainingMonths || 0
          });
        } else {
          itemRow.bids.push({
            bidderId: bid.bidder?._id,
            bidderName: bid.bidder?.companyName || 'Unknown',
            bidId: bid._id,
            unitPrice: null,
            totalPrice: null,
            compliant: false,
            note: 'Item not included in bid'
          });
        }
      });

      const validBids = itemRow.bids.filter(b => b.unitPrice !== null);
      const compliantBids = validBids.filter(b => b.compliant);
      
      if (compliantBids.length > 0) {
        itemRow.bestPrice = Math.min(...compliantBids.map(b => b.unitPrice));
        itemRow.bestBidder = compliantBids.find(b => b.unitPrice === itemRow.bestPrice)?.bidderName;
      }
      
      if (validBids.length > 0) {
        const allPrices = validBids.map(b => b.unitPrice);
        itemRow.averagePrice = allPrices.reduce((a, b) => a + b, 0) / allPrices.length;
        itemRow.priceRange = { min: Math.min(...allPrices), max: Math.max(...allPrices) };
      }

      return itemRow;
    });

    // Rankings
    const rankings = bids.map((bid, index) => ({
      rank: index + 1,
      bidderName: bid.bidder?.companyName || 'Unknown',
      bidId: bid._id,
      weightedScore: bid.totalWeightedScore || 0,
      totalValue: bid.totalBidValue,
      aiRecommendation: bid.aiAnalysis?.recommendation || null
    }));

    const aiInsights = {
      topPerformer: rankings[0] || null,
      recommendationSummary: generateRecommendationSummary(bids, tender)
    };

    res.json({
      success: true,
      data: {
        tenderInfo,
        bidders,
        itemComparison,
        rankings,
        aiInsights,
        totalBids: bids.length,
        evaluationCriteria: tender.evaluationCriteria
      }
    });

  } catch (error) {
    console.error('Comparison matrix error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// POST /api/bids/export-comparison/:tenderId
// ============================================
router.post('/export-comparison/:tenderId', protect, async (req, res) => {
  try {
    const { tenderId } = req.params;
    const { format = 'pdf', includeAIInsights = true } = req.body;

    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    const bids = await Bid.find({ tender: tenderId })
      .populate('bidder', 'companyName registrationNumber')
      .sort('-totalWeightedScore');

    const exportData = {
      title: `Bid Comparison Report - ${tender.tenderNumber}`,
      generatedAt: new Date().toISOString(),
      tender: {
        number: tender.tenderNumber,
        title: tender.title,
        department: tender.department,
        totalItems: tender.items.length,
        totalBudget: tender.budget?.totalEstimated || 0
      },
      bidders: bids.map(bid => ({
        name: bid.bidder?.companyName || 'Unknown',
        bidNumber: bid.bidNumber,
        totalValue: bid.totalBidValue,
        scores: {
          technical: bid.technicalScore,
          financial: bid.financialScore,
          delivery: bid.deliveryScore,
          compliance: bid.complianceScore,
          weighted: bid.totalWeightedScore
        },
        status: bid.status
      })),
      rankings: bids.map((bid, i) => ({
        rank: i + 1,
        bidder: bid.bidder?.companyName,
        weightedScore: bid.totalWeightedScore,
        totalValue: bid.totalBidValue
      }))
    };

    if (includeAIInsights) {
      exportData.aiInsights = {
        recommendation: generateRecommendationSummary(bids, tender)
      };
    }

    res.json({ success: true, data: exportData });

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// GET /api/bids/tender/:tenderId
// ============================================
router.get('/tender/:tenderId', protect, async (req, res) => {
  try {
    const bids = await Bid.find({ tender: req.params.tenderId })
      .populate('bidder', 'companyName registrationNumber contactInfo')
      .select('bidNumber bidder totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore lineItems aiAnalysis createdAt submittedAt');
    
    res.json({ success: true, data: bids });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// GET /api/bids/tender/:tenderId/evaluation
// ============================================
router.get('/tender/:tenderId/evaluation', protect, async (req, res) => {
  try {
    const bids = await Bid.find({ tender: req.params.tenderId })
      .populate('bidder', 'companyName registrationNumber')
      .populate('evaluationDetails.technicalEvaluation.evaluator', 'fullName')
      .select('bidNumber bidder totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore evaluationDetails evaluationComments createdAt');

    res.json({ success: true, data: bids });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// POST /api/bids/:bidId/evaluate
// ============================================
// router.post('/:bidId/evaluate', protect, async (req, res) => {
//   try {
//     const { bidId } = req.params;
//     const { scores, comments, evaluationType } = req.body;
    
//     console.log('📝 Evaluate bid:', bidId, req.body); // Debug log

//     const bid = await Bid.findById(bidId);
//     if (!bid) {
//       return res.status(404).json({ success: false, message: 'Bid not found' });
//     }

//      // Update scores
//     if (scores) {
//       if (scores.technical !== undefined) bid.technicalScore = parseInt(scores.technical) || 0;
//       if (scores.financial !== undefined) bid.financialScore = parseInt(scores.financial) || 0;
//       if (scores.delivery !== undefined) bid.deliveryScore = parseInt(scores.delivery) || 0;
//       if (scores.compliance !== undefined) bid.complianceScore = parseInt(scores.compliance) || 0;
//     }

//      // Calculate weighted score
//     const tender = await Tender.findById(bid.tender);
//     if (tender) {
//       const weights = tender.evaluationCriteria;
//       bid.totalWeightedScore = 
//         ((bid.technicalScore * weights.technicalWeight) / 100) +
//         ((bid.financialScore * weights.financialWeight) / 100) +
//         ((bid.deliveryScore * weights.deliveryWeight) / 100) +
//         ((bid.complianceScore * weights.complianceWeight) / 100);
//     }

//      // Add evaluation comment
    
//      if (comments?.general) {
//       bid.evaluationComments.push({
//         user: req.user._id,
//         comment: comments.general,
//         timestamp: new Date(),
//         category: evaluationType?.toUpperCase() || 'GENERAL'
//       });
//     }

//     // if (evaluationType === 'technical') {
//     //   bid.technicalScore = calculateCategoryScore(scores);
//     //   bid.evaluationDetails.technicalEvaluation = {
//     //     score: bid.technicalScore,
//     //     evaluator: req.user._id,
//     //     evaluatedAt: new Date(),
//     //     comments: comments?.technical || ''
//     //   };
//     // } else if (evaluationType === 'financial') {
//     //   bid.financialScore = calculateCategoryScore(scores);
//     //   bid.evaluationDetails.financialEvaluation = {
//     //     score: bid.financialScore,
//     //     evaluator: req.user._id,
//     //     evaluatedAt: new Date(),
//     //     comments: comments?.financial || ''
//     //   };
//     // } else if (evaluationType === 'delivery') {
//     //   bid.deliveryScore = calculateCategoryScore(scores);
//     //   bid.evaluationDetails.deliveryEvaluation = {
//     //     score: bid.deliveryScore,
//     //     evaluator: req.user._id,
//     //     evaluatedAt: new Date(),
//     //     comments: comments?.delivery || ''
//     //   };
//     // } else if (evaluationType === 'compliance') {
//     //   bid.complianceScore = calculateCategoryScore(scores);
//     //   bid.evaluationDetails.complianceEvaluation = {
//     //     score: bid.complianceScore,
//     //     evaluator: req.user._id,
//     //     evaluatedAt: new Date(),
//     //     comments: comments?.compliance || ''
//     //   };
//     // }

//     await bid.calculateScores();

//     console.log('✅ Evaluation saved:', bid.totalWeightedScore); // Debug
   

//     await bid.save();

//     res.json({ success: true, data: bid, message: 'Evaluation saved' });

//   } catch (error) {
//     res.status(500).json({ success: false, message: error.message });
//   }
// });
router.post('/:bidId/evaluate', protect, async (req, res) => {
  try {
    const { bidId } = req.params;
    const { scores, comments } = req.body;

    console.log('📝 Evaluate bid:', bidId);

    if (!mongoose.Types.ObjectId.isValid(bidId)) {
      return res.status(400).json({ success: false, message: 'Invalid bid ID' });
    }

    const bid = await Bid.findById(bidId);
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // ✅ Update scores with validation
    if (scores) {
      if (scores.technical !== undefined && !isNaN(scores.technical)) {
        bid.technicalScore = Math.min(100, Math.max(0, parseInt(scores.technical)));
      }
      if (scores.financial !== undefined && !isNaN(scores.financial)) {
        bid.financialScore = Math.min(100, Math.max(0, parseInt(scores.financial)));
      }
      if (scores.delivery !== undefined && !isNaN(scores.delivery)) {
        bid.deliveryScore = Math.min(100, Math.max(0, parseInt(scores.delivery)));
      }
      if (scores.compliance !== undefined && !isNaN(scores.compliance)) {
        bid.complianceScore = Math.min(100, Math.max(0, parseInt(scores.compliance)));
      }
    }

    // ✅ Calculate weighted score
    try {
      const tender = await Tender.findById(bid.tender);
      if (tender && tender.evaluationCriteria) {
        const w = tender.evaluationCriteria;
        bid.totalWeightedScore = 
          ((bid.technicalScore || 0) * (w.technicalWeight || 40) / 100) +
          ((bid.financialScore || 0) * (w.financialWeight || 40) / 100) +
          ((bid.deliveryScore || 0) * (w.deliveryWeight || 10) / 100) +
          ((bid.complianceScore || 0) * (w.complianceWeight || 10) / 100);
      } else {
        // Default equal weights if tender not found
        bid.totalWeightedScore = 
          (bid.technicalScore + bid.financialScore + bid.deliveryScore + bid.complianceScore) / 4;
      }
    } catch (calcError) {
      console.error('Weighted score calc error:', calcError);
      bid.totalWeightedScore = 
        (bid.technicalScore + bid.financialScore + bid.deliveryScore + bid.complianceScore) / 4;
    }

    // ✅ Add comment safely
    if (comments?.general) {
      if (!bid.evaluationComments) bid.evaluationComments = [];
      bid.evaluationComments.push({
        user: req.user._id,
        comment: String(comments.general),
        timestamp: new Date(),
        category: 'GENERAL'
      });
    }

    // ✅ Save with error handling
    await bid.save();

    console.log('✅ Evaluation saved. Weighted score:', bid.totalWeightedScore);

    res.json({ 
      success: true, 
      data: bid, 
      message: 'Evaluation saved successfully' 
    });

  } catch (error) {
    console.error('❌ Evaluate error:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      message: error.message || 'Failed to save evaluation' 
    });
  }
});

// ============================================
// POST /api/bids/:bidId/withdraw
// ============================================
router.post('/:bidId/withdraw', protect, async (req, res) => {
  try {
    const { bidId } = req.params;
    const { reason } = req.body;

    const bid = await Bid.findById(bidId);
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    if (bid.status !== 'SUBMITTED') {
      return res.status(400).json({ success: false, message: 'Only submitted bids can be withdrawn' });
    }

    bid.status = 'WITHDRAWN';
    bid.auditTrail.push({
      action: 'WITHDRAWN',
      user: req.user._id,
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
});

// ============================================
// POST /api/bids/:bidId/submit - Submit draft
// ============================================
router.post('/:bidId/submit', protect, async (req, res) => {
  try {
    const { bidId } = req.params;

    const bid = await Bid.findById(bidId);
    if (!bid) return res.status(404).json({ success: false, message: 'Bid not found' });
    if (bid.status !== 'DRAFT') return res.status(400).json({ success: false, message: 'Only drafts can be submitted' });
    if (!bid.lineItems?.length) return res.status(400).json({ success: false, message: 'At least one line item required' });

    bid.status = 'SUBMITTED';
    bid.submittedAt = new Date();
    await bid.save();

    const tender = await Tender.findById(bid.tender);
    if (tender) await tender.updateBidStatistics();

    await bid.populate('bidder', 'companyName registrationNumber');
    res.json({ success: true, data: bid, message: 'Bid submitted' });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// GET /api/bids/:bidId - Get single bid (LAST)
// ============================================
router.get('/:bidId', protect, async (req, res) => {
  try {
    const bid = await Bid.findById(req.params.bidId)
      .populate('bidder', 'companyName registrationNumber contactInfo primaryContact certifications')
      .populate('tender', 'tenderNumber title department items evaluationCriteria');

    if (!bid) return res.status(404).json({ success: false, message: 'Bid not found' });
    res.json({ success: true, data: bid });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
// GET /api/bids/my-bid/:tenderId - Get current bidder's bid for a tender
router.get('/my-bid/:tenderId', protect, async (req, res) => {
s.status(500).json({ success: false, message: error.message });
  try {
    const { tenderId } = req.params;
    const userId = req.user._id;
    const userEmail = req.user.email;

    console.log('🔍 Getting my bid for tender:', tenderId);
    console.log('👤 User:', { userId, userEmail, role: req.user.role });

    // ============================================
    // METHOD 1: Find bid by submittedBy (if user submitted it)
    // ============================================
    let bid = await Bid.findOne({
      tender: tenderId,
      submittedBy: userId
    }).select('bidNumber totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore lineItems createdAt submittedAt')
      .populate('tender', 'tenderNumber title');

    if (bid) {
      console.log('✅ Found bid by submittedBy');
      return res.json({ success: true, data: bid });
    }

    // ============================================
    // METHOD 2: Find bidder by user email
    // ============================================
    const bidder = await Bidder.findOne({
      $or: [
        { 'primaryContact.email': userEmail },
        { 'contactInfo.email': userEmail },
        { registeredBy: userId }
      ]
    });

    if (bidder) {
      console.log('📋 Found bidder:', bidder.companyName);
      
      bid = await Bid.findOne({
        tender: tenderId,
        bidder: bidder._id
      }).select('bidNumber totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore lineItems createdAt submittedAt')
        .populate('tender', 'tenderNumber title');

      if (bid) {
        console.log('✅ Found bid by bidder ID');
        return res.json({ success: true, data: bid });
      }
    }

    // ============================================
    // METHOD 3: Find ALL bids for this tender and check line items
    // ============================================
    const allBids = await Bid.find({ tender: tenderId })
      .select('bidNumber totalBidValue status technicalScore financialScore deliveryScore complianceScore totalWeightedScore lineItems createdAt submittedAt bidder submittedBy')
      .populate('tender', 'tenderNumber title');

    // Check if any bid has this user as submittedBy
    for (const b of allBids) {
      if (b.submittedBy?.toString() === userId.toString()) {
        console.log('✅ Found bid in all bids by submittedBy');
        return res.json({ success: true, data: b });
      }
    }

    console.log('❌ No bid found for this user');
    return res.json({ success: true, data: null });

  } catch (error) {
    console.error('Get my bid error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/bids/my-bids - Get all bids by current bidder
router.get('/my-bids', protect, async (req, res) => {
   try {
    const userId = req.user._id;
    const userEmail = req.user.email;

    console.log('🔍 Getting all my bids for user:', userEmail);

    // Find by submittedBy first
    let bids = await Bid.find({ submittedBy: userId })
      .populate('tender', 'tenderNumber title department status timeline')
      .sort({ createdAt: -1 });

    if (bids.length > 0) {
      console.log('✅ Found bids by submittedBy:', bids.length);
      return res.json({ success: true, data: bids });
    }

    // Find by bidder email
    const bidder = await Bidder.findOne({
      $or: [
        { 'primaryContact.email': userEmail },
        { 'contactInfo.email': userEmail },
        { registeredBy: userId }
      ]
    });

    if (bidder) {
      bids = await Bid.find({ bidder: bidder._id })
        .populate('tender', 'tenderNumber title department status timeline')
        .sort({ createdAt: -1 });
      
      console.log('✅ Found bids by bidder:', bids.length);

      return res.json({ success: true, data: bids });

 }

    console.log('❌ No bids found');
    return res.json({ success: true, data: [] });

  } catch (error) {
    console.error('Get my bids error:', error);
    res.status(500).json({ success: false, message: error.message });
  }

    });


// GET /api/bids/my-won-bids - Get tenders won by current bidder
router.get('/my-won-bids', protect, async (req, res) => {
  try {
    const bidder = await Bidder.findOne({ 
      $or: [
        { 'primaryContact.email': req.user.email },
        { registeredBy: req.user._id }
      ]
    });

    if (!bidder) {
      return res.json({ success: true, data: [] });
    }

    const wonBids = await Bid.find({ 
      bidder: bidder._id, 
      status: 'AWARDED' 
    })
      .populate('tender', 'tenderNumber title department awardDetails')
      .select('bidNumber totalBidValue lineItems status tender createdAt');

    res.json({ success: true, data: wonBids });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============================================
// Helper Functions
// ============================================
function calculateCategoryScore(scores) {
  if (!scores || Object.keys(scores).length === 0) return 0;
  const values = Object.values(scores).filter(v => typeof v === 'number');
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

function generateRecommendationSummary(bids, tender) {
  if (!bids?.length) return 'No bids available.';
  const topBid = bids[0];
  if (topBid.totalWeightedScore >= 85) return `Strongly recommend ${topBid.bidder?.companyName}.`;
  if (topBid.totalWeightedScore >= 70) return `${topBid.bidder?.companyName} leads. Consider clarification.`;
  return 'Committee review recommended.';
}

export default router;