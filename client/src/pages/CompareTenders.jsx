import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  MagnifyingGlassIcon,
  ChartBarIcon,
  DocumentTextIcon,
  CalendarIcon,
  ChevronRightIcon,
  BuildingOfficeIcon,
  TrophyIcon,
  ClockIcon,
  CheckCircleIcon,
  FunnelIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const CompareTenders = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState('evaluation'); // evaluation | awarded

  // Fetch tenders that have bids
  const { data, isLoading } = useQuery(
    ['tenders-for-comparison', searchTerm, statusFilter],
    async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await axios.get(`${API_URL}/api/tenders?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    }
  );

  // ✅ Filter based on active tab
  const eligibleTenders = data?.tenders?.filter(tender => {
    if (activeTab === 'evaluation') {
      // Only show tenders that need comparison
      return tender.status === 'UNDER_EVALUATION' && tender.bidCount > 0;
    }
    if (activeTab === 'awarded') {
      // Show awarded/completed tenders
      return tender.status === 'AWARDED' || tender.status === 'COMPLETED';
    }
    return false;
  }) || [];

  const getStatusBadge = (status) => {
    const badges = {
      DRAFT: { color: 'gray', icon: DocumentTextIcon, label: 'Draft', bg: 'bg-gray-100', text: 'text-gray-800' },
      PUBLISHED: { color: 'blue', icon: ClockIcon, label: 'Published', bg: 'bg-blue-100', text: 'text-blue-800' },
      UNDER_EVALUATION: { color: 'yellow', icon: ChartBarIcon, label: 'Under Evaluation', bg: 'bg-yellow-100', text: 'text-yellow-800' },
      AWARDED: { color: 'green', icon: TrophyIcon, label: 'Awarded', bg: 'bg-green-100', text: 'text-green-800' },
      COMPLETED: { color: 'purple', icon: CheckCircleIcon, label: 'Completed', bg: 'bg-purple-100', text: 'text-purple-800' },
      CANCELLED: { color: 'red', icon: DocumentTextIcon, label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-800' }
    };
    return badges[status] || badges.DRAFT;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center">
                <ChartBarIcon className="h-7 w-7 mr-3 text-blue-600" />
                Bid Comparison
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {activeTab === 'evaluation' 
                  ? 'Select a tender under evaluation to compare bids'
                  : 'View awarded tender results'}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center space-x-1 mt-4 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setActiveTab('evaluation')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'evaluation' 
                  ? 'bg-white text-blue-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🔍 Pending Comparison
            </button>
            <button
              onClick={() => setActiveTab('awarded')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'awarded' 
                  ? 'bg-white text-green-600 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              🏆 Awarded Tenders
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search tenders..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Status</option>
              <option value="UNDER_EVALUATION">Under Evaluation</option>
              <option value="AWARDED">Awarded</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        {/* Tenders List */}
        {isLoading ? (
          <LoadingSpinner />
        ) : eligibleTenders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {activeTab === 'evaluation' 
                ? 'No Tenders Pending Comparison' 
                : 'No Awarded Tenders'}
            </h3>
            <p className="text-gray-500 mb-4">
              {activeTab === 'evaluation'
                ? 'Tenders under evaluation with submitted bids will appear here.'
                : 'Awarded tenders will appear here once a winner is selected.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {eligibleTenders.map((tender, index) => {
              const statusBadge = getStatusBadge(tender.status);
              const StatusIcon = statusBadge.icon;
              const isAwarded = tender.status === 'AWARDED' || tender.status === 'COMPLETED';
              
              return (
                <motion.div
                  key={tender._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => {
                    if (isAwarded) {
                      navigate(`/tenders/${tender._id}/winners`);
                    } else {
                      navigate(`/tenders/${tender._id}/comparison`);
                    }
                  }}
                  className={`bg-white rounded-xl shadow-sm border cursor-pointer transition-all ${
                    isAwarded 
                      ? 'border-green-200 hover:border-green-400 hover:shadow-md' 
                      : 'border-gray-200 hover:border-blue-400 hover:shadow-md'
                  }`}
                >
                  <div className="p-6">
                    {/* Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                          {tender.title}
                        </h3>
                        <p className="text-xs text-gray-500 font-mono">
                          {tender.tenderNumber}
                        </p>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ml-2 flex-shrink-0 ${statusBadge.bg} ${statusBadge.text}`}>
                        <StatusIcon className="h-3 w-3 mr-1" />
                        {statusBadge.label}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <BuildingOfficeIcon className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="truncate">{tender.department}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <DocumentTextIcon className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span>{tender.items?.length || 0} item{(tender.items?.length || 0) !== 1 ? 's' : ''}</span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <CalendarIcon className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span>
                          {tender.timeline?.submissionDeadline 
                            ? new Date(tender.timeline.submissionDeadline).toLocaleDateString()
                            : 'N/A'}
                        </span>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div className="flex items-center">
                        {isAwarded ? (
                          <TrophyIcon className="h-5 w-5 text-yellow-500 mr-2" />
                        ) : (
                          <ChartBarIcon className="h-5 w-5 text-blue-500 mr-2" />
                        )}
                        <span className="text-sm font-medium text-gray-900">
                          {tender.bidCount || 0} Bid{(tender.bidCount || 0) !== 1 ? 's' : ''}
                        </span>
                      </div>
                      
                      {isAwarded ? (
                        <span className="text-green-600 font-medium text-sm flex items-center">
                          View Winners <ChevronRightIcon className="h-4 w-4 ml-1" />
                        </span>
                      ) : (
                        <span className="text-blue-600 font-medium text-sm flex items-center">
                          Compare <ChevronRightIcon className="h-4 w-4 ml-1" />
                        </span>
                      )}
                    </div>

                    {/* Awarded Info */}
                    {isAwarded && tender.awardDetails && (
                      <div className="mt-3 pt-3 border-t border-gray-100">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-green-700">
                            🏆 Awarded: {new Date(tender.awardDetails.awardDate || tender.timeline?.awardDate).toLocaleDateString()}
                          </span>
                          <span className="text-green-600 font-medium">
                            ${tender.awardDetails.totalAwardValue?.toLocaleString() || 'N/A'}
                          </span>
                        </div>
                        {tender.awardDetails.awardedBids?.length > 0 && (
                          <div className="mt-1 text-xs text-gray-600">
                            Winner: {tender.awardDetails.awardedBids.map(a => a.bidderName).join(', ')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompareTenders;