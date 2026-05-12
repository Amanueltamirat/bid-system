import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import axios from 'axios';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getSortedRowModel,
  getFilteredRowModel,
} from '@tanstack/react-table';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
  RadialLinearScale, PointElement, LineElement, Filler
} from 'chart.js';
import { Radar, Bar } from 'react-chartjs-2';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, DocumentArrowDownIcon, SparklesIcon,
  ExclamationTriangleIcon, CheckCircleIcon, TrophyIcon,
  CurrencyDollarIcon, TruckIcon, ShieldCheckIcon,
  StarIcon, XCircleIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import AIInsightCard from '../components/AIInsightCard';
import ExportButton from '../components/ExportButton';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, RadialLinearScale, PointElement, LineElement, Filler);

const BidComparison = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedBidder, setSelectedBidder] = useState(null);
  const [showOnlyCompliant, setShowOnlyCompliant] = useState(false);
  const [viewMode, setViewMode] = useState('matrix'); // matrix, ranking, items

  const { data, isLoading, error } = useQuery(
    ['comparison-matrix', id],
    async () => {
      const response = await axios.get(`http://localhost:5000/api/bids/comparison/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    },
    { enabled: !!id, onError: () => toast.error('Failed to load comparison data') }
  );

  // ============================================
  // TABLE COLUMNS
  // ============================================
  const columnHelper = createColumnHelper();

  const columns = useMemo(() => {
    if (!data) return [];

    const baseColumns = [
      columnHelper.accessor('itemName', {
        header: 'Item Description',
        cell: info => (
          <div>
            <div className="font-medium text-gray-900 text-sm">{info.getValue()}</div>
            <div className="text-xs text-gray-500">Qty: {info.row.original.quantity} {info.row.original.unit}</div>
            <div className="text-xs text-gray-400">Budget: ${info.row.original.estimatedBudget?.toLocaleString()}</div>
          </div>
        ),
        size: 220,
      }),
    ];

    // Add bidder columns (ONLY ONCE)
    data.bidders.forEach((bidder, bidderIndex) => {
      const colors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2'];
      const color = colors[bidderIndex % colors.length];

      baseColumns.push(
        columnHelper.accessor(row => {
          const bid = row.bids.find(b => b.bidderId === bidder.id);
          return bid;
        }, {
          id: `bid_${bidder.id}`,
          header: () => (
            <div className="text-center px-2" style={{ minWidth: '180px' }}>
              <div className="font-semibold text-sm truncate" style={{ color }}>{bidder.name}</div>
              <div className="text-xs text-gray-500">${bidder.totalValue?.toLocaleString()}</div>
              <div className="flex items-center justify-center gap-1 mt-1 flex-wrap">
                <span className="text-[10px] px-1 py-0.5 bg-blue-100 text-blue-700 rounded">T:{bidder.scores.technical?.toFixed(0)}</span>
                <span className="text-[10px] px-1 py-0.5 bg-green-100 text-green-700 rounded">F:{bidder.scores.financial?.toFixed(0)}</span>
              </div>
              <div className="flex items-center justify-center gap-1 mt-0.5 flex-wrap">
                <span className="text-[10px] px-1 py-0.5 bg-yellow-100 text-yellow-700 rounded">D:{bidder.scores.delivery?.toFixed(0)}</span>
                <span className="text-[10px] px-1 py-0.5 bg-purple-100 text-purple-700 rounded">C:{bidder.scores.compliance?.toFixed(0)}</span>
              </div>
              <div className="mt-1 font-bold text-sm" style={{ color }}>
                {bidder.scores.weighted?.toFixed(1)}%
              </div>
              <div className="mt-1 w-full bg-gray-200 rounded-full h-1.5">
                <div className="h-1.5 rounded-full" style={{ width: `${bidder.scores.weighted || 0}%`, backgroundColor: color }} />
              </div>
            </div>
          ),
          cell: info => {
            const bid = info.getValue();
            if (!bid) return <div className="text-center text-gray-300">-</div>;

            const isBestPrice = info.row.original.bestPrice === bid.unitPrice;
            const isCompliant = bid.compliant;
            const isLowestCompliant = isCompliant && isBestPrice;

            return (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={`p-3 rounded-lg text-center transition-all ${
                  isLowestCompliant ? 'bg-green-50 border-2 border-green-500 ring-1 ring-green-200' :
                  isBestPrice ? 'bg-yellow-50 border border-yellow-300' :
                  isCompliant ? 'bg-white border border-gray-100' :
                  'bg-red-50 border border-red-200'
                }`}
              >
                {isLowestCompliant && (
                  <div className="text-xs text-green-700 font-bold mb-1">🏆 Best Value</div>
                )}
                <div className="font-mono text-lg font-bold">${bid.unitPrice?.toFixed(2)}</div>
                <div className="text-xs text-gray-500 mt-1">per {info.row.original.unit}</div>
                <div className="text-xs text-gray-600 mt-1">{bid.manufacturer}</div>
                <div className="text-xs text-gray-500">{bid.deliveryDays} days delivery</div>
                
                {!isCompliant && (
                  <div className="mt-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                      <XCircleIcon className="h-3 w-3 mr-1" />Non-compliant
                    </span>
                  </div>
                )}
                {bid.equivalencyScore > 0 && bid.equivalencyScore < 100 && (
                  <div className="mt-1 text-xs text-orange-600">{bid.equivalencyScore}% match</div>
                )}
              </motion.div>
            );
          },
          size: 190,
        })
      );
    });

    return baseColumns;
  }, [data]);

  const table = useReactTable({
    data: data?.itemComparison || [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  // ============================================
  // CHARTS
  // ============================================
  const radarData = useMemo(() => {
    if (!data?.bidders) return null;
    return {
      labels: ['Technical', 'Financial', 'Delivery', 'Compliance', 'Overall'],
      datasets: data.bidders.slice(0, 6).map((bidder, index) => ({
        label: bidder.name?.substring(0, 20),
        data: [bidder.scores.technical, bidder.scores.financial, bidder.scores.delivery, bidder.scores.compliance, bidder.scores.weighted],
        backgroundColor: `hsla(${index * 60}, 70%, 50%, 0.15)`,
        borderColor: `hsl(${index * 60}, 70%, 50%)`,
        borderWidth: 2,
      })),
    };
  }, [data]);

  const barData = useMemo(() => {
    if (!data?.bidders) return null;
    return {
      labels: data.bidders.map(b => b.name?.substring(0, 15)),
      datasets: [{
        label: 'Total Bid Value',
        data: data.bidders.map(b => b.totalValue),
        backgroundColor: data.bidders.map((b, i) => `hsla(${i * 60}, 70%, 50%, 0.7)`),
        borderColor: data.bidders.map((b, i) => `hsl(${i * 60}, 70%, 50%)`),
        borderWidth: 1,
        borderRadius: 4,
      }],
    };
  }, [data]);

  // ============================================
  // ITEM-BY-ITEM BEST PRICE SUMMARY
  // ============================================
  const itemSummary = useMemo(() => {
    if (!data?.itemComparison) return [];
    return data.itemComparison.map(item => {
      const compliantBids = item.bids.filter(b => b.compliant && b.unitPrice !== null);
      const bestBid = compliantBids.length > 0 
        ? compliantBids.reduce((best, current) => current.unitPrice < best.unitPrice ? current : best)
        : null;
      return { item, bestBid, totalBids: item.bids.length, compliantBids: compliantBids.length };
    });
  }, [data]);

  const handleExportReport = async () => {
  try {
    const response = await axios.post(
      `http://localhost:5000/api/bids/export-comparison/${id}`,
      { format: 'pdf', includeAIInsights: true },
      {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }
    );

    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `bid-comparison-${id}.json`);
    document.body.appendChild(link);
    link.click();

    toast.success('Report exported successfully');
  } catch (error) {
    toast.error('Failed to export report');
  }
};
  if (isLoading) return <LoadingSpinner />;
  if (error) return <div className="text-center py-12 text-red-500">Error loading comparison data</div>;
  if (!data) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-10">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate(`/tenders/${id}`)} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Bid Comparison</h1>
                <p className="text-sm text-gray-500">{data.tenderInfo.number} - {data.tenderInfo.title}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <div className="flex bg-gray-100 rounded-lg p-1">
                {['matrix', 'ranking', 'items'].map(mode => (
                  <button key={mode} onClick={() => setViewMode(mode)}
                    className={`px-3 py-1.5 text-sm rounded-md capitalize ${viewMode === mode ? 'bg-white shadow text-blue-600' : 'text-gray-600'}`}>
                    {mode}
                  </button>
                ))}
              </div>
              <button onClick={() => setShowOnlyCompliant(!showOnlyCompliant)}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${showOnlyCompliant ? 'bg-green-100 text-green-800 border border-green-300' : 'bg-white border hover:bg-gray-50'}`}>
                <CheckCircleIcon className="h-4 w-4 inline mr-1" />Compliant Only
              </button>
              <ExportButton onClick={handleExportReport} />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Rankings Bar */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="text-lg font-semibold mb-3">🏆 Bidder Rankings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.rankings.slice(0, 4).map((rank, index) => (
              <motion.div key={rank.bidderName} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  index === 0 ? 'border-yellow-400 bg-yellow-50' :
                  selectedBidder === rank.bidderName ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedBidder(rank.bidderName)}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl font-bold text-gray-400">#{rank.rank}</span>
                  {index === 0 && <TrophyIcon className="h-6 w-6 text-yellow-500" />}
                  {rank.aiRecommendation === 'SHORTLIST' && <SparklesIcon className="h-5 w-5 text-blue-500" />}
                </div>
                <div className="font-semibold truncate">{rank.bidderName}</div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-sm text-gray-600">Score: <strong>{rank.weightedScore.toFixed(1)}%</strong></span>
                  <span className="text-sm font-mono">${rank.totalValue.toLocaleString()}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                  <div className={`h-2 rounded-full ${index === 0 ? 'bg-yellow-500' : 'bg-blue-600'}`} style={{ width: `${rank.weightedScore}%` }} />
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="text-lg font-semibold mb-3">📊 Performance Radar</h3>
            {radarData && (
              <div className="h-72">
                <Radar data={radarData} options={{ responsive: true, maintainAspectRatio: false,
                  scales: { r: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } } },
                  plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 10 } } } }
                }} />
              </div>
            )}
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="text-lg font-semibold mb-3">💰 Total Bid Values</h3>
            {barData && (
              <div className="h-72">
                <Bar data={barData} options={{ responsive: true, maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { ticks: { callback: v => '$' + v.toLocaleString() } } }
                }} />
              </div>
            )}
          </div>
        </div>

        {/* Item-by-Item Best Price Summary */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="text-lg font-semibold mb-3">📋 Item-by-Item Best Price</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {itemSummary.map(({ item, bestBid, totalBids, compliantBids }, i) => (
              <div key={i} className="border rounded-lg p-3">
                <p className="font-medium text-sm truncate">{item.itemName}</p>
                <p className="text-xs text-gray-500">Qty: {item.quantity} {item.unit}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-gray-500">{compliantBids}/{totalBids} bids</span>
                  {bestBid ? (
                    <span className="text-xs font-medium text-green-700">
                      Best: ${bestBid.unitPrice?.toFixed(2)} - {bestBid.bidderName?.substring(0, 15)}
                    </span>
                  ) : (
                    <span className="text-xs text-red-500">No compliant bids</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th key={header.id} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ width: header.getSize() }}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="px-4 py-3 whitespace-nowrap">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Summary */}
        {data.aiInsights && (
          <div className="mt-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4">
            <div className="flex items-start space-x-3">
              <SparklesIcon className="h-6 w-6 text-blue-600 flex-shrink-0" />
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">AI Recommendation</h4>
                <p className="text-gray-700 text-sm">{data.aiInsights.recommendationSummary}</p>
                {data.aiInsights.complianceConcerns?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-red-800">⚠️ Compliance Alerts:</p>
                    <ul className="space-y-1 mt-1">
                      {data.aiInsights.complianceConcerns.map((c, i) => (
                        <li key={i} className="text-sm text-red-700 flex items-start">
                          <ExclamationTriangleIcon className="h-4 w-4 mr-1 mt-0.5 flex-shrink-0" />
                          <span><strong>{c.bidder}:</strong> {c.issues?.join('; ') || 'Issues found'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BidComparison;