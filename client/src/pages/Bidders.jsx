import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  BuildingOfficeIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PlusIcon,
  EyeIcon,
  ShieldCheckIcon,
  // BanIcon,
  ExclamationCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';
import ActionMenu from '../components/ActionMenu';

const Bidders = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery('bidders', async () => {
    const params = new URLSearchParams();
    if (searchTerm) params.append('search', searchTerm);
    if (statusFilter) params.append('status', statusFilter);
    
    const response = await axios.get(`${API_URL}/api/bidders?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    // console.log(response)
    return response.data.data || [];
  });

  const verifyMutation = useMutation(
    async (bidderId) => {
      await axios.post(`${API_URL}/api/bidders/${bidderId}/verify`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    },
    {
      onSuccess: () => {
        toast.success('Bidder verified!');
        queryClient.invalidateQueries('bidders');
      }
    }
  );

  const blacklistMutation = useMutation(
    async ({ bidderId, reason }) => {
      await axios.post(`${API_URL}/api/bidders/${bidderId}/blacklist`, { reason }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    },
    {
      onSuccess: () => {
        toast.success('Bidder blacklisted');
        queryClient.invalidateQueries('bidders');
      }
    }
  );

  if (isLoading) return <LoadingSpinner />;

  const getStatusBadge = (status) => {
    const badges = {
      ACTIVE: { color: 'green', icon: CheckCircleIcon, label: 'Active' },
      PENDING_VERIFICATION: { color: 'yellow', icon: ClockIcon, label: 'Pending' },
      BLACKLISTED: { color: 'red', icon: XCircleIcon, label: 'Blacklisted' },
      INACTIVE: { color: 'gray', icon: XCircleIcon, label: 'Inactive' }
    };
    const badge = badges[status] || badges.INACTIVE;
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-${badge.color}-100 text-${badge.color}-800`}>
        <badge.icon className="h-3 w-3 mr-1" />{badge.label}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <BuildingOfficeIcon className="h-7 w-7 mr-3 text-blue-600" />
              Registered Bidders
            </h1>
            <p className="text-sm text-gray-500 mt-1">{data?.length || 0} bidders registered</p>
          </div>
          <button onClick={() => navigate('/bidders/register')} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center">
            <PlusIcon className="h-4 w-4 mr-2" />Register Bidder
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input type="text" placeholder="Search bidders..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg" />
            </div>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-4 py-2 border rounded-lg">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_VERIFICATION">Pending</option>
              <option value="BLACKLISTED">Blacklisted</option>
            </select>
          </div>
        </div>

        {/* Bidders Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.map((bidder, index) => (
            <motion.div key={bidder._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-gray-900">{bidder.companyName}</h3>
                {getStatusBadge(bidder.status)}
              </div>
              <p className="text-xs text-gray-500 mb-2">{bidder.registrationNumber}</p>
              <div className="space-y-1 text-sm text-gray-600 mb-4">
                <p>{bidder.primaryContact?.email}</p>
                <p>{bidder.contactInfo?.phone}</p>
                <p className="text-xs">{bidder.contactInfo?.address?.city}, {bidder.contactInfo?.address?.country}</p>
              </div>
              {/* <div className="flex items-center justify-between pt-3 border-t">
                <button onClick={() => navigate(`/bidders/${bidder._id}`)} className="text-blue-600 hover:text-blue-700 text-sm flex items-center">
                  <EyeIcon className="h-4 w-4 mr-1" />View
                </button>
                <div className="flex items-center space-x-2">
                  {bidder.status === 'PENDING_VERIFICATION' && (
                    <button onClick={() => verifyMutation.mutate(bidder._id)} className="text-green-600 hover:text-green-700" title="Verify">
                      <ShieldCheckIcon className="h-5 w-5" />
                    </button>
                  )}
                  {bidder.status !== 'BLACKLISTED' && (
                    <button onClick={() => {
                      const reason = prompt('Reason for blacklisting:');
                      if (reason) blacklistMutation.mutate({ bidderId: bidder._id, reason });
                    }} className="text-red-500 hover:text-red-700" title="Blacklist">
                      <ExclamationCircleIcon className="h-5 w-5" />
                    </button>
                  )}
                </div>
              </div> */}
              <div className="flex items-center justify-end">
                <ActionMenu
                  items={[
                    { label: 'View Details',
                      //  icon: EyeIcon, 
                       onClick: () => navigate(`/bidders/${bidder._id}`) },
                    bidder.status === 'PENDING_VERIFICATION' && {
                      label: 'Verify & Activate',
                      icon: ShieldCheckIcon,
                      onClick: () => verifyMutation.mutate(bidder._id),
                    },
                    bidder.status !== 'BLACKLISTED' && {
                      label: 'Blacklist Bidder',
                      // icon: BanIcon,
                      danger: true,
                      onClick: () => {
                        const reason = prompt('Reason for blacklisting:');
                        if (reason) {
                          blacklistMutation.mutate({ bidderId: bidder._id, reason });
                        }
                      },
                    },
                  ].filter(Boolean)}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Bidders;