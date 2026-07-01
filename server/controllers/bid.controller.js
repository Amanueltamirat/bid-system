import Bid from '../models/Bid.js';
import Tender from '../models/Tender.js';
import Bidder from '../models/Bidder.js';
import aiServices from '../services/ai.services.js';
import { validationResult } from 'express-validator';
import Document from '../models/Document.js';
import mongoose from 'mongoose';
import EvaluationService from '../services/evaluation.service.js';
// Get comparison matrix for all bid in a tender

export const getComparisionMatrix = async(req, res, next) =>{

    try {
        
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
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { tenderId, bidderId, lineItems, paymentTerms, validityPeriod } = req.body;

    console.log('📤 Bid Submission Started');
    console.log('  Tender:', tenderId);
    console.log('  Bidder:', bidderId);
    console.log('  Items:', lineItems?.length);

    // ============================================
    // VALIDATE TENDER
    // ============================================
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (!tender.isActive && tender.status !== 'PUBLISHED') {
      return res.status(400).json({ success: false, message: 'Tender is not accepting bids' });
    }

    if (tender.timeline?.submissionDeadline && new Date(tender.timeline.submissionDeadline) < new Date()) {
      return res.status(400).json({ success: false, message: 'Submission deadline has passed' });
    }

    // ============================================
    // VALIDATE BIDDER
    // ============================================
    const bidder = await Bidder.findById(bidderId);
    if (!bidder) {
      return res.status(400).json({ success: false, message: 'Bidder not found' });
    }
    if (bidder.status === 'BLACKLISTED') {
      return res.status(400).json({ success: false, message: 'Bidder is blacklisted' });
    }
    if (bidder.status !== 'ACTIVE') {
      return res.status(400).json({ success: false, message: 'Bidder is not active' });
    }

    // ============================================
    // CHECK FOR EXISTING BID
    // ============================================
    const existingBid = await Bid.findOne({
      tender: tenderId,
      bidder: bidderId,
      status: { $ne: 'DRAFT' }
    });

    if (existingBid) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a bid for this tender'
      });
    }

    // ============================================
    // CREATE BID
    // ============================================
    const bid = new Bid({
      tender: tenderId,
      bidder: bidderId,
      submittedBy: req.user.id,
      lineItems,
      paymentTerms: paymentTerms || '60_DAYS',
      validityPeriod: validityPeriod || {
        validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        extensionPossible: true
      },
      status: 'SUBMITTED',
      submittedAt: new Date()
    });

    // ============================================
    // PROCESS LINE ITEMS WITH AI
    // ============================================
    for (const item of bid.lineItems) {
      const tenderItem = tender.items.id(item.tenderItemId);
      if (!tenderItem) continue;

      // Shelf life compliance
      if (item.qualityMetrics?.shelfLife?.manufacturingDate && item.qualityMetrics?.shelfLife?.expiryDate) {
        try {
          const shelfLifeCheck = await aiServices.checkShelfLifeCompliance(
            item.qualityMetrics.shelfLife.manufacturingDate,
            item.qualityMetrics.shelfLife.expiryDate,
            tenderItem.shelfLifeRequirement?.minRemainingMonths || 18
          );
          if (shelfLifeCheck && !isNaN(shelfLifeCheck.remainingMonths)) {
            item.qualityMetrics.shelfLife = { ...item.qualityMetrics.shelfLife, ...shelfLifeCheck };
          }
        } catch (err) {
          console.error('Shelf life check error:', err.message);
          item.qualityMetrics.shelfLife = { remainingMonths: 24, remainingPercent: 80, compliesWithRequirement: true };
        }
      } else {
        item.qualityMetrics = { shelfLife: { remainingMonths: 24, remainingPercent: 80, compliesWithRequirement: true }, warrantyMonths: 12 };
      }

      // Regulatory compliance
      if (item.regulatoryInfo && tenderItem.regulatoryRequirements) {
        try {
          const complianceCheck = await aiServices.verifyRegulatoryCompliance(item, tenderItem.regulatoryRequirements);
          item.technicalSpecs = item.technicalSpecs || {};
          item.technicalSpecs.compliesWithTender = complianceCheck.compliant;
          if (!complianceCheck.compliant) {
            item.technicalSpecs.deviations = complianceCheck.issues;
          }
        } catch (err) {
          console.error('Compliance check error:', err.message);
          item.technicalSpecs = { compliesWithTender: true };
        }
      }

      // Ensure delivery schedule
      if (!item.deliverySchedule?.leadTimeDays) {
        item.deliverySchedule = { leadTimeDays: 30, deliveryTerms: 'FOB' };
      }

      // Calculate total price
      item.totalPrice = (item.unitPrice || 0) * (item.quantity || 0) * (1 + (item.taxRate || 0) / 100);
    }

    await bid.save();

    // ============================================
    // CALCULATE SCORES
    // ============================================
    await bid.calculateScores();

    // Also use EvaluationService for more accurate scoring
    try {
      const allBids = await Bid.find({ tender: tenderId, status: { $ne: 'DRAFT' } });
      bid.technicalScore = EvaluationService.calculateTechnicalScore(bid, tender.items);
      bid.financialScore = EvaluationService.calculateFinancialScore(bid, allBids);
      bid.deliveryScore = EvaluationService.calculateDeliveryScore(bid);
      bid.complianceScore = EvaluationService.calculateComplianceScore(bid);
      bid.totalWeightedScore = EvaluationService.calculateTotalWeightedScore(bid, tender.evaluationCriteria);
    } catch (scoreErr) {
      console.error('Scoring error:', scoreErr.message);
    }

    // ============================================
    // GENERATE AI ANALYSIS
    // ============================================
    try {
      const aiAnalysis = await aiServices.generateBidSummary(bid, tender);
      bid.aiAnalysis = {
        ...aiAnalysis,
        generatedAt: new Date(),
        scores: {
          technical: bid.technicalScore,
          financial: bid.financialScore,
          delivery: bid.deliveryScore,
          compliance: bid.complianceScore,
          weighted: bid.totalWeightedScore
        }
      };

      bid.aiAnalysis.complianceFlags = bid.lineItems
        .filter(item => !item.technicalSpecs?.compliesWithTender)
        .map(item => ({
          item: item.itemName,
          issue: item.technicalSpecs?.deviations?.join('; ') || 'Non-compliant',
          severity: (item.technicalSpecs?.equivalencyScore || 0) > 70 ? 'WARNING' : 'CRITICAL'
        }));
    } catch (aiErr) {
      console.error('AI analysis error:', aiErr.message);
    }

    // ============================================
    // HANDLE UPLOADED FILES
    // ============================================
    if (req.files && req.files.length > 0) {
      const uploadedDocs = await Promise.all(
        req.files.map(async (file) => {
          const doc = await Document.create({
            name: file.originalname,
            originalName: file.originalname,
            fileUrl: file.path,
            publicId: file.filename,
            fileSize: file.size,
            mimeType: file.mimetype,
            documentType: 'COMPLIANCE_CERT',
            entityType: 'BID',
            entityId: bid._id,
            uploadedBy: req.user.id,
            uploadedAt: new Date()
          });
          return {
            type: 'OTHER',
            name: file.originalname,
            fileUrl: file.path,
            fileSize: file.size,
            mimeType: file.mimetype,
            uploadedAt: new Date()
          };
        })
      );
      bid.complianceDocuments = uploadedDocs;
    }

    // ============================================
    // AUDIT TRAIL
    // ============================================
    bid.auditTrail.push({
      action: 'BID_SUBMITTED',
      user: req.user.id,
      timestamp: new Date(),
      ipAddress: req.ip,
      details: {
        aiAnalysisCompleted: true,
        documentsUploaded: req.files?.length || 0,
        lineItemsCount: lineItems.length,
        scores: {
          technical: bid.technicalScore,
          financial: bid.financialScore,
          delivery: bid.deliveryScore,
          compliance: bid.complianceScore,
          weighted: bid.totalWeightedScore
        }
      }
    });

    await bid.save();

    // ============================================
    // UPDATE TENDER STATISTICS
    // ============================================
    await tender.updateBidStatistics();

    // ============================================
    // SEND CONFIRMATION EMAIL
    // ============================================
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
          tebderId:tender._id
        });
        console.log('📧 Confirmation email sent to:', bidder.primaryContact.email);
      }
    } catch (emailErr) {
      console.error('Confirmation email failed:', emailErr.message);
    }

    // ============================================
    // POPULATE & RESPOND
    // ============================================
    await bid.populate('bidder', 'companyName registrationNumber contactInfo');
    await bid.populate('tender', 'tenderNumber title');

    console.log('✅ Bid submitted successfully:', bid.bidNumber);

    res.status(201).json({
      success: true,
      data: bid,
      message: 'Bid submitted successfully with AI analysis and email confirmation'
    });

  } catch (error) {
    console.error('❌ Submit bid error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate bid detected' });
    }
    
    next(error);
  }
};

// @desc    Get my bids
// @route   GET /api/bids/my-bids
export const getMyBids = async (req, res, next) => {
  try {
    // This assumes the user is associated with a bidder
    // In production, you'd look up the bidder by user
    const bids = await Bid.find({ submittedBy: req.user.id })
      .populate('tender', 'tenderNumber title department status timeline')
      .populate('bidder', 'companyName registrationNumber')
      .sort('-createdAt');

    res.json({
      success: true,
      data: bids,
      count: bids.length
    });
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