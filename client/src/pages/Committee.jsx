import React from 'react';
import { useQuery } from 'react-query';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  UserGroupIcon,
  CheckCircleIcon,
  ClockIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const Committee = () => {
  const navigate = useNavigate();

  const { data, isLoading } = useQuery('committee-tenders', async () => {
    const response = await axios.get(`${API_URL}/api/tenders`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      params: { status: 'UNDER_EVALUATION', limit: 20 }
    });
    return response.data.data;
  });

  if (isLoading) return <LoadingSpinner />;

  const tenders = data?.tenders || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UserGroupIcon className="h-7 w-7 mr-3 text-purple-600" />
            Committee Review
          </h1>
          <p className="text-sm text-gray-500 mt-1">Tenders requiring committee voting</p>
        </div>

        {tenders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <UserGroupIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Committee Reviews</h3>
            <p className="text-gray-500">Tenders under evaluation requiring committee votes will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {tenders.map((tender, index) => (
              <motion.div
                key={tender._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => navigate(`/tenders/${tender._id}`)}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 hover:shadow-md cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <UserGroupIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{tender.title}</h3>
                    <p className="text-sm text-gray-500">{tender.tenderNumber} • {tender.department}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm flex items-center">
                    <ClockIcon className="h-4 w-4 mr-1" /> Under Evaluation
                  </span>
                  <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Committee;