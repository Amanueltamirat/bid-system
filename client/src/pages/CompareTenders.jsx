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
  FunnelIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';

const CompareTenders = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Fetch tenders that have bids
  const { data, isLoading } = useQuery(
    ['tenders-for-comparison', searchTerm, statusFilter],
    async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await axios.get(`http://localhost:5000/api/tenders?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    }
  );

  // Filter tenders that have bids or are under evaluation
  const eligibleTenders = data?.tenders?.filter(tender => 
    tender.bidCount > 0 || 
    tender.status === 'UNDER_EVALUATION' || 
    tender.status === 'AWARDED'
  ) || [];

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
                Select a tender to view and compare bids
              </p>
            </div>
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
              <option value="PUBLISHED">Published</option>
              <option value="UNDER_EVALUATION">Under Evaluation</option>
              <option value="AWARDED">Awarded</option>
            </select>
          </div>
        </div>

        {/* Tenders List */}
        {isLoading ? (
          <LoadingSpinner />
        ) : eligibleTenders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Tenders Available for Comparison</h3>
            <p className="text-gray-500 mb-4">
              Tenders with submitted bids will appear here once available.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {eligibleTenders.map((tender, index) => (
              <motion.div
                key={tender._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => navigate(`/tenders/${tender._id}/comparison`)}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 cursor-pointer transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                      {tender.title}
                    </h3>
                    <p className="text-xs text-gray-500 font-mono">
                      {tender.tenderNumber}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    tender.status === 'UNDER_EVALUATION' ? 'bg-yellow-100 text-yellow-800' :
                    tender.status === 'AWARDED' ? 'bg-green-100 text-green-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {tender.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <BuildingOfficeIcon className="h-4 w-4 mr-2" />
                    {tender.department}
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <DocumentTextIcon className="h-4 w-4 mr-2" />
                    {tender.items?.length || 0} items
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    {tender.timeline?.submissionDeadline 
                      ? new Date(tender.timeline.submissionDeadline).toLocaleDateString()
                      : 'N/A'}
                  </div>
                </div>

                {/* Bid Count Badge */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="flex items-center">
                    <ChartBarIcon className="h-5 w-5 text-blue-500 mr-2" />
                    <span className="text-sm font-medium text-gray-900">
                      {tender.bidCount || 0} Bid{tender.bidCount !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                </div>

                {/* Quick Stats */}
                {tender.bidCount > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Click to compare bids</span>
                      <span className="text-blue-600 font-medium">Compare →</span>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CompareTenders;