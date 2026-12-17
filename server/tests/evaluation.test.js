import EvaluationService from '../services/evaluation.service.js';

describe('Evaluation Service - Business Logic', () => {
  
  describe('calculateTechnicalScore', () => {
    // Mock 2 items, so max score per item is 50.
    const mockTenderItems = [{ id: 1 }, { id: 2 }];

    it('should return 100 for a perfectly compliant bid', () => {
      const perfectBid = {
        lineItems: [
          {
            technicalSpecs: { compliesWithTender: true },
            manufacturer: { name: 'Siemens' },
            regulatoryInfo: { isoCertificates: ['ISO9001'] },
            qualityMetrics: { warrantyMonths: 24 }
          },
          {
            technicalSpecs: { compliesWithTender: true },
            manufacturer: { name: 'Philips' },
            regulatoryInfo: { isoCertificates: ['ISO9001'] },
            qualityMetrics: { warrantyMonths: 24 }
          }
        ]
      };

      const score = EvaluationService.calculateTechnicalScore(perfectBid, mockTenderItems);
      expect(score).toEqual(100);
    });

    it('should deduct points for missing compliance and specs', () => {
      const badBid = {
        lineItems: [
          {
            technicalSpecs: { compliesWithTender: false }, // Misses 40% (20 pts)
            manufacturer: { name: 'N/A' },                 // Misses 30% (15 pts)
            regulatoryInfo: {},                            // Misses 20% (10 pts)
            qualityMetrics: { warrantyMonths: 12 }         // Misses 10% (5 pts)
          },
          {
            technicalSpecs: { compliesWithTender: true },  // Gets 40% (20 pts)
            manufacturer: { name: 'Philips' },             // Gets 30% (15 pts)
            regulatoryInfo: { isoCertificates: ['ISO'] },  // Gets 20% (10 pts)
            qualityMetrics: { warrantyMonths: 12 }         // Misses 10% (0 pts)
          }
        ]
      };

      // Item 1 gets 0, Item 2 gets 45. Total = 45.
      const score = EvaluationService.calculateTechnicalScore(badBid, mockTenderItems);
      expect(score).toEqual(45);
    });

    it('should return 0 if there are no line items', () => {
      expect(EvaluationService.calculateTechnicalScore({ lineItems: [] }, mockTenderItems)).toEqual(0);
    });
  });

  describe('calculateFinancialScore', () => {
    it('should give 100 to the lowest bid', () => {
      const allBids = [{ totalBidValue: 1000 }, { totalBidValue: 2000 }];
      const lowestBid = { totalBidValue: 1000 };
      
      const score = EvaluationService.calculateFinancialScore(lowestBid, allBids);
      expect(score).toEqual(100);
    });

    it('should give 50 to a bid that is double the lowest', () => {
      const allBids = [{ totalBidValue: 1000 }, { totalBidValue: 2000 }];
      const doubleBid = { totalBidValue: 2000 };
      
      const score = EvaluationService.calculateFinancialScore(doubleBid, allBids);
      expect(score).toEqual(50);
    });
  });

  describe('calculateDeliveryScore', () => {
    it('should return 100 for lead time <= 7 days', () => {
      const bid = { lineItems: [{ deliverySchedule: { leadTimeDays: 5 } }] };
      expect(EvaluationService.calculateDeliveryScore(bid)).toEqual(100);
    });

    it('should return 75 for lead time <= 21 days', () => {
      const bid = { lineItems: [{ deliverySchedule: { leadTimeDays: 20 } }] };
      expect(EvaluationService.calculateDeliveryScore(bid)).toEqual(75);
    });

    it('should return 20 for lead time > 45 days', () => {
      const bid = { lineItems: [{ deliverySchedule: { leadTimeDays: 60 } }] };
      expect(EvaluationService.calculateDeliveryScore(bid)).toEqual(20);
    });
  });

  describe('calculateTotalWeightedScore', () => {
    it('should calculate the correct weighted math', () => {
      const bid = {
        technicalScore: 80,
        financialScore: 90,
        deliveryScore: 100,
        complianceScore: 100
      };
      
      const criteria = {
        technicalWeight: 40,
        financialWeight: 40,
        deliveryWeight: 10,
        complianceWeight: 10
      };

      // Math: (80*0.4) + (90*0.4) + (100*0.1) + (100*0.1)
      // 32 + 36 + 10 + 10 = 88
      const score = EvaluationService.calculateTotalWeightedScore(bid, criteria);
      expect(score).toEqual(88);
    });
  });

});