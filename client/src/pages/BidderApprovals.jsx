import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircleIcon, XCircleIcon, BuildingOfficeIcon,
  EnvelopeIcon, PhoneIcon, UserIcon,
  MagnifyingGlassIcon, ArrowPathIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

// const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BidderApprovals = () => {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [search, setSearch] = useState('');

  const { data: pending, isLoading, refetch } = useQuery(
    'pending-bidders',
    async () => {
      const res = await axios.get(`${API_URL}/api/bidders/admin/pending`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data || [];
    }
  );

  const approveMutation = useMutation(
    async (id) => {
      const res = await axios.post(
        `${API_URL}/api/bidders/admin/${id}/approve`,
        { notes: 'Approved by admin' },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Bidder approved');
        queryClient.invalidateQueries('pending-bidders');
        setSelected(null);
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
    }
  );

  const rejectMutation = useMutation(
    async ({ id, reason }) => {
      const res = await axios.post(
        `${API_URL}/api/bidders/admin/${id}/reject`,
        { reason },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Bidder rejected');
        queryClient.invalidateQueries('pending-bidders');
        setShowRejectModal(false);
        setRejectReason('');
        setSelected(null);
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
    }
  );

  if (isLoading) return <LoadingSpinner />;

  const filtered = (pending || []).filter((b) =>
    !search || b.companyName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center">
            <BuildingOfficeIcon className="h-7 w-7 mr-3 text-blue-600" />
            Bidder Approvals
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {pending?.length || 0} pending application{(pending?.length || 0) !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="p-2 border rounded-lg hover:bg-gray-50"
        >
          <ArrowPathIcon className="h-5 w-5 text-gray-600" />
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by company name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
        </div>
      </div>

      {/* Empty */}
      {filtered.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <CheckCircleIcon className="h-16 w-16 text-green-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-500">No pending applications to review.</p>
        </div>
      )}

      {/* List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Applications List */}
        <div className="space-y-3">
          {filtered.map((bidder) => (
            <motion.div
              key={bidder._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => setSelected(bidder)}
              className={`bg-white rounded-xl p-4 border-2 cursor-pointer transition-all ${
                selected?._id === bidder._id
                  ? 'border-blue-500 shadow-md'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold">{bidder.companyName}</h3>
                  <p className="text-xs text-gray-500">
                    Reg: {bidder.registrationNumber}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {bidder.primaryContact?.email}
                  </p>
                </div>
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full font-medium">
                  Pending
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Applied: {new Date(bidder.createdAt).toLocaleDateString()}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Detail Panel */}
        <div className="bg-white rounded-xl shadow-sm p-6 sticky top-6 h-fit">
          {!selected ? (
            <div className="text-center py-12">
              <UserIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Select an application to review</p>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold mb-4">{selected.companyName}</h2>

              <div className="space-y-4 mb-6">
                <InfoRow label="Registration #" value={selected.registrationNumber} />
                <InfoRow label="Tax ID" value={selected.taxId || '—'} />
                <InfoRow label="Type" value={selected.type?.replace(/_/g, ' ')} />
                <InfoRow label="Contact Name" value={selected.primaryContact?.name} />
                <InfoRow
                  label="Email"
                  value={selected.primaryContact?.email}
                  icon={EnvelopeIcon}
                />
                <InfoRow
                  label="Phone"
                  value={selected.primaryContact?.phone || '—'}
                  icon={PhoneIcon}
                />
                <InfoRow
                  label="Address"
                  value={[
                    selected.contactInfo?.address?.city,
                    selected.contactInfo?.address?.country,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                />
                <InfoRow
                  label="Applied On"
                  value={new Date(selected.createdAt).toLocaleString()}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => approveMutation.mutate(selected._id)}
                  disabled={approveMutation.isLoading}
                  className="flex-1 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center justify-center font-medium"
                >
                  <CheckCircleIcon className="h-5 w-5 mr-2" />
                  {approveMutation.isLoading ? 'Approving...' : 'Approve'}
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="flex-1 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center font-medium"
                >
                  <XCircleIcon className="h-5 w-5 mr-2" />
                  Reject
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowRejectModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-2">Reject Application</h3>
              <p className="text-sm text-gray-500 mb-4">
                The bidder will be notified by email. Please provide a clear reason.
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                rows="4"
                placeholder="Reason for rejection (required)..."
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-red-500 mb-4"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() =>
                    rejectMutation.mutate({ id: selected._id, reason: rejectReason })
                  }
                  disabled={rejectReason.trim().length < 5 || rejectMutation.isLoading}
                  className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {rejectMutation.isLoading ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const InfoRow = ({ label, value, icon: Icon }) => (
  <div className="flex justify-between items-start text-sm">
    <span className="text-gray-500 flex items-center">
      {Icon && <Icon className="h-4 w-4 mr-1 text-gray-400" />}
      {label}
    </span>
    <span className="font-medium text-gray-900 text-right ml-4">{value || '—'}</span>
  </div>
);

export default BidderApprovals;