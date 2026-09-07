import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ShieldCheckIcon,
  ChartBarIcon,
  DocumentTextIcon,
  ChevronRightIcon,
  CheckCircleIcon,
  ClockIcon,
  PlayIcon,
  ExclamationCircleIcon,
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const Evaluation = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all'); // all, ready, in-progress

  // Fetch tenders that can be evaluated
  const { data, isLoading, refetch } = useQuery('tenders-for-evaluation', async () => {
    const token = localStorage.getItem('token');
    console.log('🔍 Fetching tenders for evaluation...');

    const response = await axios.get(`${API_URL}/api/tenders`, {
      headers: { Authorization: `Bearer ${token}` },
      params: {
        status: 'PUBLISHED,UNDER_EVALUATION',
        sortBy: 'createdAt',
        sortOrder: 'desc',
        limit: 20,
      },
    });
    console.log('📦 Response:', response.data);
    return response.data.data;
  });

  // Start evaluation for a tender
  const startEvaluation = async (tenderId) => {
    try {
      await axios.post(
        `${API_URL}/api/tenders/${tenderId}/start-evaluation`,
        {},
        {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        }
      );
      refetch();
    } catch (error) {
      console.error('Failed to start evaluation:', error);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  const tenders = data?.tenders || [];

  // Filter tenders – now 'ready' requires at least 3 bids
  const filteredTenders = tenders.filter((tender) => {
    if (filter === 'ready')
      return tender.status === 'PUBLISHED' && tender.bidCount >= 3;
    if (filter === 'in-progress') return tender.status === 'UNDER_EVALUATION';
    return true;
  });

  // Helper to render the action button/status for each tender
  const renderAction = (tender) => {
    const isPublished = tender.status === 'PUBLISHED';
    const bidCount = tender.bidCount || 0;

    if (tender.status === 'UNDER_EVALUATION') {
      return (
        <button
          onClick={() => navigate(`/tenders/${tender._id}/evaluate`)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center text-sm"
        >
          <ShieldCheckIcon className="h-4 w-4 mr-1" />
          Evaluate
        </button>
      );
    }

    if (!isPublished) return null; // should not happen with query params

    if (bidCount === 0) {
      return <span className="text-sm text-gray-500">Waiting for bids</span>;
    }

    if (bidCount < 3) {
      return (
        <div className="flex items-center space-x-2">
          <span className="text-sm text-amber-600 flex items-center">
            <ExclamationCircleIcon className="h-4 w-4 mr-1" />
            Need {3 - bidCount} more bid{3 - bidCount > 1 ? 's' : ''}
          </span>
          <button
            disabled
            className="px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed text-sm"
          >
            <PlayIcon className="h-4 w-4 mr-1 inline" />
            Start Evaluation
          </button>
        </div>
      );
    }

    // bidCount >= 3
    return (
      <button
        onClick={() => startEvaluation(tender._id)}
        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center text-sm"
      >
        <PlayIcon className="h-4 w-4 mr-1" />
        Start Evaluation
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <ShieldCheckIcon className="h-7 w-7 mr-3 text-blue-600" />
              Bid Evaluation
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Select a tender to evaluate bids (minimum 3 bids required)
            </p>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center space-x-2 bg-white rounded-lg p-1 shadow-sm">
            {[
              { value: 'all', label: 'All' },
              { value: 'ready', label: 'Ready to Evaluate' },
              { value: 'in-progress', label: 'In Progress' },
            ].map((tab) => (
              <button
                key={tab.value}
                onClick={() => setFilter(tab.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === tab.value
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredTenders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No Tenders Found
            </h3>
            <p className="text-gray-500 mb-4">
              {filter === 'ready'
                ? 'No published tenders with at least 3 bids. Wait for more bids or publish new tenders.'
                : filter === 'in-progress'
                ? 'No tenders currently under evaluation.'
                : 'Publish tenders and receive at least 3 bids to start the evaluation process.'}
            </p>
            <button
              onClick={() => navigate('/tenders')}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Go to Tenders
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTenders.map((tender, index) => (
              <motion.div
                key={tender._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={`p-3 rounded-lg ${
                        tender.status === 'UNDER_EVALUATION'
                          ? 'bg-yellow-100'
                          : 'bg-blue-100'
                      }`}
                    >
                      {tender.status === 'UNDER_EVALUATION' ? (
                        <ClockIcon className="h-6 w-6 text-yellow-600" />
                      ) : (
                        <DocumentTextIcon className="h-6 w-6 text-blue-600" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {tender.title}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {tender.tenderNumber} • {tender.department} •{' '}
                        <span
                          className={
                            tender.bidCount >= 3
                              ? 'text-green-600 font-medium'
                              : 'text-amber-600'
                          }
                        >
                          {tender.bidCount || 0} bids
                        </span>
                        {tender.bidCount > 0 && tender.bidCount < 3 && (
                          <span className="ml-1 text-amber-600">
                            (minimum 3 required)
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    {/* Status badge */}
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        tender.status === 'UNDER_EVALUATION'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {tender.status === 'UNDER_EVALUATION'
                        ? 'In Progress'
                        : 'Ready'}
                    </span>

                    {/* Action button area */}
                    {renderAction(tender)}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Evaluation;