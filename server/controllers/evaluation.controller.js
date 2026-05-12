import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';
import mongoose from 'mongoose';

// @desc    Submit final evaluation
// @route   POST /api/tenders/:id/submit-evaluation
export const submitEvaluation = async (req, res) => {
  try {
    const { id } = req.params;
    const { bids: bidEvaluations, committeeNotes } = req.body;


    console.log('📝 Submitting final evaluation for tender:', id);
    console.log('Bids:', bidEvaluations?.length);

    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }

    const tender = await Tender.findById(id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Update each bid's evaluation
    if (bidEvaluations && Array.isArray(bidEvaluations)) {
      for (const evaluation of bidEvaluations) {
        const bid = await Bid.findById(evaluation.bidId);
        if (bid) {
          // Add final evaluation comment
          if (evaluation.comments?.final) {
            bid.evaluationComments.push({
              user: req.user._id,
              comment: evaluation.comments.final,
              timestamp: new Date(),
              category: 'GENERAL'
            });
          }

          // Update recommendation if provided
          if (evaluation.recommendation && evaluation.recommendation !== 'PENDING') {
            bid.evaluationComments.push({
              user: req.user._id,
              comment: `Recommendation: ${evaluation.recommendation}`,
              timestamp: new Date(),
              category: evaluation.recommendation
            });
          }

          await bid.save();
        }
      }
    }

    // Add committee notes to tender
    if (committeeNotes) {
      tender.committeeNotes = committeeNotes;
    }

    // Update tender status if not already under evaluation
    if (tender.status === 'UNDER_EVALUATION') {
      tender.status = 'UNDER_EVALUATION'; // Keep status or change as needed
      tender.timeline.evaluationEndDate = new Date();
    }

    // Add audit trail
    tender.auditTrail.push({
      action: 'EVALUATION_COMPLETED',
      user: req.user._id,
      timestamp: new Date(),
      details: { 
        bidsEvaluated: bidEvaluations?.length || 0,
        submittedBy: req.user.fullName 
      }
    });

    await tender.save();

    res.json({
      success: true,
      message: 'Final evaluation submitted successfully',
      data: {
        tender: tender._id,
        bidsEvaluated: bidEvaluations?.length || 0
      }
    });

  } catch (error) {
    console.error('Submit evaluation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};