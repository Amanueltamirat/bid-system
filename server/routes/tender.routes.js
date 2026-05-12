import express from 'express';
import XLSX from 'xlsx'
import { protect } from '../middleware/auth.middleware.js';
import { 
  getTenders, 
  getTender, 
  getActiveTenders, 
  getFilterOptions,
  publishTender,  
  cancelTender,     
  awardTender,
  createTender,      
  updateTender,      
  deleteTender,       
  startEvaluation,
  autoAwardAllTenders,
  autoAwardTender,
  getWinners
} from '../controllers/tender.controller.js';
import { addCommitteeMember, castVote, getAvailableCommitteeUsers, getCommitteeMembers, getVotingStatus, removeCommitteeMember } from '../controllers/committee.controller.js';
import { submitEvaluation } from '../controllers/evaluation.controller.js';
import Tender from '../models/Tender.js';

const router = express.Router();

// GET routes
router.get('/available-committee', protect, getAvailableCommitteeUsers);
router.get('/active', protect, getActiveTenders);
router.get('/filter-options', protect, getFilterOptions);


// Committee management routes (BEFORE /:id routes)
router.get('/:id/committee', protect, getCommitteeMembers);
router.post('/:id/committee', protect, addCommitteeMember);
router.delete('/:id/committee/:userId', protect, removeCommitteeMember);

// POST routes for specific actions
router.post('/:id/publish', protect, publishTender);
router.post('/:id/cancel', protect, cancelTender);
router.post('/:id/award', protect, awardTender);
router.post('/:id/start-evaluation', protect, startEvaluation);
router.post('/:id/submit-evaluation', protect, submitEvaluation);
router.post('/export', protect, async(req, res)=>{
  try {
    
    const {filters} = req.body;

    const query = {};
    
    if (filters.search) {
      query.$or = [
        { title: { $regex: filters.search, $options: 'i' } },
        { referenceNumber: { $regex: filters.search, $options: 'i' } },
        { description: { $regex: filters.search, $options: 'i' } }
      ];
    }

      if (filters.department && filters.department !== 'all') {
      query.department = filters.department;
    }
    
    if (filters.status && filters.status !== 'all') {
      query.status = filters.status;
    }
    
    if (filters.category && filters.category !== 'all') {
      query.category = filters.category;
    }
     const tenders = await Tender.find(query).sort({ createdAt: -1 });
    
    if (!tenders || tenders.length === 0) {
      return res.status(404).json({ message: 'No tenders found to export' });
    }
    
      // Prepare data for Excel
    const excelData = tenders.map(tender => ({
      'Reference Number': tender.referenceNumber || '',
      'Title': tender.title || '',
      'Description': tender.description || '',
      'Department': tender.department || '',
      'Category': tender.category || '',
      'Status': tender.status || '',
      'Published Date': tender.publishedDate ? new Date(tender.publishedDate).toLocaleDateString() : '',
      'Submission Deadline': tender.submissionDeadline ? new Date(tender.submissionDeadline).toLocaleDateString() : '',
      'Estimated Value': tender.estimatedValue || '',
      'Location': tender.location || '',
      'Contact Person': tender.contactPerson || '',
      'Contact Email': tender.contactEmail || '',
      'Created At': new Date(tender.createdAt).toLocaleString(),
      'Last Updated': new Date(tender.updatedAt).toLocaleString()
    }));

  
     //  workbook and worksheet
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Tenders');
  
    const maxWidth = 50;
    const colWidths = [];
    Object.keys(excelData[0] || {}).forEach((key, idx) => {
      let maxLength = key.length;
      excelData.forEach(row => {
        const value = row[key] ? String(row[key]).length : 0;
        maxLength = Math.max(maxLength, Math.min(value, maxWidth));
      });
      colWidths[idx] = maxLength + 2;
    });
    worksheet['!cols'] = colWidths.map(width => ({ width }));
  
  // Generate Excel file buffer
    const excelBuffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    
    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=tenders-export-${new Date().toISOString()}.xlsx`);
    res.setHeader('Content-Length', excelBuffer.length);
    
    // Send file
    res.send(excelBuffer);
  } catch (error) {
     console.error('Export error:', error);
    res.status(500).json({ 
      message: 'Failed to export tenders', 
      error: error.message 
    })
  }
})

// POST route - Create tender
router.post('/', protect, createTender);

// PUT route - Update tender
router.put('/:id', protect, updateTender);

// DELETE route - Delete tender
router.delete('/:id', protect, deleteTender);

// GET routes (must be after specific routes)
router.get('/', protect, getTenders);


// Voting routes
router.post('/:tenderId/vote', protect, castVote);
router.get('/:tenderId/voting-status', protect, getVotingStatus)

// Auto-award routes
router.post('/auto-award-all', protect, autoAwardAllTenders);
router.post('/:id/auto-award', protect, autoAwardTender);
// Winners route
router.get('/:id/winners', protect, getWinners);

router.get('/:id', protect, getTender);

export default router;