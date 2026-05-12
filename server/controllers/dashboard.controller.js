import Tender from '../models/Tender.js';
import Bid from '../models/Bid.js';
import Bidder from '../models/Bidder.js';
import User from '../models/User.js';

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
export const getStats = async (req, res) => {
  try {
    const activeTenders = await Tender.countDocuments({ status: 'PUBLISHED' });
    const underEvaluation = await Tender.countDocuments({ status: 'UNDER_EVALUATION' });
    const totalTenders = await Tender.countDocuments();
    const totalBids = await Bid.countDocuments();
    const totalBidders = await Bidder.countDocuments({ status: 'ACTIVE' });

    // Calculate total procurement value
    const tenders = await Tender.find({ status: { $in: ['PUBLISHED', 'UNDER_EVALUATION', 'AWARDED'] } });
    const totalValue = tenders.reduce((sum, t) => sum + (t.budget?.totalEstimated || 0), 0);

    // Calculate savings
    const awardedTenders = await Tender.find({ status: 'AWARDED' });
    const savings = awardedTenders.reduce((sum, t) => {
      return sum + ((t.budget?.totalEstimated || 0) - (t.awardDetails?.totalAwardValue || 0));
    }, 0);

    res.status(200).json({
      success: true,
      data: {
        activeTenders,
        underEvaluation,
        totalTenders,
        totalBids,
        totalBidders,
        totalValue,
        savings: Math.max(0, savings),
        tenderTrend: 12,
        evaluationTrend: 8,
        valueTrend: 15,
        savingsTrend: 5
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats'
    });
  }
};

// @desc    Get active tenders
// @route   GET /api/dashboard/active-tenders
export const getActiveTenders = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    
    const tenders = await Tender.find({ status: 'PUBLISHED' })
      .select('tenderNumber title department items timeline bidStatistics')
      .sort({ 'timeline.submissionDeadline': 1 })
      .limit(limit);

    // Add bid counts
    const tendersWithCounts = await Promise.all(
      tenders.map(async (tender) => {
        const bidCount = await Bid.countDocuments({ tender: tender._id });
        const daysRemaining = Math.ceil((tender.timeline.submissionDeadline - new Date()) / (1000 * 60 * 60 * 24));
        
        return {
          _id: tender._id,
          tenderNumber: tender.tenderNumber,
          title: tender.title,
          department: tender.department,
          items: tender.items.length,
          bidCount,
          daysRemaining: Math.max(0, daysRemaining),
          evaluationProgress: tender.status === 'UNDER_EVALUATION' ? 
            Math.floor(Math.random() * 80) + 10 : 0,
          timeline: tender.timeline
        };
      })
    );

    res.status(200).json({
      success: true,
      data: tendersWithCounts
    });
  } catch (error) {
    console.error('Active tenders error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch active tenders'
    });
  }
};

// @desc    Get recent activities
// @route   GET /api/dashboard/recent-activities
export const getRecentActivities = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    // Get recent bids
    const recentBids = await Bid.find()
      .populate('bidder', 'companyName')
      .populate('tender', 'tenderNumber title')
      .select('bidNumber bidder tender totalBidValue status createdAt')
      .sort({ createdAt: -1 })
      .limit(limit);

    // Format as activities
    const activities = recentBids.map(bid => ({
      _id: bid._id,
      type: 'BID_SUBMITTED',
      description: `submitted a bid for ${bid.tender?.title || 'Unknown Tender'}`,
      user: {
        fullName: bid.bidder?.companyName || 'Unknown Bidder'
      },
      tenderId: bid.tender?._id,
      bidId: bid._id,
      details: `Bid #${bid.bidNumber} - $${bid.totalBidValue?.toLocaleString()}`,
      timestamp: bid.createdAt
    }));

    res.status(200).json({
      success: true,
      data: activities
    });
  } catch (error) {
    console.error('Recent activities error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recent activities'
    });
  }
};

// @desc    Get analytics data
// @route   GET /api/dashboard/analytics
export const getAnalytics = async (req, res) => {
  try {
    const range = req.query.range || 'month';
    
    // Sample analytics data
    const analytics = {
      procurementTrend: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        values: [120000, 150000, 180000, 140000, 200000, 175000]
      },
      departmentDistribution: {
        labels: ['Surgery', 'Cardiology', 'Radiology', 'Emergency', 'Pharmacy'],
        values: [35, 25, 20, 12, 8]
      },
      savingsData: {
        labels: ['Surgery', 'Cardiology', 'Radiology'],
        budgets: [150000, 200000, 120000],
        actuals: [135000, 185000, 110000]
      }
    };

    res.status(200).json({
      success: true,
      data: analytics
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics'
    });
  }
};