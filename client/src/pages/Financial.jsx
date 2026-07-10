import React from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  BanknotesIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const Financial = () => {
  const { data, isLoading } = useQuery('financial-overview', async () => {
    const response = await axios.get(`${API_URL}/api/dashboard/stats`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data.data;
  });

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <CurrencyDollarIcon className="h-7 w-7 mr-3 text-green-600" />
            Financial Overview
          </h1>
          <p className="text-sm text-gray-500 mt-1">Procurement financial summary</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Procurement Value', value: `$${(data?.totalValue || 0).toLocaleString()}`, icon: CurrencyDollarIcon, color: 'blue' },
            { label: 'Cost Savings', value: `$${(data?.savings || 0).toLocaleString()}`, icon: BanknotesIcon, color: 'green' },
            { label: 'Active Tenders Budget', value: `$${(data?.totalValue || 0).toLocaleString()}`, icon: ChartBarIcon, color: 'purple' },
            { label: 'Avg Bid Value', value: '$125,000', icon: ArrowTrendingUpIcon, color: 'orange' },
          ].map((stat, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center justify-between mb-3">
                <stat.icon className={`h-8 w-8 text-${stat.color}-500`} />
              </div>
              <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </motion.div>
          ))}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Detailed Financial Reports</h3>
          <p className="text-gray-500">Financial charts and detailed breakdowns coming soon.</p>
        </div>
      </div>
    </div>
  );
};

export default Financial;