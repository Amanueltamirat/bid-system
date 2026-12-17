import mongoose from 'mongoose';
import EvaluationService from '../services/evaluation.service.js';
import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';

describe('Evaluation Service - Database Integration', () => {
  
  it('should evaluate all bids and save the scores to the database', async () => {
    // 1. Create a dummy Tender with ALL required fields
    const tender = await Tender.create({
      tenderNumber: 'TND-2024-001',
      title: 'Medical Supplies Procurement',
      department: 'PROCUREMENT',
      status: 'PUBLISHED',
      createdBy: new mongoose.Types.ObjectId(), 
      timeline: {
        submissionDeadline: new Date(Date.now() + 86400000) 
      },
      items: [
        {
          itemName: 'Surgical Masks',
          itemCode: 'MASK-001',
          category: 'MEDICAL_DEVICE',
          quantity: 1000,
          unit: 'Boxes',
          estimatedBudget: 500
        },
        {
          itemName: 'Nitrile Gloves',
          itemCode: 'GLV-001',
          category: 'MEDICAL_DEVICE',
          quantity: 500,
          unit: 'Boxes',
          estimatedBudget: 500
        }
      ],
      evaluationCriteria: {
        technicalWeight: 40,
        financialWeight: 40,
        deliveryWeight: 10,
        complianceWeight: 10
      }
    });

    const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // 2. Create Bid 1 (The PERFECT winner)
    const bid1 = await Bid.create({
      tender: tender._id,
      bidNumber: 'BID-001',
      bidder: new mongoose.Types.ObjectId(),
      totalBidValue: 1000,
      status: 'SUBMITTED',
      validityPeriod: { validUntil }, 
      complianceDocuments: [{ 
        verifiedByAI: true,
        fileUrl: 'https://cloudinary.com/test.pdf', // 👈 ADDED
        name: 'ISO Certificate',                   // 👈 ADDED
        type: 'ISO_CERT'                        // 👈 ADDED
      }], 
      lineItems: [
        {
          tenderItemId: tender.items[0]._id,
          itemName: 'Surgical Masks',
          itemCode: 'MASK-001',
          quantity: 1000,
          unitPrice: 0.5,
          technicalSpecs: { compliesWithTender: true },
          manufacturer: { name: 'Siemens', country: 'Germany' },
          regulatoryInfo: { 
            isoCertificates: ['ISO9001'],
            fdaRegistration: 'FDA-123',
            ceMarkNumber: 'CE-456'
          },
          qualityMetrics: { warrantyMonths: 24 },
          deliverySchedule: { leadTimeDays: 10 }
        },
        {
          tenderItemId: tender.items[1]._id,
          itemName: 'Nitrile Gloves',
          itemCode: 'GLV-001',
          quantity: 500,
          unitPrice: 1.0,
          technicalSpecs: { compliesWithTender: true },
          manufacturer: { name: 'Siemens', country: 'Germany' }, 
          regulatoryInfo: { 
            isoCertificates: ['ISO9001'],
            fdaRegistration: 'FDA-123',
            ceMarkNumber: 'CE-456'
          },
          qualityMetrics: { warrantyMonths: 24 },
          deliverySchedule: { leadTimeDays: 10 }
        }
      ]
    });

    // 3. Create Bid 2 (The runner-up - lower compliance)
    const bid2 = await Bid.create({
      tender: tender._id,
      bidNumber: 'BID-002',
      bidder: new mongoose.Types.ObjectId(),
      totalBidValue: 2000,
      status: 'SUBMITTED',
      validityPeriod: { validUntil },
      // No compliance documents provided
      lineItems: [
        {
          tenderItemId: tender.items[0]._id,
          itemName: 'Surgical Masks',
          itemCode: 'MASK-001',
          quantity: 1000,
          unitPrice: 1.0,
          technicalSpecs: { compliesWithTender: true },
          manufacturer: { name: 'Philips', country: 'Netherlands' },
          regulatoryInfo: {}, 
          qualityMetrics: { warrantyMonths: 12 },
          deliverySchedule: { leadTimeDays: 30 }
        },
        {
          tenderItemId: tender.items[1]._id,
          itemName: 'Nitrile Gloves',
          itemCode: 'GLV-001',
          quantity: 500,
          unitPrice: 2.0,
          technicalSpecs: { compliesWithTender: true },
          manufacturer: { name: 'Philips', country: 'Netherlands' },
          regulatoryInfo: {},
          qualityMetrics: { warrantyMonths: 12 },
          deliverySchedule: { leadTimeDays: 30 }
        }
      ]
    });

    // 4. Run the evaluation service
    const evaluatedBids = await EvaluationService.evaluateAllBids(tender._id);

    // 5. Verify the results
    expect(evaluatedBids.length).toBe(2);

    const savedBid1 = await Bid.findById(bid1._id);
    const savedBid2 = await Bid.findById(bid2._id);

    // --- Technical Score Check ---
    expect(savedBid1.technicalScore).toBe(100);
    expect(savedBid2.technicalScore).toBe(70);

    // --- Financial Score Check ---
    expect(savedBid1.financialScore).toBe(100);
    expect(savedBid2.financialScore).toBe(50);

    // --- Delivery Score Check ---
    expect(savedBid1.deliveryScore).toBe(90);
    expect(savedBid2.deliveryScore).toBe(60);

    // --- Compliance Score Check ---
    // Bid 1: 40(docs) + 30(items) + 20(FDA/CE) + 10(ISO) = 100
    expect(savedBid1.complianceScore).toBe(100);
    // Bid 2: 0(docs) + 30(items) + 0(FDA/CE) + 0(ISO) = 30
    expect(savedBid2.complianceScore).toBe(30);

    // --- Total Weighted Score Check ---
    // Bid 1: (100*.4) + (100*.4) + (90*.1) + (100*.1) = 99
    expect(savedBid1.totalWeightedScore).toBe(99);
    // Bid 2: (70*.4) + (50*.4) + (60*.1) + (30*.1) = 57
    expect(savedBid2.totalWeightedScore).toBe(57);

    // 6. Ensure it correctly ranked Bid 1 as the winner
    const report = EvaluationService.generateEvaluationReport(evaluatedBids, tender);
    expect(report.rankings[0].bidNumber).toBe('BID-001');
    expect(report.rankings[0].scores.weighted).toBe(99);
  });
});