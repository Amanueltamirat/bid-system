import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentTextIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  ExclamationTriangleIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowPathIcon,
  EyeIcon,
  DocumentArrowDownIcon,
  ChatBubbleLeftIcon,
  StarIcon,
  ShieldCheckIcon,
  TruckIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import { format, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';

const BidList = ({ 
  bids = [], 
  tenderId, 
  onUpdate, 
  onViewBid,
  onCompareBids,
  showFilters = true,
  showActions = true,
  selectable = false,
  onSelectionChange,
  className = ''
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [complianceFilter, setComplianceFilter] = useState('');
  const [sortBy, setSortBy] = useState('submittedAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [expandedBids, setExpandedBids] = useState([]);
  const [selectedBids, setSelectedBids] = useState([]);
  const [viewMode, setViewMode] = useState('list'); // list, grid, compact

  const statusOptions = [
    { value: '', label: 'All Status' },
    { value: 'SUBMITTED', label: 'Submitted' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'SHORTLISTED', label: 'Shortlisted' },
    { value: 'TECHNICAL_APPROVED', label: 'Technical Approved' },
    { value: 'FINANCIAL_APPROVED', label: 'Financial Approved' },
    { value: 'AWARDED', label: 'Awarded' },
    { value: 'REJECTED', label: 'Rejected' }
  ];

  const complianceOptions = [
    { value: '', label: 'All Compliance' },
    { value: 'COMPLIANT', label: 'Compliant' },
    { value: 'PARTIAL', label: 'Partial Compliance' },
    { value: 'NON_COMPLIANT', label: 'Non-Compliant' },
    { value: 'PENDING', label: 'Pending Verification' }
  ];

  const getStatusConfig = (status) => {
    const configs = {
      DRAFT: { label: 'Draft', color: 'gray', bg: 'bg-gray-100', text: 'text-gray-800' },
      SUBMITTED: { label: 'Submitted', color: 'blue', bg: 'bg-blue-100', text: 'text-blue-800' },
      UNDER_REVIEW: { label: 'Under Review', color: 'yellow', bg: 'bg-yellow-100', text: 'text-yellow-800' },
      SHORTLISTED: { label: 'Shortlisted', color: 'purple', bg: 'bg-purple-100', text: 'text-purple-800' },
      TECHNICAL_APPROVED: { label: 'Technical Approved', color: 'indigo', bg: 'bg-indigo-100', text: 'text-indigo-800' },
      FINANCIAL_APPROVED: { label: 'Financial Approved', color: 'teal', bg: 'bg-teal-100', text: 'text-teal-800' },
      AWARDED: { label: 'Awarded', color: 'green', bg: 'bg-green-100', text: 'text-green-800' },
      REJECTED: { label: 'Rejected', color: 'red', bg: 'bg-red-100', text: 'text-red-800' }
    };
    return configs[status] || configs.SUBMITTED;
  };

  const getComplianceConfig = (score) => {
    if (score >= 90) return { label: 'Compliant', color: 'green', icon: CheckCircleIcon };
    if (score >= 70) return { label: 'Partial', color: 'yellow', icon: ExclamationTriangleIcon };
    if (score > 0) return { label: 'Non-Compliant', color: 'red', icon: XCircleIcon };
    return { label: 'Pending', color: 'gray', icon: ClockIcon };
  };

  const filteredAndSortedBids = useMemo(() => {
    let filtered = [...bids];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(bid =>
        bid.bidder?.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        bid.bidNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        bid.lineItems?.some(item => 
          item.itemName?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    }

    // Status filter
    if (statusFilter) {
      filtered = filtered.filter(bid => bid.status === statusFilter);
    }

    // Compliance filter
    if (complianceFilter) {
      filtered = filtered.filter(bid => {
        const score = bid.complianceScore || 0;
        if (complianceFilter === 'COMPLIANT') return score >= 90;
        if (complianceFilter === 'PARTIAL') return score >= 70 && score < 90;
        if (complianceFilter === 'NON_COMPLIANT') return score > 0 && score < 70;
        if (complianceFilter === 'PENDING') return score === 0;
        return true;
      });
    }

    // Sorting
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'submittedAt':
          aVal = new Date(a.createdAt);
          bVal = new Date(b.createdAt);
          break;
        case 'totalValue':
          aVal = a.totalBidValue || 0;
          bVal = b.totalBidValue || 0;
          break;
        case 'complianceScore':
          aVal = a.complianceScore || 0;
          bVal = b.complianceScore || 0;
          break;
        case 'technicalScore':
          aVal = a.technicalScore || 0;
          bVal = b.technicalScore || 0;
          break;
        case 'companyName':
          aVal = a.bidder?.companyName || '';
          bVal = b.bidder?.companyName || '';
          break;
        default:
          aVal = a.totalWeightedScore || 0;
          bVal = b.totalWeightedScore || 0;
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    return filtered;
  }, [bids, searchTerm, statusFilter, complianceFilter, sortBy, sortOrder]);

  const toggleExpand = (bidId) => {
    setExpandedBids(prev =>
      prev.includes(bidId)
        ? prev.filter(id => id !== bidId)
        : [...prev, bidId]
    );
  };

  const handleSelectBid = (bidId) => {
    const newSelected = selectedBids.includes(bidId)
      ? selectedBids.filter(id => id !== bidId)
      : [...selectedBids, bidId];
    
    setSelectedBids(newSelected);
    onSelectionChange?.(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedBids.length === filteredAndSortedBids.length) {
      setSelectedBids([]);
      onSelectionChange?.([]);
    } else {
      const allIds = filteredAndSortedBids.map(b => b._id);
      setSelectedBids(allIds);
      onSelectionChange?.(allIds);
    }
  };

  const handleExportBids = () => {
    const bidsToExport = selectedBids.length > 0
      ? filteredAndSortedBids.filter(b => selectedBids.includes(b._id))
      : filteredAndSortedBids;
    
    // Export logic here
    toast.success(`Exporting ${bidsToExport.length} bids`);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setComplianceFilter('');
  };

  const hasActiveFilters = searchTerm || statusFilter || complianceFilter;

  // Render bid card (for grid view)
  const renderBidCard = (bid, index) => {
    const statusConfig = getStatusConfig(bid.status);
    const complianceConfig = getComplianceConfig(bid.complianceScore || 0);
    const ComplianceIcon = complianceConfig.icon;

    return (
      <motion.div
        key={bid._id}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
      >
        <div className="p-5">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">
                {bid.bidder?.companyName}
              </h3>
              <p className="text-xs text-gray-500 font-mono">{bid.bidNumber}</p>
            </div>
            
            {selectable && (
              <input
                type="checkbox"
                checked={selectedBids.includes(bid._id)}
                onChange={() => handleSelectBid(bid._id)}
                className="h-4 w-4 text-blue-600 rounded"
              />
            )}
          </div>

          {/* Status Badges */}
          <div className="flex items-center space-x-2 mb-3">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
              {statusConfig.label}
            </span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-${complianceConfig.color}-100 text-${complianceConfig.color}-800`}>
              <ComplianceIcon className="h-3 w-3 mr-1" />
              {complianceConfig.label}
            </span>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <p className="text-xs text-gray-500">Total Value</p>
              <p className="text-lg font-semibold text-gray-900">
                ${bid.totalBidValue?.toLocaleString() || '0'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Overall Score</p>
              <p className="text-lg font-semibold text-gray-900">
                {bid.totalWeightedScore?.toFixed(1) || '0'}%
              </p>
            </div>
          </div>

          {/* Score Bars */}
          <div className="space-y-2 mb-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-500">Technical</span>
                <span>{bid.technicalScore?.toFixed(1) || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full"
                  style={{ width: `${bid.technicalScore || 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gray-500">Compliance</span>
                <span>{bid.complianceScore?.toFixed(1) || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-green-600 h-1.5 rounded-full"
                  style={{ width: `${bid.complianceScore || 0}%` }}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-gray-100">
            <div className="flex items-center text-xs text-gray-500">
              <ClockIcon className="h-3.5 w-3.5 mr-1" />
              {formatDistanceToNow(new Date(bid.createdAt), { addSuffix: true })}
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onViewBid?.(bid)}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                title="View Details"
              >
                <EyeIcon className="h-4 w-4 text-gray-600" />
              </button>
              <Link
                to={`/bids/${bid._id}`}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Details
                <ChevronRightIcon className="h-3 w-3 inline ml-1" />
              </Link>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

  // Render bid row (for list view)
  const renderBidRow = (bid, index) => {
    const statusConfig = getStatusConfig(bid.status);
    const complianceConfig = getComplianceConfig(bid.complianceScore || 0);
    const ComplianceIcon = complianceConfig.icon;
    const isExpanded = expandedBids.includes(bid._id);

    return (
      <motion.div
        key={bid._id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.03 }}
        className="bg-white border border-gray-200 rounded-lg overflow-hidden"
      >
        {/* Main Row */}
        <div className="px-4 py-3">
          <div className="flex items-center">
            {selectable && (
              <input
                type="checkbox"
                checked={selectedBids.includes(bid._id)}
                onChange={() => handleSelectBid(bid._id)}
                className="h-4 w-4 text-blue-600 rounded mr-3"
              />
            )}
            
            <button
              onClick={() => toggleExpand(bid._id)}
              className="p-1 hover:bg-gray-100 rounded mr-3"
            >
              {isExpanded ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-400" />
              )}
            </button>

            <div className="flex-1 grid grid-cols-12 gap-4 items-center">
              {/* Bidder Info */}
              <div className="col-span-3">
                <p className="font-medium text-gray-900">{bid.bidder?.companyName}</p>
                <p className="text-xs text-gray-500">{bid.bidNumber}</p>
              </div>

              {/* Status */}
              <div className="col-span-2">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
                  {statusConfig.label}
                </span>
              </div>

              {/* Compliance */}
              <div className="col-span-2">
                <div className="flex items-center">
                  <ComplianceIcon className={`h-4 w-4 mr-1 text-${complianceConfig.color}-600`} />
                  <span className="text-sm">{bid.complianceScore?.toFixed(1) || 0}%</span>
                </div>
              </div>

              {/* Value */}
              <div className="col-span-2">
                <p className="text-sm font-medium">
                  ${bid.totalBidValue?.toLocaleString() || '0'}
                </p>
              </div>

              {/* Score */}
              <div className="col-span-2">
                <div className="flex items-center">
                  <StarSolid className="h-4 w-4 text-yellow-400 mr-1" />
                  <span className="text-sm font-medium">
                    {bid.totalWeightedScore?.toFixed(1) || '0'}%
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="col-span-1 flex items-center justify-end space-x-1">
                <button
                  onClick={() => onViewBid?.(bid)}
                  className="p-1.5 hover:bg-gray-100 rounded"
                  title="View"
                >
                  <EyeIcon className="h-4 w-4 text-gray-500" />
                </button>
                <Link
                  to={`/bids/${bid._id}`}
                  className="p-1.5 hover:bg-gray-100 rounded"
                >
                  <ChevronRightIcon className="h-4 w-4 text-gray-500" />
                </Link>
              </div>
            </div>
          </div>
        </div>
        
        {/* Expanded Content */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-gray-100 bg-gray-50"
            >
              <div className="px-4 py-4">
                <div className="grid grid-cols-3 gap-6">
                  {/* Line Items Summary */}
                  <div className="col-span-2">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                      Line Items ({bid.lineItems?.length || 0})
                    </h4>
                    <div className="space-y-2">
                      {bid.lineItems?.slice(0, 3).map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-gray-700 truncate">{item.itemName}</span>
                          <span className="font-medium ml-4">
                            ${item.unitPrice?.toLocaleString()}
                          </span>
                        </div>
                      ))}
                      {bid.lineItems?.length > 3 && (
                        <p className="text-xs text-gray-500">
                          +{bid.lineItems.length - 3} more items
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Additional Info */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
                      Additional Information
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Delivery Time:</span>
                        <span>{bid.lineItems?.[0]?.deliverySchedule?.leadTimeDays || 'N/A'} days</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Payment Terms:</span>
                        <span>{bid.paymentTerms || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Validity:</span>
                        <span>
                          {bid.validityPeriod?.validUntil 
                            ? format(new Date(bid.validityPeriod.validUntil), 'MMM d, yyyy')
                            : 'N/A'
                          }
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AI Analysis Summary */}
                {bid.aiAnalysis && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-xs text-blue-800">
                      <SparklesIcon className="h-3 w-3 inline mr-1" />
                      <strong>AI Insight:</strong> {bid.aiAnalysis.summary}
                    </p>
                  </div>
                )}

                {/* Quick Actions */}
                <div className="mt-4 flex items-center space-x-2">
                  <button
                    onClick={() => onViewBid?.(bid)}
                    className="px-3 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
                  >
                    View Full Details
                  </button>
                  <button
                    className="px-3 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
                  >
                    <DocumentArrowDownIcon className="h-3 w-3 inline mr-1" />
                    Download Bid
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  };


  if (bids.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-12 text-center">
        <DocumentTextIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-medium text-gray-900 mb-1">No Bids Yet</h3>
        <p className="text-gray-500">No bids have been submitted for this tender.</p>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Toolbar */}
      {showFilters && (
        <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-xs">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search bids..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {statusOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              {/* Compliance Filter */}
              <select
                value={complianceFilter}
                onChange={(e) => setComplianceFilter(e.target.value)}
                className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                {complianceOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>

              {/* Sort */}
              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [by, order] = e.target.value.split('-');
                  setSortBy(by);
                  setSortOrder(order);
                }}
                className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="submittedAt-desc">Newest First</option>
                <option value="submittedAt-asc">Oldest First</option>
                <option value="totalValue-desc">Highest Value</option>
                <option value="totalValue-asc">Lowest Value</option>
                <option value="totalWeightedScore-desc">Highest Score</option>
                <option value="totalWeightedScore-asc">Lowest Score</option>
                <option value="companyName-asc">Company A-Z</option>
                <option value="companyName-desc">Company Z-A</option>
              </select>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center space-x-2 ml-4">
              {/* View Mode Toggle */}
              <div className="flex items-center border rounded-lg overflow-hidden">
                <button
                  onClick={() => setViewMode('list')}
                  className={`px-3 py-1.5 text-sm ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  List
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 text-sm border-l ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  Grid
                </button>
              </div>

              {/* Compare Button */}
              {selectedBids.length >= 2 && (
                <button
                  onClick={() => onCompareBids?.(selectedBids)}
                  className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Compare ({selectedBids.length})
                </button>
              )}

              {/* Export Button */}
              <button
                onClick={handleExportBids}
                className="p-2 border rounded-lg hover:bg-gray-50"
                title="Export"
              >
                <DocumentArrowDownIcon className="h-4 w-4 text-gray-600" />
              </button>

              {/* Refresh Button */}
              <button
                onClick={onUpdate}
                className="p-2 border rounded-lg hover:bg-gray-50"
                title="Refresh"
              >
                <ArrowPathIcon className="h-4 w-4 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Selection Bar */}
          {selectable && selectedBids.length > 0 && (
            <div className="mt-3 pt-3 border-t flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  checked={selectedBids.length === filteredAndSortedBids.length}
                  onChange={handleSelectAll}
                  className="h-4 w-4 text-blue-600 rounded"
                />
                <span className="text-sm text-gray-600">
                  {selectedBids.length} bid{selectedBids.length !== 1 ? 's' : ''} selected
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button className="px-3 py-1 text-sm border rounded-lg hover:bg-gray-50">
                  Bulk Update Status
                </button>
                <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Compare Selected
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results Count */}
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {filteredAndSortedBids.length} of {bids.length} bids
        </p>
      </div>

      {/* Bids Display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAndSortedBids.map((bid, index) => renderBidCard(bid, index))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAndSortedBids.map((bid, index) => renderBidRow(bid, index))}
        </div>
      )}

      {/* No Results */}
      {filteredAndSortedBids.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <MagnifyingGlassIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Matching Bids</h3>
          <p className="text-gray-500 mb-4">Try adjusting your filters</p>
          <button
            onClick={clearFilters}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default BidList;