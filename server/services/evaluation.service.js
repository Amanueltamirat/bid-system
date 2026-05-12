import Bid from '../models/Bid.js';
import Tender from '../models/Tender.js';

class EvaluationService {
  /**
   * Calculate technical score for a bid
   */
  static calculateTechnicalScore(bid, tenderItems) {
    if (!bid.lineItems || bid.lineItems.length === 0) return 0;

    let totalScore = 0;
    const maxScorePerItem = 100 / tenderItems.length;

    bid.lineItems.forEach((bidItem, index) => {
      const tenderItem = tenderItems[index];
      if (!tenderItem) return;

      let itemScore = 0;

      // Compliance check (40% of item score)
      if (bidItem.technicalSpecs?.compliesWithTender) {
        itemScore += maxScorePerItem * 0.4;
      }

      // Specifications match (30% of item score)
      if (bidItem.manufacturer?.name && bidItem.manufacturer.name !== 'N/A') {
        itemScore += maxScorePerItem * 0.3;
      }

      // Quality certifications (20% of item score)
      if (bidItem.regulatoryInfo?.isoCertificates?.length > 0) {
        itemScore += maxScorePerItem * 0.2;
      }

      // Additional features (10% of item score)
      if (bidItem.qualityMetrics?.warrantyMonths > 12) {
        itemScore += maxScorePerItem * 0.1;
      }

      totalScore += itemScore;
    });

    return Math.min(100, Math.round(totalScore));
  }

  /**
   * Calculate financial score for a bid
   */
  static calculateFinancialScore(bid, allBids) {
    if (!bid.totalBidValue || bid.totalBidValue <= 0) return 0;

    const values = allBids.map(b => b.totalBidValue).filter(v => v > 0);
    const lowestBid = Math.min(...values);
    
    return Math.round((lowestBid / bid.totalBidValue) * 100);
  }

  /**
   * Calculate delivery score for a bid
   */
  static calculateDeliveryScore(bid) {
    if (!bid.lineItems || bid.lineItems.length === 0) return 0;

    const avgLeadTime = bid.lineItems.reduce((sum, item) => 
      sum + (item.deliverySchedule?.leadTimeDays || 30), 0
    ) / bid.lineItems.length;

    // Score decreases as lead time increases
    if (avgLeadTime <= 7) return 100;
    if (avgLeadTime <= 14) return 90;
    if (avgLeadTime <= 21) return 75;
    if (avgLeadTime <= 30) return 60;
    if (avgLeadTime <= 45) return 40;
    return 20;
  }

  /**
   * Calculate compliance score for a bid
   */
  static calculateComplianceScore(bid) {
    let score = 0;

    // Required documents check (40%)
    if (bid.complianceDocuments && bid.complianceDocuments.length > 0) {
      const verifiedDocs = bid.complianceDocuments.filter(d => d.verifiedByAI);
      score += (verifiedDocs.length / bid.complianceDocuments.length) * 40;
    }

    // Regulatory compliance (30%)
    const compliantItems = bid.lineItems?.filter(
      item => item.technicalSpecs?.compliesWithTender
    ).length || 0;
    score += (compliantItems / (bid.lineItems?.length || 1)) * 30;

    // Certifications (20%)
    const hasFDA = bid.lineItems?.some(
      item => item.regulatoryInfo?.fdaRegistration
    );
    const hasCE = bid.lineItems?.some(
      item => item.regulatoryInfo?.ceMarkNumber
    );
    if (hasFDA) score += 10;
    if (hasCE) score += 10;

    // Quality standards (10%)
    const hasISO = bid.lineItems?.some(
      item => item.regulatoryInfo?.isoCertificates?.length > 0
    );
    if (hasISO) score += 10;

    return Math.min(100, Math.round(score));
  }

  /**
   * Calculate total weighted score
   */
  static calculateTotalWeightedScore(bid, criteria) {
    if (!criteria) return 0;

    const weights = {
      technical: criteria.technicalWeight || 40,
      financial: criteria.financialWeight || 40,
      delivery: criteria.deliveryWeight || 10,
      compliance: criteria.complianceWeight || 10
    };

    const totalWeighted = 
      (bid.technicalScore * weights.technical / 100) +
      (bid.financialScore * weights.financial / 100) +
      (bid.deliveryScore * weights.delivery / 100) +
      (bid.complianceScore * weights.compliance / 100);

    return Math.round(totalWeighted * 10) / 10;
  }

  /**
   * Evaluate all bids for a tender
   */
  static async evaluateAllBids(tenderId) {
    try {
      const tender = await Tender.findById(tenderId);
      if (!tender) throw new Error('Tender not found');

      const bids = await Bid.find({ tender: tenderId, status: { $ne: 'DRAFT' } });

      for (const bid of bids) {
        bid.technicalScore = this.calculateTechnicalScore(bid, tender.items);
        bid.financialScore = this.calculateFinancialScore(bid, bids);
        bid.deliveryScore = this.calculateDeliveryScore(bid);
        bid.complianceScore = this.calculateComplianceScore(bid);
        bid.totalWeightedScore = this.calculateTotalWeightedScore(
          bid, 
          tender.evaluationCriteria
        );

        await bid.save();
      }

      return bids;
    } catch (error) {
      console.error('Evaluate all bids error:', error);
      throw error;
    }
  }

  /**
   * Generate evaluation report
   */
  static generateEvaluationReport(bids, tender) {
    const report = {
      tenderInfo: {
        number: tender.tenderNumber,
        title: tender.title,
        department: tender.department,
        totalItems: tender.items.length,
        totalBudget: tender.budget?.totalEstimated || 0
      },
      criteria: tender.evaluationCriteria,
      generatedAt: new Date().toISOString(),
      rankings: bids
        .sort((a, b) => b.totalWeightedScore - a.totalWeightedScore)
        .map((bid, index) => ({
          rank: index + 1,
          bidder: bid.bidder?.companyName || 'Unknown',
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
      summary: {
        totalBids: bids.length,
        averageScore: bids.reduce((sum, b) => sum + b.totalWeightedScore, 0) / bids.length,
        highestScore: Math.max(...bids.map(b => b.totalWeightedScore)),
        lowestBid: Math.min(...bids.map(b => b.totalBidValue)),
        highestBid: Math.max(...bids.map(b => b.totalBidValue))
      }
    };

    return report;
  }
}

export default EvaluationService;