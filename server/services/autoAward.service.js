import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';

class AutoAwardService {

  /**
   * Check for tenders past deadline and auto-award winners
   * This should run as a scheduled task (cron job)
   */
  static async processExpiredTenders() {
    try {
      console.log('🔄 Checking for expired tenders...');
      
      // Find published tenders past deadline
      const expiredTenders = await Tender.find({
        status: 'PUBLISHED',
        'timeline.submissionDeadline': { $lt: new Date() }
      });

      console.log(`📋 Found ${expiredTenders.length} expired tenders`);

      for (const tender of expiredTenders) {
        await this.autoAwardTender(tender);
      }

      return { processed: expiredTenders.length };
    } catch (error) {
      console.error('Auto-award error:', error);
      throw error;
    }
  }

  /**
   * Auto-award a single tender
   */
  static async autoAwardTender(tender) {
    try {
      console.log(`🏆 Auto-awarding: ${tender.tenderNumber} - ${tender.title}`);

      // Get all submitted bids for this tender
      const bids = await Bid.find({ 
        tender: tender._id, 
        status: 'SUBMITTED' 
      }).populate('bidder', 'companyName registrationNumber');

      if (bids.length === 0) {
        console.log(`❌ No bids for tender ${tender.tenderNumber}`);
        // Mark as cancelled or extend deadline
        tender.status = 'CANCELLED';
        tender.cancellationReason = 'No bids received by deadline';
        await tender.save();
        return { status: 'cancelled', reason: 'No bids' };
      }

      // ============================================
      // ✅ ITEM-BY-ITEM WINNER SELECTION
      // ============================================
      const itemWinners = [];
      const awardedItems = [];

      for (const tenderItem of tender.items) {
        let bestBid = null;
        let lowestPrice = Infinity;

        // Find the lowest compliant bid for this item
        for (const bid of bids) {
          const bidItem = bid.lineItems.find(
            li => li.tenderItemId?.toString() === tenderItem._id.toString()
          );

          if (bidItem && bidItem.technicalSpecs?.compliesWithTender !== false) {
            const price = bidItem.unitPrice * bidItem.quantity;
            if (price < lowestPrice) {
              lowestPrice = price;
              bestBid = {
                bidId: bid._id,
                bidderId: bid.bidder?._id,
                bidderName: bid.bidder?.companyName,
                bidNumber: bid.bidNumber,
                itemCode: tenderItem.itemCode,
                itemName: tenderItem.itemName,
                quantity: tenderItem.quantity,
                unit: tenderItem.unit,
                unitPrice: bidItem.unitPrice,
                totalPrice: price,
                manufacturer: bidItem.manufacturer?.name || 'N/A',
                deliveryDays: bidItem.deliverySchedule?.leadTimeDays || 30,
                complianceScore: bid.totalWeightedScore || 0
              };
            }
          }
        }

        if (bestBid) {
          itemWinners.push(bestBid);
          awardedItems.push({
            itemCode: tenderItem.itemCode,
            itemName: tenderItem.itemName,
            winner: bestBid.bidderName,
            unitPrice: bestBid.unitPrice,
            totalPrice: bestBid.totalPrice,
            bidId: bestBid.bidId
          });
        }
      }

      // Group winners by bidder
      const winnersMap = {};
      for (const item of itemWinners) {
        if (!winnersMap[item.bidderId]) {
          winnersMap[item.bidderId] = {
            bidderId: item.bidderId,
            bidderName: item.bidderName,
            bidNumber: item.bidNumber,
            bidId: item.bidId,
            items: [],
            totalAwardValue: 0
          };
        }
        winnersMap[item.bidderId].items.push({
          itemCode: item.itemCode,
          itemName: item.itemName,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          manufacturer: item.manufacturer,
          deliveryDays: item.deliveryDays
        });
        winnersMap[item.bidderId].totalAwardValue += item.totalPrice;
      }

      const winners = Object.values(winnersMap);

      // Update tender with award details
      tender.status = 'AWARDED';
      tender.timeline.awardDate = new Date();
      tender.awardDetails = {
        awardedBids: winners.map(w => ({
          bid: w.bidId,
          bidderName: w.bidderName,
          items: w.items,
          awardValue: w.totalAwardValue
        })),
        totalAwardValue: winners.reduce((sum, w) => sum + w.totalAwardValue, 0),
        awardDate: new Date(),
        awardMethod: 'AUTO_AWARD',
        itemWinners: awardedItems
      };

      // Update winning bids status
      for (const winner of winners) {
        await Bid.findByIdAndUpdate(winner.bidId, { status: 'AWARDED' });
      }

      // Reject other bids
      const winningBidIds = winners.map(w => w.bidId);
      await Bid.updateMany(
        { tender: tender._id, _id: { $nin: winningBidIds } },
        { status: 'REJECTED' }
      );

      tender.auditTrail.push({
        action: 'TENDER_AWARDED',
        user: null, // System
        timestamp: new Date(),
        details: { 
          method: 'AUTO_AWARD',
          winners: winners.length,
          itemsAwarded: awardedItems.length
        }
      });

      await tender.save();

      console.log(`✅ Auto-awarded: ${winners.length} winner(s), ${awardedItems.length} items`);
      return { status: 'awarded', winners: winners.length, items: awardedItems.length };

    } catch (error) {
      console.error('Auto-award tender error:', error);
      throw error;
    }
  }

  /**
   * Manual run - award a specific tender
   */
  static async awardTenderById(tenderId) {
    const tender = await Tender.findById(tenderId);
    if (!tender) throw new Error('Tender not found');
    return await this.autoAwardTender(tender);
  }
}

export default AutoAwardService;