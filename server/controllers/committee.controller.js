import Tender from '../models/Tender.js';
import User from '../models/User.js';
import Bid from '../models/Bid.js';
import mongoose from 'mongoose';
import { emitToCommittee, emitToStaff } from '../config/socket.js';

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

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid tender ID' });
    }
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(userId).select('fullName email role department');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const tender = await Tender.findById(id);
    if (!tender) return res.status(404).json({ success: false, message: 'Tender not found' });

    // ✅ compute weight based on committee role
    const weightMap = {
      CHAIRPERSON: 3,
      DEPARTMENT_HEAD: 2,
      CFO: 2,
      FINANCIAL_EXPERT: 2,
      TECHNICAL_EXPERT: 1,
      MEMBER: 1,
    };

    const roleToUse = role || 'MEMBER';
    const weight = weightMap[roleToUse] || 1;

    // check if already exists
    const existing = tender.committeeMembers.find(
      (m) => m.user.toString() === userId
    );
    if (existing) {
      return res.status(400).json({ success: false, message: 'User is already a committee member' });
    }

    tender.committeeMembers.push({
      user: userId,
      role: roleToUse,
      hasVoted: false,
      vote: null,
      voteComments: '',
      votedAt: null,
      weight,
    });

    tender.auditTrail.push({
      action: 'COMMITTEE_MEMBER_ADDED',
      user: req.user._id,
      timestamp: new Date(),
      details: { addedUser: userId, addedUserName: user.fullName, role: roleToUse, weight },
    });

    await tender.save();

    res.status(201).json({
      success: true,
      message: `${user.fullName} added to committee as ${roleToUse} (weight ${weight})`,
      data: { member: { user, role: roleToUse, weight } },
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

    if (!['APPROVE', 'REJECT', 'ABSTAIN'].includes(vote)) {
      return res.status(400).json({ success: false, message: 'Invalid vote type' });
    }

    const tender = await Tender.findById(tenderId);
    if (!tender) return res.status(404).json({ success: false, message: 'Tender not found' });

    if (tender.status !== 'UNDER_EVALUATION') {
      return res.status(400).json({ success: false, message: 'Voting only during evaluation' });
    }

    const memberIndex = tender.committeeMembers.findIndex(
      (m) => m.user.toString() === req.user._id.toString()
    );
    if (memberIndex === -1) {
      return res.status(403).json({ success: false, message: 'You are not a committee member' });
    }

    tender.committeeMembers[memberIndex].hasVoted = true;
    tender.committeeMembers[memberIndex].vote = vote;
    tender.committeeMembers[memberIndex].voteComments = comments || '';
    tender.committeeMembers[memberIndex].votedAt = new Date();

    tender.auditTrail.push({
      action: 'COMMITTEE_VOTE',
      user: req.user._id,
      timestamp: new Date(),
      details: { vote, comments, weight: tender.committeeMembers[memberIndex].weight },
    });

    await tender.save();

    emitToStaff('notification', {
      type: 'COMMITTEE_VOTE',
      title: '🗳️ New vote cast',
      message: `${req.user.fullName} ${vote.toLowerCase()}d the tender`,
      tenderId: tender._id,
      timestamp: new Date().toISOString(),
      priority: 'info',
    });

    emitToCommittee('vote:update', {
      tenderId: tender._id,
      approved: tender.committeeMembers.filter(m => m.vote === 'APPROVE').length,
      rejected: tender.committeeMembers.filter(m => m.vote === 'REJECT').length,
      total: tender.committeeMembers.length,
      voted: tender.committeeMembers.filter(m => m.hasVoted).length,
    });
    // compute weighted stats
    const totalMembers = tender.committeeMembers.length;
    const votedMembers = tender.committeeMembers.filter((m) => m.hasVoted).length;
    const approveWeight = tender.committeeMembers
      .filter((m) => m.vote === 'APPROVE')
      .reduce((sum, m) => sum + m.weight, 0);
    const rejectWeight = tender.committeeMembers
      .filter((m) => m.vote === 'REJECT')
      .reduce((sum, m) => sum + m.weight, 0);
    const abstainWeight = tender.committeeMembers
      .filter((m) => m.vote === 'ABSTAIN')
      .reduce((sum, m) => sum + m.weight, 0);

    const quorumRequired = Math.ceil(totalMembers * 0.5);
    const quorumReached = votedMembers >= quorumRequired;
    const majorityDecision = quorumReached
      ? approveWeight > rejectWeight
        ? 'APPROVE'
        : rejectWeight > approveWeight
        ? 'REJECT'
        : 'TIED'
      : 'PENDING';

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      data: {
        totalMembers,
        votedMembers,
        approveVotes: tender.committeeMembers.filter((m) => m.vote === 'APPROVE').length,
        rejectVotes: tender.committeeMembers.filter((m) => m.vote === 'REJECT').length,
        abstainVotes: tender.committeeMembers.filter((m) => m.vote === 'ABSTAIN').length,
        approveWeight,
        rejectWeight,
        abstainWeight,
        pendingVotes: totalMembers - votedMembers,
        quorumRequired,
        quorumReached,
        majorityDecision,
      },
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

    if (!tender) return res.status(404).json({ success: false, message: 'Tender not found' });

    const totalMembers = tender.committeeMembers?.length || 0;
    const votedMembers = tender.committeeMembers?.filter((m) => m.hasVoted).length || 0;
    const approveVotes = tender.committeeMembers?.filter((m) => m.vote === 'APPROVE').length || 0;
    const rejectVotes = tender.committeeMembers?.filter((m) => m.vote === 'REJECT').length || 0;
    const abstainVotes = tender.committeeMembers?.filter((m) => m.vote === 'ABSTAIN').length || 0;

    const approveWeight = tender.committeeMembers
      ?.filter((m) => m.vote === 'APPROVE')
      .reduce((sum, m) => sum + (m.weight || 1), 0) || 0;
    const rejectWeight = tender.committeeMembers
      ?.filter((m) => m.vote === 'REJECT')
      .reduce((sum, m) => sum + (m.weight || 1), 0) || 0;
    const abstainWeight = tender.committeeMembers
      ?.filter((m) => m.vote === 'ABSTAIN')
      .reduce((sum, m) => sum + (m.weight || 1), 0) || 0;

    const quorumRequired = totalMembers > 0 ? Math.ceil(totalMembers * 0.5) : 0;
    const quorumReached = totalMembers > 0 && votedMembers >= quorumRequired;
    const majorityDecision = quorumReached
      ? approveWeight > rejectWeight
        ? 'APPROVE'
        : rejectWeight > approveWeight
        ? 'REJECT'
        : 'TIED'
      : 'PENDING';

    res.json({
      success: true,
      data: {
        totalMembers,
        votedMembers,
        approveVotes,
        rejectVotes,
        abstainVotes,
        approveWeight,
        rejectWeight,
        abstainWeight,
        pendingVotes: totalMembers - votedMembers,
        quorumRequired,
        quorumReached,
        majorityDecision,
        members: tender.committeeMembers?.map((m) => ({
          _id: m._id,
          user: m.user,
          role: m.role,
          hasVoted: m.hasVoted,
          vote: m.vote,
          voteComments: m.voteComments,
          votedAt: m.votedAt,
          weight: m.weight || 1,
        })) || [],
      },
    });
  } catch (error) {
    console.error('Voting status error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};