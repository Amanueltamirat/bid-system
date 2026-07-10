import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from 'react-query';
import axios from 'axios';
import {
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  MinusCircleIcon,
  ClockIcon,
  TrophyIcon,
  HandThumbUpIcon,
  HandThumbDownIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

const CommitteeVotes = ({ tender, bids, onVote, onAward }) => {
  const [showVoteModal, setShowVoteModal] = useState(false);
  const [showAwardModal, setShowAwardModal] = useState(false);
  const [selectedVote, setSelectedVote] = useState('');
  const [voteComment, setVoteComment] = useState('');
  const [selectedBidForAward, setSelectedBidForAward] = useState('');
  const [expandedMembers, setExpandedMembers] = useState(true);

  // Fetch voting status
  const { data: votingStatus, refetch: refetchVoting } = useQuery(
    ['voting-status', tender?._id],
    async () => {
      const response = await axios.get(
        `${API_URL}/api/tenders/${tender?._id}/voting-status`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return response.data.data;
    },
    { enabled: !!tender?._id && tender?.status === 'UNDER_EVALUATION' }
  );

  // Cast vote mutation
  const voteMutation = useMutation(
    async () => {
      const response = await axios.post(
        `${API_URL}/api/tenders/${tender?._id}/vote`,
        {
          vote: selectedVote,
          comments: voteComment,
          bidId: selectedBidForAward
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      console.log(response.data)
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Vote recorded successfully!');
        setShowVoteModal(false);
        setVoteComment('');
        setSelectedVote('');
        refetchVoting();
        onVote?.();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to cast vote');
      }
    }
  );

  // Award tender mutation
  const awardMutation = useMutation(
    async () => {
      const response = await axios.post(
        `${API_URL}/api/tenders/${tender?._id}/award`,
        {
          awardedBids: [{ bidId: selectedBidForAward, awardValue: bids?.find(b => b._id === selectedBidForAward)?.totalBidValue }],
          committeeDecision: `Awarded by committee vote (${votingStatus?.approveVotes || 0} approve, ${votingStatus?.rejectVotes || 0} reject)`
        },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Tender awarded successfully!');
        setShowAwardModal(false);
        onAward?.();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to award tender');
      }
    }
  );

  const voteOptions = [
    { value: 'APPROVE', label: 'Approve', icon: CheckCircleIcon, color: 'green', description: 'I approve this tender for award' },
    { value: 'REJECT', label: 'Reject', icon: XCircleIcon, color: 'red', description: 'I do not approve this tender' },
    { value: 'ABSTAIN', label: 'Abstain', icon: MinusCircleIcon, color: 'gray', description: 'I choose to abstain from voting' }
  ];

  const getVoteColor = (vote) => {
    switch (vote) {
      case 'APPROVE': return 'bg-green-100 text-green-800 border-green-300';
      case 'REJECT': return 'bg-red-100 text-red-800 border-red-300';
      case 'ABSTAIN': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-50 text-gray-500 border-gray-200';
    }
  };

  const hasQuorum = votingStatus?.quorumReached;
  const canAward = hasQuorum && votingStatus?.majorityDecision === 'APPROVE';

  return (
    <div className="space-y-6">
      {/* Voting Status Card */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-lg mr-4">
              <UserGroupIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Committee Voting</h2>
              <p className="text-sm text-gray-500">
                {votingStatus?.totalMembers || 0} members • {votingStatus?.votedMembers || 0} votes cast
              </p>
            </div>
          </div>

          {tender?.status === 'UNDER_EVALUATION' && (
            <button
              onClick={() => setShowVoteModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
            >
              <HandThumbUpIcon className="h-4 w-4 mr-2" />
              Cast Your Vote
            </button>
          )}
        </div>

        {/* Voting Progress Bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-600">Voting Progress</span>
            <span className="font-medium">
              {votingStatus?.votedMembers || 0} / {votingStatus?.totalMembers || 0} Votes
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div className="flex h-full">
              <div className="bg-green-500 h-full transition-all" style={{ width: `${((votingStatus?.approveVotes || 0) / (votingStatus?.totalMembers || 1)) * 100}%` }} />
              <div className="bg-red-500 h-full transition-all" style={{ width: `${((votingStatus?.rejectVotes || 0) / (votingStatus?.totalMembers || 1)) * 100}%` }} />
              <div className="bg-gray-400 h-full transition-all" style={{ width: `${((votingStatus?.abstainVotes || 0) / (votingStatus?.totalMembers || 1)) * 100}%` }} />
            </div>
          </div>
          <div className="flex items-center justify-between mt-2 text-xs">
            <div className="flex items-center"><div className="w-3 h-3 bg-green-500 rounded mr-1" /> Approve ({votingStatus?.approveVotes || 0})</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-red-500 rounded mr-1" /> Reject ({votingStatus?.rejectVotes || 0})</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-gray-400 rounded mr-1" /> Abstain ({votingStatus?.abstainVotes || 0})</div>
            <div className="flex items-center"><div className="w-3 h-3 bg-gray-200 rounded mr-1" /> Pending ({votingStatus?.pendingVotes || 0})</div>
          </div>
        </div>

        {/* Quorum Status */}
        <div className={`p-4 rounded-lg mb-6 ${hasQuorum ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
          <div className="flex items-center">
            {hasQuorum ? (
              <ShieldCheckIcon className="h-5 w-5 text-green-600 mr-2" />
            ) : (
              <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2" />
            )}
            <div>
              <p className={`font-medium ${hasQuorum ? 'text-green-900' : 'text-yellow-900'}`}>
                {hasQuorum ? 'Quorum Reached ✅' : 'Awaiting Quorum ⏳'}
              </p>
              <p className="text-sm text-gray-600">
                {hasQuorum 
                  ? `Majority decision: ${votingStatus?.majorityDecision}. Committee can proceed.`
                  : `Need ${(votingStatus?.quorumRequired || 0) - (votingStatus?.votedMembers || 0)} more vote(s) for quorum.`
                }
              </p>
            </div>
          </div>
        </div>

        {/* Award Button */}
        {canAward && (
          <div className="text-center">
            <button
              onClick={() => setShowAwardModal(true)}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center mx-auto font-semibold"
            >
              <TrophyIcon className="h-5 w-5 mr-2" />
              Proceed to Award Tender
            </button>
          </div>
        )}

        {/* Committee Members List */}
        <div className="mt-6">
          <button onClick={() => setExpandedMembers(!expandedMembers)} className="w-full flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Committee Members</h3>
            {expandedMembers ? <ChevronUpIcon className="h-5 w-5 text-gray-400" /> : <ChevronDownIcon className="h-5 w-5 text-gray-400" />}
          </button>

          <AnimatePresence>
            {expandedMembers && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="space-y-3">
                  {votingStatus?.members?.map((member, index) => (
                    <motion.div key={index} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                          <span className="text-blue-700 font-medium">{member.user?.fullName?.charAt(0) || '?'}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{member.user?.fullName || 'Unknown'}</p>
                          <p className="text-sm text-gray-500">{member.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        {member.hasVoted ? (
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getVoteColor(member.vote)}`}>
                            {member.vote}
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm flex items-center">
                            <ClockIcon className="h-3 w-3 mr-1" /> Pending
                          </span>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Vote Modal */}
      <AnimatePresence>
        {showVoteModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowVoteModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Cast Your Vote</h3>
              <p className="text-sm text-gray-500 mb-4">Your vote will be recorded in the audit trail</p>

              <div className="space-y-3 mb-6">
                {voteOptions.map((option) => (
                  <button key={option.value} onClick={() => setSelectedVote(option.value)}
                    className={`w-full p-4 border-2 rounded-xl flex items-center transition-all ${
                      selectedVote === option.value
                        ? `border-${option.color}-500 bg-${option.color}-50`
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <option.icon className={`h-6 w-6 text-${option.color}-600 mr-3`} />
                    <div className="text-left">
                      <p className="font-medium">{option.label}</p>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                    {selectedVote === option.value && <CheckCircleIcon className={`h-5 w-5 text-${option.color}-600 ml-auto`} />}
                  </button>
                ))}
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Comments</label>
                <textarea value={voteComment} onChange={(e) => setVoteComment(e.target.value)} placeholder="Provide your reasoning..." className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500" rows="3" />
              </div>

              <div className="flex items-center justify-end space-x-3">
                <button onClick={() => setShowVoteModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={() => voteMutation.mutate()} disabled={!selectedVote || voteMutation.isLoading} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  {voteMutation.isLoading ? 'Submitting...' : 'Submit Vote'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Award Modal */}
      <AnimatePresence>
        {showAwardModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setShowAwardModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
              <div className="text-center mb-6">
                <TrophyIcon className="h-12 w-12 text-yellow-500 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-900">Confirm Award</h3>
                <p className="text-sm text-gray-500 mt-1">Select the winning bidder</p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Vote Summary</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex justify-between"><span>✅ Approve:</span><span className="font-medium text-green-600">{votingStatus?.approveVotes || 0}</span></div>
                  <div className="flex justify-between"><span>❌ Reject:</span><span className="font-medium text-red-600">{votingStatus?.rejectVotes || 0}</span></div>
                  <div className="flex justify-between"><span>⏸️ Abstain:</span><span className="font-medium text-gray-600">{votingStatus?.abstainVotes || 0}</span></div>
                  <div className="flex justify-between"><span>👥 Total:</span><span className="font-medium">{votingStatus?.totalMembers || 0}</span></div>
                </div>
              </div>

              {/* Bid Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Winning Bid</label>
                <div className="space-y-2">
                  {bids?.filter(b => b.status !== 'DRAFT').map((bid) => (
                    <label key={bid._id} className={`flex items-center p-3 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedBidForAward === bid._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                    }`}>
                      <input type="radio" name="awardBid" value={bid._id} checked={selectedBidForAward === bid._id} onChange={(e) => setSelectedBidForAward(e.target.value)} className="mr-3" />
                      <div className="flex-1">
                        <p className="font-medium">{bid.bidder?.companyName}</p>
                        <p className="text-sm text-gray-500">Score: {bid.totalWeightedScore?.toFixed(1)}% • ${bid.totalBidValue?.toLocaleString()}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3">
                <button onClick={() => setShowAwardModal(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={() => awardMutation.mutate()} disabled={!selectedBidForAward || awardMutation.isLoading} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                  {awardMutation.isLoading ? 'Processing...' : 'Confirm Award'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CommitteeVotes;