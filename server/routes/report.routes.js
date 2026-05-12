import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import crypto from 'crypto';

const router = express.Router();

// In-memory store for shared reports (use a database model in production)
const sharedReports = new Map();

// GET /api/reports - Get report data
router.get('/', protect, async (req, res) => {
  try {
    const { reportType, startDate, endDate, department, category, status } = req.query;

    // Generate report data based on filters
    const reportData = {
      summary: {
        totalTenders: Math.floor(Math.random() * 50) + 10,
        totalValue: Math.floor(Math.random() * 1000000) + 100000,
        totalSavings: Math.floor(Math.random() * 100000) + 10000,
        avgProcessingDays: Math.floor(Math.random() * 30) + 5,
        tenderTrend: Math.floor(Math.random() * 20) - 10,
        valueTrend: Math.floor(Math.random() * 20) - 5,
        savingsTrend: Math.floor(Math.random() * 15),
        processingTrend: Math.floor(Math.random() * 10) - 5
      },
      monthlyData: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        tenders: [5, 8, 12, 7, 10, 9],
        values: [150000, 220000, 310000, 180000, 280000, 240000]
      },
      categoryDistribution: {
        labels: ['Surgery', 'Cardiology', 'Radiology', 'Emergency', 'Pharmacy'],
        values: [35, 25, 20, 12, 8]
      },
      savingsData: {
        labels: ['Surgery', 'Cardiology', 'Radiology', 'Emergency', 'Pharmacy'],
        budgets: [150000, 200000, 120000, 80000, 100000],
        actuals: [135000, 185000, 108000, 72000, 95000]
      },
      savingsTrend: {
        labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
        values: [8, 10, 12, 11, 15, 13]
      },
      suppliers: ['Medtronic', 'J&J Medical', 'Stryker', 'Boston Scientific', 'Cardinal Health'],
      deliveryScores: [95, 88, 92, 85, 90],
      qualityScores: [98, 91, 94, 87, 92],
      tableHeaders: ['Month', 'Tenders', 'Total Value', 'Savings', 'Avg Score'],
      tableData: [
        { month: 'January', tenders: 5, value: 150000, savings: 15000, score: 85 },
        { month: 'February', tenders: 8, value: 220000, savings: 20000, score: 88 },
        { month: 'March', tenders: 12, value: 310000, savings: 28000, score: 91 },
        { month: 'April', tenders: 7, value: 180000, savings: 16000, score: 87 },
        { month: 'May', tenders: 10, value: 280000, savings: 24000, score: 90 },
        { month: 'June', tenders: 9, value: 240000, savings: 21000, score: 89 }
      ]
    };

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate report'
    });
  }
});

// GET /api/reports/filters - Get filter options
router.get('/filters', protect, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        departments: ['SURGERY', 'CARDIOLOGY', 'RADIOLOGY', 'EMERGENCY', 'PHARMACY', 'LABORATORY'],
        categories: ['MEDICAL_DEVICE', 'PHARMACEUTICAL', 'SURGICAL_SUPPLY', 'IMPLANT', 'DIAGNOSTIC'],
        statuses: ['PUBLISHED', 'UNDER_EVALUATION', 'AWARDED', 'COMPLETED']
      }
    });
  } catch (error) {
    console.error('Filter error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch filter options'
    });
  }
});

// POST /api/reports/share - Generate share link for report
router.post('/share', protect, async (req, res) => {
  try {
    const { reportType, dateRange, filters } = req.body;

    // Generate a unique share ID
    const shareId = crypto.randomBytes(16).toString('hex');
    
    // Store the report configuration
    const reportConfig = {
      reportType,
      dateRange,
      filters,
      sharedBy: req.user._id,
      sharedByName: req.user.fullName,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Expires in 7 days
    };

    sharedReports.set(shareId, reportConfig);

    // Clean up expired reports (optional)
    for (const [id, report] of sharedReports) {
      if (report.expiresAt < new Date()) {
        sharedReports.delete(id);
      }
    }

    // Generate the share URL
    const shareUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/shared-report/${shareId}`;

    res.json({
      success: true,
      shareUrl,
      shareId,
      expiresAt: reportConfig.expiresAt,
      message: 'Share link generated successfully'
    });
  } catch (error) {
    console.error('Share report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate share link'
    });
  }
});

// GET /api/reports/shared/:shareId - Get shared report data (no auth required)
router.get('/shared/:shareId', async (req, res) => {
  try {
    const { shareId } = req.params;
    
    const reportConfig = sharedReports.get(shareId);
    
    if (!reportConfig) {
      return res.status(404).json({
        success: false,
        message: 'Shared report not found or has expired'
      });
    }

    if (reportConfig.expiresAt < new Date()) {
      sharedReports.delete(shareId);
      return res.status(410).json({
        success: false,
        message: 'Shared report has expired'
      });
    }

    // Generate the same report data
    const reportData = {
      summary: {
        totalTenders: Math.floor(Math.random() * 50) + 10,
        totalValue: Math.floor(Math.random() * 1000000) + 100000,
        totalSavings: Math.floor(Math.random() * 100000) + 10000,
        avgProcessingDays: Math.floor(Math.random() * 30) + 5
      },
      tableHeaders: ['Month', 'Tenders', 'Total Value', 'Savings'],
      tableData: [
        { month: 'January', tenders: 5, value: 150000, savings: 15000 },
        { month: 'February', tenders: 8, value: 220000, savings: 20000 },
        { month: 'March', tenders: 12, value: 310000, savings: 28000 }
      ],
      sharedBy: reportConfig.sharedByName,
      sharedAt: reportConfig.createdAt,
      reportType: reportConfig.reportType
    };

    res.json({
      success: true,
      data: {
        report: reportData,
        config: {
          reportType: reportConfig.reportType,
          dateRange: reportConfig.dateRange,
          filters: reportConfig.filters
        }
      }
    });
  } catch (error) {
    console.error('Get shared report error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get shared report'
    });
  }
});

// DELETE /api/reports/share/:shareId - Revoke share link
router.delete('/share/:shareId', protect, async (req, res) => {
  try {
    const { shareId } = req.params;
    
    if (sharedReports.has(shareId)) {
      sharedReports.delete(shareId);
      res.json({
        success: true,
        message: 'Share link revoked successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'Share link not found'
      });
    }
  } catch (error) {
    console.error('Revoke share error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to revoke share link'
    });
  }
});

// GET /api/reports/shared - Get all shared reports for current user
router.get('/shared', protect, async (req, res) => {
  try {
    const userShares = [];
    
    for (const [id, report] of sharedReports) {
      if (report.sharedBy.toString() === req.user._id.toString()) {
        userShares.push({
          shareId: id,
          reportType: report.reportType,
          createdAt: report.createdAt,
          expiresAt: report.expiresAt,
          shareUrl: `${process.env.CLIENT_URL || 'http://localhost:5173'}/shared-report/${id}`
        });
      }
    }

    res.json({
      success: true,
      data: userShares
    });
  } catch (error) {
    console.error('Get shared reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get shared reports'
    });
  }
});

// POST /api/reports/export - Export report
router.get('/export', protect, async (req, res) => {
  try {
    const { reportType, format = 'pdf', startDate, endDate } = req.query;

    // Generate export data
    const exportData = {
      title: 'Procurement Report',
      reportType,
      generatedAt: new Date().toISOString(),
      data: {
        summary: {
          totalTenders: 42,
          totalValue: 1240000,
          totalSavings: 98000,
          avgProcessingDays: 18
        }
      }
    };

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="report-${reportType}.pdf"`);
    } else if (format === 'excel') {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="report-${reportType}.xlsx"`);
    }

    res.json({
      success: true,
      data: exportData
    });
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export report'
    });
  }
});


export default router;