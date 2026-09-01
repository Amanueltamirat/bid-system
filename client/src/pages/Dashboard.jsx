import React, { useState, useEffect } from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  ArrowTrendingUpIcon,
  BuildingOfficeIcon,
  SparklesIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import { API_URL, useAuth } from '../contexts/AuthContext';

// Components
import StatCard from '../components/StatCard';
import RecentActivity from '../components/RecentActivity';
import AIInsightWidget from '../components/AIInsightWidget';
import LoadingSpinner from '../components/LoadingSpinner';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Title, Tooltip, Legend, Filler
);

const Dashboard = () => {
  const { isBidder, isInnerCircle, user } = useAuth();
  const [timeRange, setTimeRange] = useState('month'); 
  

  const { data, isLoading } = useQuery('dashboard-data', async () => {
  const [stats, tenders, analytics, insights] = await Promise.all([
    axios.get('/dashboard/stats'),
    axios.get('/dashboard/active-tenders?limit=5'),
    axios.get(`/dashboard/analytics?range=${timeRange}`),
    axios.get('/ai/dashboard-insights')
  ]);
  
  return { stats: stats.data.data, tenders: tenders.data.data, analytics: analytics.data.data, insights: insights.data.data };
}, { staleTime: 5 * 60 * 1000 });

  // ✅ Helper to get auth header
  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });
  const { data: myBids } = useQuery('my-bids', async () => {
  const res = await axios.get(`${API_URL}/api/bids/my-bids`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });
  return res.data.data || [];
}, { enabled: isBidder });

const { data: wonBids } = useQuery('my-won-bids', async () => {
  const res = await axios.get(`${API_URL}/api/bids/my-won-bids`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });
  return res.data.data || [];
}, { enabled: isBidder });

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery(
    'dashboard-stats',
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/stats`, getAuthHeaders());
      return response.data.data;
    }
  );

  // Fetch active tenders
  const { data: tenders, isLoading: tendersLoading } = useQuery(
    'active-tenders',
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/active-tenders?limit=5`, getAuthHeaders());
      return response.data.data;
    }
  );

  // Fetch analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery(
    ['analytics', timeRange],
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/analytics?range=${timeRange}`, getAuthHeaders());
      return response.data.data;
    }
  );

  // Fetch AI insights
  const { data: aiInsights } = useQuery(
    'ai-insights',
    async () => {
      const response = await axios.get(`${API_URL}/api/ai/dashboard-insights`, getAuthHeaders());
      return response.data.data;
    }
  );

  // Show loading only if all main queries are loading
  if (statsLoading && tendersLoading && analyticsLoading) {
    return <LoadingSpinner />;
  }

  // Chart data
  const procurementTrendData = {
    labels: analytics?.procurementTrend?.labels || [],
    datasets: [{
      label: 'Procurement Value',
      data: analytics?.procurementTrend?.values || [],
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      fill: true,
      tension: 0.4
    }]
  };

  const departmentDistributionData = {
    labels: analytics?.departmentDistribution?.labels || [],
    datasets: [{
      data: analytics?.departmentDistribution?.values || [],
      backgroundColor: [
        'rgba(59, 130, 246, 0.8)',
        'rgba(16, 185, 129, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(239, 68, 68, 0.8)',
        'rgba(139, 92, 246, 0.8)',
      ],
      borderWidth: 0
    }]
  };

  const savingsData = {
    labels: analytics?.savingsData?.labels || [],
    datasets: [
      {
        label: 'Estimated Budget',
        data: analytics?.savingsData?.budgets || [],
        backgroundColor: 'rgba(156, 163, 175, 0.8)',
      },
      {
        label: 'Actual Award',
        data: analytics?.savingsData?.actuals || [],
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
      }
    ]
  };



  if (isBidder) {
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Welcome */}
      <div className="bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-2xl p-8 mb-6">
        <h1 className="text-3xl font-bold">Welcome, {user?.fullName || 'Bidder'}!</h1>
        <p className="text-blue-100 mt-2">Here's your bidding overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Bids', value: myBids?.length || 0, icon: '📝', color: 'bg-blue-50 text-blue-700' },
          { label: 'Under Review', value: myBids?.filter(b => b.status === 'SUBMITTED').length || 0, icon: '⏳', color: 'bg-yellow-50 text-yellow-700' },
          { label: 'Won', value: wonBids?.length || 0, icon: '🏆', color: 'bg-green-50 text-green-700' },
          { label: 'Available Tenders', value: '...', icon: '📋', color: 'bg-purple-50 text-purple-700' },
        ].map((stat, i) => (
          <div key={i} className={`${stat.color} rounded-xl p-5`}>
            <p className="text-3xl mb-1">{stat.icon}</p>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-sm opacity-75">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* My Recent Bids */}
      <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">📝 My Recent Bids</h2>
        {myBids?.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No bids submitted yet</p>
            <Link to="/tenders" className="text-blue-600 hover:underline mt-2 inline-block">Browse Available Tenders</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myBids?.slice(0, 5).map(bid => (
              <div key={bid._id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                <div>
                  <p className="font-medium">{bid.tender?.title}</p>
                  <p className="text-sm text-gray-500">{bid.tender?.tenderNumber} • {bid.tender?.department}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">${bid.totalBidValue?.toLocaleString()}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    bid.status === 'AWARDED' ? 'bg-green-100 text-green-800' :
                    bid.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-800' :
                    bid.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-800'
                  }`}>{bid.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Won Tenders */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-lg font-semibold mb-4">🏆 Won Tenders</h2>
        {wonBids?.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No won tenders yet</p>
        ) : (
          <div className="space-y-3">
            {wonBids?.map(bid => (
              <Link key={bid._id} to={`/tenders/${bid.tender?._id}/winners`} className="block p-4 border rounded-lg hover:bg-green-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-green-800">{bid.tender?.title}</p>
                    <p className="text-sm text-gray-500">{bid.tender?.tenderNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-700">${bid.totalBidValue?.toLocaleString()}</p>
                    <p className="text-xs text-green-600">{bid.lineItems?.length} items awarded</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome back, {user?.fullName || 'User'}
              </h1>
              <p className="text-gray-500 mt-1">
                Here's what's happening with procurement today
              </p>
            </div>
            <div className="flex items-center space-x-1">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-2 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 w-[42%]"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
              <Link
                to="/reports"
                className=" px-2 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Generate Report
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <StatCard
            title="Active Tenders"
            value={stats?.activeTenders || 0}
            icon={<DocumentTextIcon className="h-4 w-6" />}
            trend={stats?.tenderTrend || 0}
            color="blue"
          />
          <StatCard
            title="Under Evaluation"
            value={stats?.underEvaluation || 0}
            icon={<ClockIcon className="h-4 w-6" />}
            trend={stats?.evaluationTrend || 0}
            color="yellow"
          />
          <StatCard
            title="Total Procurement Value"
            value={`$${(stats?.totalValue || 0).toLocaleString()}`}
            icon={<CurrencyDollarIcon className="h-4 w-6" />}
            trend={stats?.valueTrend || 0}
            color="green"
          />
          <StatCard
            title="Cost Savings"
            value={`$${(stats?.savings || 0).toLocaleString()}`}
            icon={<ArrowTrendingUpIcon className="h-4 w-6" />}
            trend={stats?.savingsTrend || 0}
            color="purple"
          />
        </motion.div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 bg-white rounded-xl shadow-sm p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Procurement Trend</h3>
              <span className="text-sm text-gray-500">Last {timeRange}</span>
            </div>
            <div className="h-80">
              <Line data={procurementTrendData} options={{
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, ticks: { callback: (value) => `$${value.toLocaleString()}` } } }
              }} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl shadow-sm p-6"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">By Department</h3>
            <div className="h-64">
              <Doughnut data={departmentDistributionData} options={{
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } }
              }} />
            </div>
          </motion.div>
        </div>

        {/* Savings Comparison */}
        {/* <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Cost Savings Analysis</h3>
          <div className="h-80">
            <Bar data={savingsData} options={{
              responsive: true, maintainAspectRatio: false,
              plugins: { legend: { position: 'top' } },
              scales: { y: { beginAtZero: true, ticks: { callback: (value) => `$${value.toLocaleString()}` } } }
            }} />
          </div>
        </motion.div> */}

        {/* Bottom Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Active Tenders</h3>
              <Link to="/tenders" className="text-sm text-blue-600 hover:text-blue-700 flex items-center">
                View All <ChevronRightIcon className="h-4 w-4 ml-1" />
              </Link>
            </div>
            <div className="space-y-3">
              {tenders?.length > 0 ? tenders.map((tender) => (
                <Link key={tender._id} to={`/tenders/${tender._id}`} className="block p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{tender.title}</div>
                      <div className="text-sm text-gray-500 mt-1">{tender.tenderNumber} • {tender.department}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-gray-900">{tender.bidCount || 0} Bids</div>
                    </div>
                  </div>
                </Link>
              )) : (
                <p className="text-gray-500 text-center py-4">No active tenders</p>
              )}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <AIInsightWidget insights={aiInsights} />
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="mt-8">
          <RecentActivity />
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;