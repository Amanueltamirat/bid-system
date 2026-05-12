import Tender from '../models/Tender.js';
import User from '../models/User.js';
import Bid from '../models/Bid.js';
import mongoose from 'mongoose';

// ============================================
// GET /api/tenders/:id/committee
// Get committee members for a tender
// ============================================
export const getCommitteeMembers = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }

    const tender = await Tender.findById(id)
      .populate('committeeMembers.user', 'fullName email department role')
      .select('committeeMembers status');

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    res.json({
      success: true,
      data: {
        tenderId: tender._id,
        status: tender.status,
        members: tender.committeeMembers || []
      }
    });

  } catch (error) {
    console.error('Get committee error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// POST /api/tenders/:id/committee
// Add a committee member to tender
// ============================================
export const addCommitteeMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role } = req.body;

    console.log('➕ Adding committee member:', { tenderId: id, userId, role });

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    // Verify user exists
    const user = await User.findById(userId).select('fullName email role department');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Find tender
    const tender = await Tender.findById(id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Check if already a member
    const existingMember = tender.committeeMembers?.find(
      m => m.user.toString() === userId
    );

    if (existingMember) {
      return res.status(400).json({ 
        success: false, 
        message: `${user.fullName} is already a committee member` 
      });
    }

    // Add member
    const newMember = {
      user: userId,
      role: role || 'MEMBER',
      hasVoted: false,
      vote: null,
      voteComments: '',
      votedAt: null
    };

    tender.committeeMembers.push(newMember);

    // Add audit trail
    tender.auditTrail = tender.auditTrail || [];
    tender.auditTrail.push({
      action: 'COMMITTEE_MEMBER_ADDED',
      user: req.user._id,
      timestamp: new Date(),
      details: { 
        addedUser: userId, 
        addedUserName: user.fullName, 
        role: role || 'MEMBER' 
      }
    });

    await tender.save();

    console.log('✅ Committee member added:', user.fullName);

    res.status(201).json({
      success: true,
      message: `${user.fullName} added to committee as ${role || 'MEMBER'}`,
      data: {
        tenderId: tender._id,
        member: {
          user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            department: user.department
          },
          role: role || 'MEMBER',
          hasVoted: false
        }
      }
    });

  } catch (error) {
    console.error('Add committee member error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// DELETE /api/tenders/:id/committee/:userId
// Remove a committee member from tender
// ============================================
export const removeCommitteeMember = async (req, res) => {
  try {
    const { id, userId } = req.params;

    console.log('➖ Removing committee member:', { tenderId: id, userId });

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const tender = await Tender.findById(id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Check if member has voted
    const member = tender.committeeMembers.find(m => m.user.toString() === userId);
    if (member?.hasVoted) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot remove a member who has already voted' 
      });
    }

    // Remove member
    tender.committeeMembers = tender.committeeMembers.filter(
      m => m.user.toString() !== userId
    );

    // Add audit trail
    tender.auditTrail.push({
      action: 'COMMITTEE_MEMBER_REMOVED',
      user: req.user._id,
      timestamp: new Date(),
      details: { removedUser: userId }
    });

    await tender.save();

    console.log('✅ Committee member removed');

    res.json({
      success: true,
      message: 'Committee member removed successfully',
      data: { tenderId: tender._id }
    });

  } catch (error) {
    console.error('Remove committee member error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// GET /api/users/available-committee
// Get available users for committee (exclude bidders, viewers)
// ============================================
export const getAvailableCommitteeUsers = async (req, res) => {
  try {
    const { tenderId } = req.query;

    // Get users who can be committee members
    const eligibleRoles = ['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO'];
    
    const users = await User.find({
      role: { $in: eligibleRoles },
      isActive: true
    }).select('fullName email role department employeeId');

    // If tenderId provided, exclude already assigned members
    if (tenderId && mongoose.Types.ObjectId.isValid(tenderId)) {
      const tender = await Tender.findById(tenderId).select('committeeMembers');
      if (tender && tender.committeeMembers) {
        const assignedIds = tender.committeeMembers.map(m => m.user.toString());
        const availableUsers = users.filter(u => !assignedIds.includes(u._id.toString()));
        return res.json({ success: true, data: availableUsers });
      }
    }

    res.json({ success: true, data: users });

  } catch (error) {
    console.error('Get available users error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// POST /api/tenders/:tenderId/vote
// Cast a vote
// ============================================
export const castVote = async (req, res) => {
  try {
    const { tenderId } = req.params;
    const { vote, comments } = req.body;

    console.log('🗳️ Cast vote:', { tenderId, userId: req.user._id, vote });

    if (!['APPROVE', 'REJECT', 'ABSTAIN'].includes(vote)) {
      return res.status(400).json({ success: false, message: 'Invalid vote type' });
    }

    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (tender.status !== 'UNDER_EVALUATION') {
      return res.status(400).json({ 
        success: false, 
        message: `Voting only during evaluation. Current: ${tender.status}` 
      });
    }

    // Find member
    const memberIndex = tender.committeeMembers.findIndex(
      m => m.user.toString() === req.user._id.toString()
    );

    if (memberIndex === -1) {
      console.log('❌ User not in committee');
      return res.status(403).json({ 
        success: false, 
        message: 'You are not a committee member for this tender' 
      });
    }

    // Record vote
    tender.committeeMembers[memberIndex].hasVoted = true;
    tender.committeeMembers[memberIndex].vote = vote;
    tender.committeeMembers[memberIndex].voteComments = comments || '';
    tender.committeeMembers[memberIndex].votedAt = new Date();

    tender.auditTrail.push({
      action: 'COMMITTEE_VOTE',
      user: req.user._id,
      timestamp: new Date(),
      details: { vote, comments }
    });

    await tender.save();

    // Calculate results
    const total = tender.committeeMembers.length;
    const voted = tender.committeeMembers.filter(m => m.hasVoted).length;
    const approve = tender.committeeMembers.filter(m => m.vote === 'APPROVE').length;
    const reject = tender.committeeMembers.filter(m => m.vote === 'REJECT').length;

    console.log('✅ Vote recorded:', { total, voted, approve, reject });

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      data: {
        totalMembers: total,
        votedMembers: voted,
        approveVotes: approve,
        rejectVotes: reject,
        abstainVotes: voted - approve - reject,
        pendingVotes: total - voted,
        quorumRequired: Math.ceil(total * 0.5),
        quorumReached: voted >= Math.ceil(total * 0.5),
        majorityDecision: voted >= Math.ceil(total * 0.5)
          ? (approve > reject ? 'APPROVE' : reject > approve ? 'REJECT' : 'TIED')
          : 'PENDING'
      }
    });

  } catch (error) {
    console.error('Cast vote error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ============================================
// GET /api/tenders/:tenderId/voting-status
// Get voting status
// ============================================
export const getVotingStatus = async (req, res) => {
  try {
    const { tenderId } = req.params;

    const tender = await Tender.findById(tenderId)
      .populate('committeeMembers.user', 'fullName email department role');

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    const total = tender.committeeMembers?.length || 0;
    const voted = tender.committeeMembers?.filter(m => m.hasVoted).length || 0;
    const approve = tender.committeeMembers?.filter(m => m.vote === 'APPROVE').length || 0;
    const reject = tender.committeeMembers?.filter(m => m.vote === 'REJECT').length || 0;
    const abstain = tender.committeeMembers?.filter(m => m.vote === 'ABSTAIN').length || 0;

    res.json({
      success: true,
      data: {
        totalMembers: total,
        votedMembers: voted,
        approveVotes: approve,
        rejectVotes: reject,
        abstainVotes: abstain,
        pendingVotes: total - voted,
        quorumRequired: Math.ceil(total * 0.5),
        quorumReached: total > 0 && voted >= Math.ceil(total * 0.5),
        majorityDecision: total > 0 && voted >= Math.ceil(total * 0.5)
          ? (approve > reject ? 'APPROVE' : reject > approve ? 'REJECT' : 'TIED')
          : 'PENDING',
        members: tender.committeeMembers?.map(m => ({
          _id: m._id,
          user: m.user,
          role: m.role,
          hasVoted: m.hasVoted,
          vote: m.vote,
          voteComments: m.voteComments,
          votedAt: m.votedAt
        })) || []
      }
    });

  } catch (error) {
    console.error('Voting status error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};