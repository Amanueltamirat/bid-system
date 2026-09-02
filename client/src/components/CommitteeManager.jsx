import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  UserGroupIcon, PlusIcon, TrashIcon, UserIcon,
  ShieldCheckIcon, XCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

const CommitteeManager = ({ tenderId, tenderStatus }) => {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState('MEMBER');

  // Fetch committee members
  const { data: committeeData, isLoading } = useQuery(
    ['committee', tenderId],
    async () => {
      const res = await axios.get(`${API_URL}/api/tenders/${tenderId}/committee`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data.data;
    },
    { enabled: !!tenderId }
  );

  // Fetch available users
  const { data: availableUsers } = useQuery(
    ['available-committee', tenderId],
    async () => {
      const res = await axios.get(`${API_URL}/api/tenders/available-committee?tenderId=${tenderId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data.data || [];
    },
    { enabled: showAddModal }
  );

  // Add member mutation
  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await axios.post(
        `${API_URL}/api/tenders/${tenderId}/committee`,
        { userId: selectedUserId, role: selectedRole },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Member added!');
      setShowAddModal(false);
      setSelectedUserId('');
      setSelectedRole('MEMBER');
      queryClient.invalidateQueries(['committee', tenderId]);
      queryClient.invalidateQueries(['available-committee', tenderId]);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to add member')
  });

  // Remove member mutation
  const removeMutation = useMutation({
    mutationFn: async (userId) => {
      const res = await axios.delete(
        `${API_URL}/api/tenders/${tenderId}/committee/${userId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Member removed!');
      queryClient.invalidateQueries(['committee', tenderId]);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed to remove member')
  });

  const members = committeeData?.members || [];

  console.log(members)

  const canEdit = ['DRAFT', 'PUBLISHED', 'UNDER_EVALUATION'].includes(tenderStatus);

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <p className="text-gray-500 text-center">Loading committee...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center">
          <UserGroupIcon className="h-5 w-5 mr-2 text-blue-600" />
          Committee Members ({members.length})
        </h3>
        {canEdit && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-1" /> Add Member
          </button>
        )}
      </div>

      {/* Members List */}
      {members.length === 0 ? (
        <div className="text-center py-8 bg-gray-50 rounded-lg">
          <UserIcon className="h-10 w-10 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm">No committee members assigned</p>
          {canEdit && (
            <button
              onClick={() => setShowAddModal(true)}
              className="mt-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              + Add members
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((member, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex items-center">
                <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                  <span className="text-blue-700 font-medium text-sm">
                    {member.user?.fullName?.charAt(0) || '?'}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-sm">{member.user?.fullName || 'Unknown'}</p>
                  <p className="text-xs text-gray-500">
                      {member.user?.department || 'N/A'} • {member.role} • Weight: {member.weight || 1}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {member.hasVoted ? (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    member.vote === 'APPROVE' ? 'bg-green-100 text-green-800' :
                    member.vote === 'REJECT' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>
                    {member.vote}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded-full text-xs">
                    Pending
                  </span>
                )}
                {canEdit && !member.hasVoted && (
                  <button
                    onClick={() => removeMutation.mutate(member.user?._id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center">
                <PlusIcon className="h-5 w-5 mr-2 text-blue-600" />
                Add Committee Member
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded">
                <XCircleIcon className="h-5 w-5 text-gray-500" />
              </button>
            </div>

            {/* Select User */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select User</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Select a user --</option>
                {availableUsers?.map(user => (
                  <option key={user._id} value={user._id}>
                    {user.fullName} ({user.role}) - {user.department}
                  </option>
                ))}
              </select>
            </div>

            {/* Select Role */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Committee Role</label>
              <select
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="MEMBER">Member</option>
                <option value="CHAIRPERSON">Chairperson</option>
                <option value="TECHNICAL_EXPERT">Technical Expert</option>
                <option value="FINANCIAL_EXPERT">Financial Expert</option>
              </select>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => addMutation.mutate()}
                disabled={!selectedUserId || addMutation.isLoading}
                className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {addMutation.isLoading ? 'Adding...' : 'Add Member'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CommitteeManager;