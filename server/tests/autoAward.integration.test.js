import mongoose from 'mongoose';
import AutoAwardService from '../services/autoAward.service.js';
import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';
import Bidder from '../models/Bidder.js';

describe('AutoAward Service - Integration', () => {

  const createMockTender = async (deadline) => {
    return await Tender.create({
      tenderNumber: `TND-${Math.floor(Math.random() * 1000)}`,
      title: 'Emergency Supplies',
      department: 'PROCUREMENT',
      status: 'PUBLISHED',
      createdBy: new mongoose.Types.ObjectId(),
      timeline: { submissionDeadline: deadline },
      items: [
        {
          _id: new mongoose.Types.ObjectId(),
          itemName: 'Surgical Masks',
          itemCode: 'MASK-001',
          category: 'MEDICAL_DEVICE',
          quantity: 100,
          unit: 'Boxes',
          estimatedBudget: 500
        },
        {
          _id: new mongoose.Types.ObjectId(),
          itemName: 'Nitrile Gloves',
          itemCode: 'GLV-001',
          category: 'MEDICAL_DEVICE',
          quantity: 100,
          unit: 'Boxes',
          estimatedBudget: 500
        }
      ]
    });
  };

  const createMockBidder = async (name) => {
    return await Bidder.create({
      companyName: name,
      registrationNumber: `REG-${Math.floor(Math.random() * 10000)}`,
      type: 'MANUFACTURER', // Ensure this matches your Bidder model enum
      primaryContact: {
        name: `${name} Manager`,
        email: `${name.replace(/\s/g, '').toLowerCase()}@test.com`
      }
    });
  };

  it('should cancel the tender if no bids are received', async () => {
    const expiredDate = new Date();
    expiredDate.setDate(expiredDate.getDate() - 1);
    const tender = await createMockTender(expiredDate);

    const result = await AutoAwardService.autoAwardTender(tender);

    expect(result.status).toBe('cancelled');
    
    const updatedTender = await Tender.findById(tender._id);
    expect(updatedTender.status).toBe('CANCELLED');
    expect(updatedTender.cancellationReason).toBe('No bids received by deadline');
  });

  it('should award items to the lowest bidder per item', async () => {
    const tender = await createMockTender(new Date()); 
    const bidder1 = await createMockBidder('Alpha Medical');
    const bidder2 = await createMockBidder('Beta Supplies');

    const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    // Bid 1 (Alpha): Cheap Masks ($1), Expensive Gloves ($5)
    const bid1 = await Bid.create({
      tender: tender._id,
      bidNumber: 'BID-ALPHA',
      bidder: bidder1._id,
      totalBidValue: 600,
      status: 'SUBMITTED',
      validityPeriod: { validUntil },
      lineItems: [
        {
          tenderItemId: tender.items[0]._id, // Masks
          itemName: 'Surgical Masks', itemCode: 'MASK-001', quantity: 100, unitPrice: 1.0,
          technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'A', country: 'US' },
          deliverySchedule: { leadTimeDays: 10 } // 👈 ADDED
        },
        {
          tenderItemId: tender.items[1]._id, // Gloves
          itemName: 'Nitrile Gloves', itemCode: 'GLV-001', quantity: 100, unitPrice: 5.0,
          technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'A', country: 'US' },
          deliverySchedule: { leadTimeDays: 10 } // 👈 ADDED
        }
      ]
    });

    // Bid 2 (Beta): Expensive Masks ($3), Cheap Gloves ($2)
    const bid2 = await Bid.create({
      tender: tender._id,
      bidNumber: 'BID-BETA',
      bidder: bidder2._id,
      totalBidValue: 500,
      status: 'SUBMITTED',
      validityPeriod: { validUntil },
      lineItems: [
        {
          tenderItemId: tender.items[0]._id, // Masks
          itemName: 'Surgical Masks', itemCode: 'MASK-001', quantity: 100, unitPrice: 3.0,
          technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'B', country: 'US' },
          deliverySchedule: { leadTimeDays: 10 } // 👈 ADDED
        },
        {
          tenderItemId: tender.items[1]._id, // Gloves
          itemName: 'Nitrile Gloves', itemCode: 'GLV-001', quantity: 100, unitPrice: 2.0,
          technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'B', country: 'US' },
          deliverySchedule: { leadTimeDays: 10 } // 👈 ADDED
        }
      ]
    });

    const result = await AutoAwardService.autoAwardTender(tender);

    expect(result.status).toBe('awarded');
    expect(result.winners).toBe(2);
    expect(result.items).toBe(2);

    const updatedTender = await Tender.findById(tender._id);
    expect(updatedTender.status).toBe('AWARDED');
    
    const item1Winner = updatedTender.awardDetails.itemWinners.find(w => w.itemCode === 'MASK-001');
    expect(item1Winner.winner).toBe('Alpha Medical');
    expect(item1Winner.unitPrice).toBe(1.0);

    const item2Winner = updatedTender.awardDetails.itemWinners.find(w => w.itemCode === 'GLV-001');
    expect(item2Winner.winner).toBe('Beta Supplies');
    expect(item2Winner.unitPrice).toBe(2.0);

    const savedBid1 = await Bid.findById(bid1._id);
    const savedBid2 = await Bid.findById(bid2._id);
    
    expect(savedBid1.status).toBe('AWARDED');
    expect(savedBid2.status).toBe('AWARDED');
  });

  it('should reject all other bids when a single winner takes everything', async () => {
    const tender = await createMockTender(new Date());
    const bidder1 = await createMockBidder('Winner Corp');
    const bidder2 = await createMockBidder('Loser Corp');
    const validUntil = new Date();

    const bid1 = await Bid.create({
      tender: tender._id, bidNumber: 'B1', bidder: bidder1._id, totalBidValue: 100, status: 'SUBMITTED', validityPeriod: { validUntil },
      lineItems: [
        { tenderItemId: tender.items[0]._id, itemName: 'Surgical Masks', itemCode: 'MASK-001', quantity: 100, unitPrice: 1.0, technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'A', country: 'US' }, deliverySchedule: { leadTimeDays: 10 } }, // 👈 ADDED
        { tenderItemId: tender.items[1]._id, itemName: 'Nitrile Gloves', itemCode: 'GLV-001', quantity: 100, unitPrice: 1.0, technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'A', country: 'US' }, deliverySchedule: { leadTimeDays: 10 } } // 👈 ADDED
      ]
    });

    const bid2 = await Bid.create({
      tender: tender._id, bidNumber: 'B2', bidder: bidder2._id, totalBidValue: 1000, status: 'SUBMITTED', validityPeriod: { validUntil },
      lineItems: [
        { tenderItemId: tender.items[0]._id, itemName: 'Surgical Masks', itemCode: 'MASK-001', quantity: 100, unitPrice: 5.0, technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'B', country: 'US' }, deliverySchedule: { leadTimeDays: 10 } }, // 👈 ADDED
        { tenderItemId: tender.items[1]._id, itemName: 'Nitrile Gloves', itemCode: 'GLV-001', quantity: 100, unitPrice: 5.0, technicalSpecs: { compliesWithTender: true }, manufacturer: { name: 'B', country: 'US' }, deliverySchedule: { leadTimeDays: 10 } } // 👈 ADDED
      ]
    });

    await AutoAwardService.autoAwardTender(tender);

    const savedBid1 = await Bid.findById(bid1._id);
    const savedBid2 = await Bid.findById(bid2._id);

    expect(savedBid1.status).toBe('AWARDED');
    expect(savedBid2.status).toBe('REJECTED');
  });

});