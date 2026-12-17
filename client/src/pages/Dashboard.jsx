import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, 
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  DocumentTextIcon, ClockIcon, CurrencyDollarIcon, ArrowTrendingUpIcon,
  SparklesIcon, ChevronRightIcon, DocumentArrowDownIcon, CheckCircleIcon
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
  const { isBidder, user } = useAuth();
  const [timeRange, setTimeRange] = useState('month'); 

  // ✅ Helper to get auth header
  const getAuthHeaders = () => ({
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
  });

  // ============================================
  // DATA FETCHING
  // ============================================
  const { data: myBids } = useQuery('my-bids', async () => {
    const res = await axios.get(`${API_URL}/api/bids/my-bids`, getAuthHeaders());
    return res.data.data || [];
  }, { enabled: isBidder });

  const { data: wonBids } = useQuery('my-won-bids', async () => {
    const res = await axios.get(`${API_URL}/api/bids/my-won-bids`, getAuthHeaders());
    return res.data.data || [];
  }, { enabled: isBidder });

  const { data: stats, isLoading: statsLoading } = useQuery(
    'dashboard-stats',
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/stats`, getAuthHeaders());
      return response.data.data;
    }
  );

  const { data: tenders, isLoading: tendersLoading } = useQuery(
    'active-tenders',
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/active-tenders?limit=5`, getAuthHeaders());
      return response.data.data;
    }
  );

  const { data: analytics, isLoading: analyticsLoading } = useQuery(
    ['analytics', timeRange],
    async () => {
      const response = await axios.get(`${API_URL}/api/dashboard/analytics?range=${timeRange}`, getAuthHeaders());
      return response.data.data;
    }
  );

  const { data: aiInsights } = useQuery(
    'ai-insights',
    async () => {
      const response = await axios.get(`${API_URL}/api/ai/dashboard-insights`, getAuthHeaders());
      return response.data.data;
    }
  );

  // Show loading only if all main queries are loading
  if (statsLoading && tendersLoading && analyticsLoading) {
    return <div className="py-20 flex justify-center"><LoadingSpinner /></div>;
  }

  // ============================================
  // CHART CONFIGURATION (chart.js)
  // ============================================
  const procurementTrendData = {
    labels: analytics?.procurementTrend?.labels || [],
    datasets: [{
      label: 'Procurement Value',
      data: analytics?.procurementTrend?.values || [],
      borderColor: '#3B82F6', // Tailwind Blue 500
      borderWidth: 3,
      pointBackgroundColor: '#ffffff',
      pointBorderColor: '#3B82F6',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
      fill: true,
      tension: 0.4, // Smooths the line
      // Gradient fill
      backgroundColor: (context) => {
        const ctx = context.chart.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.2)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');
        return gradient;
      }
    }]
  };

  const departmentDistributionData = {
    labels: analytics?.departmentDistribution?.labels || [],
    datasets: [{
      data: analytics?.departmentDistribution?.values || [],
      backgroundColor: [
        '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
      ],
      borderWidth: 0,
      borderRadius: 5, // Rounds the edges of the donut slices
      spacing: 4, // Adds gaps between slices
      hoverOffset: 4
    }]
  };

  // ============================================
  // BIDDER VIEW
  // ============================================
  if (isBidder) {
    return (
      <div className="space-y-6 md:space-y-8 pb-10">
        {/* Premium Hero Banner */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-6 md:p-10 shadow-2xl shadow-blue-900/20 text-white">
          <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-48 h-48 bg-blue-400 opacity-20 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight mb-2">
              Welcome, {user?.fullName?.split(' ')[0] || 'Bidder'}! 👋
            </h1>
            <p className="text-blue-100 text-sm md:text-lg">
              Here is your bidding overview for today.
            </p>
          </div>
        </div>

        {/* Bidder Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-6">
          {[
            { label: 'Total Bids', value: myBids?.length || 0, icon: <DocumentTextIcon className="h-6 w-6" />, color: 'blue' },
            { label: 'Under Review', value: myBids?.filter(b => b.status === 'SUBMITTED').length || 0, icon: <ClockIcon className="h-6 w-6" />, color: 'yellow' },
            { label: 'Won', value: wonBids?.length || 0, icon: <CheckCircleIcon className="h-6 w-6" />, color: 'green' },
            { label: 'Available Tenders', value: '...', icon: <SparklesIcon className="h-6 w-6" />, color: 'purple' },
          ].map((stat, i) => (
            <StatCard key={i} title={stat.label} value={stat.value} icon={stat.icon} color={stat.color} />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* My Recent Bids */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <DocumentTextIcon className="h-5 w-5 text-blue-500" /> My Recent Bids
              </h2>
            </div>
            
            {myBids?.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm font-medium text-slate-500">No bids submitted yet</p>
                <Link to="/tenders" className="text-sm font-semibold text-blue-600 hover:text-blue-700 mt-2 inline-block">Browse Available Tenders</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {myBids?.slice(0, 5).map(bid => (
                  <div key={bid._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors gap-3">
                    <div>
                      <p className="font-semibold text-slate-800">{bid.tender?.title}</p>
                      <p className="text-xs font-medium text-slate-500 mt-1">{bid.tender?.tenderNumber} • {bid.tender?.department}</p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <p className="font-bold text-slate-800">${bid.totalBidValue?.toLocaleString()}</p>
                      <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 mt-1 rounded-md ring-1 ring-inset ${
                        bid.status === 'AWARDED' ? 'bg-emerald-50 text-emerald-700 ring-emerald-500/20' :
                        bid.status === 'SUBMITTED' ? 'bg-blue-50 text-blue-700 ring-blue-500/20' :
                        bid.status === 'REJECTED' ? 'bg-red-50 text-red-700 ring-red-500/20' :
                        'bg-slate-100 text-slate-600 ring-slate-500/20'
                      }`}>{bid.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Won Tenders */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <CheckCircleIcon className="h-5 w-5 text-emerald-500" /> Won Tenders
              </h2>
            </div>
            {wonBids?.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <p className="text-sm font-medium text-slate-500">No won tenders yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {wonBids?.map(bid => (
                  <Link key={bid._id} to={`/tenders/${bid.tender?._id}/winners`} className="block p-4 border border-emerald-100 rounded-xl bg-emerald-50/30 hover:bg-emerald-50 transition-colors group">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-emerald-800 group-hover:text-emerald-900">{bid.tender?.title}</p>
                        <p className="text-xs font-medium text-emerald-600 mt-1">{bid.tender?.tenderNumber}</p>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <p className="font-bold text-emerald-700">${bid.totalBidValue?.toLocaleString()}</p>
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mt-1">{bid.lineItems?.length} items awarded</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    );
  }

  // ============================================
  // ADMIN / INNER CIRCLE VIEW
  // ============================================
  return (
    <div className="space-y-6 md:space-y-8 pb-10">
      
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden bg-linear-to-r from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-6 md:p-10 shadow-2xl shadow-blue-900/20 text-white">
        <div className="absolute top-0 right-0 -mt-16 -mr-16 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-48 h-48 bg-blue-400 opacity-20 rounded-full blur-2xl"></div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl md:text-4xl font-bold tracking-tight mb-2">
              Welcome back, {user?.fullName?.split(' ')[0] || 'User'}
            </h1>
            <p className="text-blue-100 text-sm md:text-lg">
              Here is what's happening with hospital procurement today.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="w-full sm:w-auto bg-white/10 border border-white/20 text-white text-sm font-medium rounded-xl px-4 py-2.5 outline-none cursor-pointer hover:bg-white/20 transition-colors backdrop-blur-md"
            >
              <option className="text-slate-900" value="week">This Week</option>
              <option className="text-slate-900" value="month">This Month</option>
              <option className="text-slate-900" value="quarter">This Quarter</option>
              <option className="text-slate-900" value="year">This Year</option>
            </select>
            <Link
              to="/reports"
              className="w-full sm:w-auto justify-center bg-white text-blue-700 hover:bg-blue-50 px-6 py-2.5 rounded-xl font-semibold shadow-lg transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
            >
              <DocumentArrowDownIcon className="h-5 w-5" />
              Generate Report
            </Link>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
      >
        <StatCard title="Active Tenders" value={stats?.activeTenders || 0} icon={<DocumentTextIcon className="h-6 w-6" />} trend={stats?.tenderTrend || 0} color="blue" />
        <StatCard title="Under Evaluation" value={stats?.underEvaluation || 0} icon={<ClockIcon className="h-6 w-6" />} trend={stats?.evaluationTrend || 0} color="yellow" />
        <StatCard title="Total Procurement Value" value={`$${(stats?.totalValue || 0).toLocaleString()}`} icon={<CurrencyDollarIcon className="h-6 w-6" />} trend={stats?.valueTrend || 0} color="green" />
        <StatCard title="Cost Savings" value={`$${(stats?.savings || 0).toLocaleString()}`} icon={<ArrowTrendingUpIcon className="h-6 w-6" />} trend={stats?.savingsTrend || 0} color="purple" />
      </motion.div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Procurement Trend */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800">Procurement Trend</h3>
            <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-lg">Last {timeRange}</span>
          </div>
          <div className="h-80">
            <Line 
              data={procurementTrendData} 
              options={{
                responsive: true, 
                maintainAspectRatio: false,
                plugins: { 
                  legend: { display: false },
                  tooltip: {
                    backgroundColor: '#0F172A', // slate-900
                    titleFont: { size: 13, family: 'Inter' },
                    bodyFont: { size: 14, family: 'Inter', weight: 'bold' },
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                  }
                },
                scales: { 
                  x: { 
                    grid: { display: false }, // Hide vertical grid lines
                    border: { display: false }
                  },
                  y: { 
                    beginAtZero: true, 
                    border: { display: false },
                    grid: { color: '#E2E8F0', drawTicks: false },
                    ticks: { callback: (value) => `$${value.toLocaleString()}`, padding: 10 } 
                  } 
                }
              }} 
            />
          </div>
        </motion.div>

        {/* Department Distribution */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-6">By Department</h3>
          <div className="h-64 relative">
            <Doughnut 
              data={departmentDistributionData} 
              options={{
                responsive: true, 
                maintainAspectRatio: false,
                cutout: '75%', // Makes it a donut
                plugins: { 
                  legend: { 
                    position: 'bottom',
                    labels: {
                      usePointStyle: true,
                      pointStyle: 'circle',
                      padding: 20,
                      font: { size: 12, family: 'Inter' }
                    }
                  },
                  tooltip: {
                    backgroundColor: '#0F172A',
                    padding: 12,
                    cornerRadius: 8,
                  }
                }
              }} 
            />
            {/* Center Text for Donut */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-[-30px]">
              <span className="text-2xl font-black text-slate-800">
                {analytics?.departmentDistribution?.values?.reduce((a, b) => a + b, 0) || 0}
              </span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Grid (Active Tenders & AI Insights) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Active Tenders */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800">Active Tenders</h3>
            <Link to="/tenders" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center transition-colors">
              View All <ChevronRightIcon className="h-4 w-4 ml-1" />
            </Link>
          </div>
          <div className="space-y-3">
            {tenders?.length > 0 ? tenders.map((tender) => (
              <Link key={tender._id} to={`/tenders/${tender._id}`} className="block p-4 border border-slate-100 rounded-xl hover:bg-slate-50 hover:border-blue-200 transition-all group">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">{tender.title}</div>
                    <div className="text-xs font-medium text-slate-500 mt-1">{tender.tenderNumber} • {tender.department}</div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-sm font-bold text-slate-800">{tender.bidCount || 0} Bids</div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Received</div>
                  </div>
                </div>
              </Link>
            )) : (
              <p className="text-sm font-medium text-slate-500 text-center py-8">No active tenders</p>
            )}
          </div>
        </motion.div>

        {/* AI Insights */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <AIInsightWidget insights={aiInsights} />
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <RecentActivity />
      </motion.div>
    </div>
  );
};

export default Dashboard; 