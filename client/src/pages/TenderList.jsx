import React, { useState, useMemo } from 'react';
import { useQuery } from 'react-query';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import {
  MagnifyingGlassIcon, PlusIcon, FunnelIcon,
  DocumentTextIcon, CalendarIcon, BuildingOfficeIcon,
  CurrencyDollarIcon, CheckCircleIcon, ClockIcon,
  XCircleIcon, ArrowPathIcon, TrophyIcon,
  ArchiveBoxIcon, PlayIcon, EyeIcon,
  ChevronLeftIcon, ChevronRightIcon,
  ExclamationTriangleIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { API_URL, useAuth } from '../contexts/AuthContext';
import ActionMenu from '../components/ActionMenu';

const TenderList = () => {
  const navigate = useNavigate();
  const { isDepartmentHead, isAdmin, isProcurementOfficer,canCreateTender, isBidder } = useAuth();

  // ============================================
  // STATE
  // ============================================
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeTab, setActiveTab] = useState('active');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const itemsPerPage = 12;

  // ============================================
  // STATUS FILTER FOR TABS
  // ============================================
  const getStatusFilter = () => {
      if (isBidder) {
    switch (activeTab) {
      case 'active':
        return 'PUBLISHED'; 
      case 'my-bids':
        return ''; 
      case 'won':
        return 'AWARDED'; 
      default:
        return 'PUBLISHED';
    }
  }
    switch (activeTab) {
      case 'active':
        return 'DRAFT,PUBLISHED,UNDER_EVALUATION';
      case 'awarded':
        return 'AWARDED,COMPLETED';
      case 'cancelled':
        return 'CANCELLED';
      case 'all':
        return '';
      default:
        return 'DRAFT,PUBLISHED,UNDER_EVALUATION';
    }
  };

  const bidderTabs = [
  { id: 'active', label: 'Available Tenders', icon: '📋' },
  { id: 'my-bids', label: 'My Bids', icon: '📝' },
  { id: 'won', label: 'Won', icon: '🏆' },
];

const innerTabs = [
  { id: 'active', label: 'Active Tenders', icon: '🟢' },
  { id: 'awarded', label: 'Awarded', icon: '🏆' },
  { id: 'cancelled', label: 'Cancelled', icon: '❌' },
  { id: 'all', label: 'All Tenders', icon: '📋' },
];

  // ============================================
  // DATA FETCHING
  // ============================================
  const { data, isLoading, isFetching, refetch } = useQuery(
    ['tenders', { search: searchTerm, department: selectedDepartment, category: selectedCategory, status: getStatusFilter(), sortBy, sortOrder, page: currentPage, limit: itemsPerPage }],
    async () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedDepartment) params.append('department', selectedDepartment);
      if (selectedCategory) params.append('category', selectedCategory);
      const statusFilter = getStatusFilter();
      if (statusFilter) params.append('status', statusFilter);
      params.append('sortBy', sortBy);
      params.append('sortOrder', sortOrder);
      params.append('page', currentPage.toString());
      params.append('limit', itemsPerPage.toString());

      const response = await axios.get(`${API_URL}/api/tenders?${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    { keepPreviousData: true, staleTime: 30 * 1000 }
  );

  // Fetch filter options
  const { data: filterOptions } = useQuery('tender-filter-options', async () => {
    const response = await axios.get(`${API_URL}/api/tenders/filter-options`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data.data;
  });

  // ============================================
  // DERIVED DATA
  // ============================================
  const tenders = data?.data?.tenders || data?.tenders || [];
  const totalTenders = data?.data?.total || data?.total || tenders.length;
  const totalPages = Math.ceil(totalTenders / itemsPerPage);

  const departments = filterOptions?.departments || [];
  const categories = filterOptions?.categories || [];

  // ============================================
  // HANDLERS
  // ============================================
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('');
    setSelectedCategory('');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || selectedDepartment || selectedCategory;

  // ============================================
  // STATUS BADGE HELPER
  // ============================================
  const getStatusBadge = (status) => {
    const badges = {
      DRAFT: { color: 'gray', icon: DocumentTextIcon, label: 'Draft', bg: 'bg-gray-100', text: 'text-gray-800' },
      PUBLISHED: { color: 'blue', icon: PlayIcon, label: 'Published', bg: 'bg-blue-100', text: 'text-blue-800' },
      UNDER_EVALUATION: { color: 'yellow', icon: ClockIcon, label: 'Under Evaluation', bg: 'bg-yellow-100', text: 'text-yellow-800' },
      AWARDED: { color: 'green', icon: TrophyIcon, label: 'Awarded', bg: 'bg-green-100', text: 'text-green-800' },
      COMPLETED: { color: 'purple', icon: CheckCircleIcon, label: 'Completed', bg: 'bg-purple-100', text: 'text-purple-800' },
      CANCELLED: { color: 'red', icon: XCircleIcon, label: 'Cancelled', bg: 'bg-red-100', text: 'text-red-800' }
    };
    return badges[status] || badges.DRAFT;
  };
const tabs = isBidder ? bidderTabs : innerTabs;
  // ============================================
  // TENDER CARD COMPONENT
  // ============================================
  const TenderCard = ({ tender }) => {
    const statusBadge = getStatusBadge(tender.status);
    const StatusIcon = statusBadge.icon;
    const isAwarded = tender.status === 'AWARDED' || tender.status === 'COMPLETED';
    const isCancelled = tender.status === 'CANCELLED';
    const isActive = !isAwarded && !isCancelled;
    const isDraft = tender.status === 'DRAFT';

 const getDaysRemaining = () => {
      if (!tender.timeline?.submissionDeadline) return null;
      const days = Math.ceil((new Date(tender.timeline.submissionDeadline) - new Date()) / (1000 * 60 * 60 * 24));
      if (days < 0) return { text: 'Closed', urgent: false };
      if (days === 0) return { text: 'Closes today', urgent: true };
      return { text: `${days} day${days !== 1 ? 's' : ''} left`, urgent: days <= 3 };
    };

  const daysInfo = getDaysRemaining();
    // console.log(daysInfo)

    return (
      <motion.div
        whileHover={{ y: -4, boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
        className={`bg-white rounded-xl shadow-sm border overflow-hidden transition-all ${
          isAwarded ? 'border-green-300 ring-1 ring-green-100' : 
          isCancelled ? 'border-red-200' : 
          isDraft ? 'border-gray-200 border-dashed' :
          'border-gray-200 hover:border-gray-300'
        }`}
      >
        <Link to={`/tenders/${tender._id}`} className="block">
          {/* Card Header */}
          <div className="p-5 border-b border-gray-100">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{tender.title}</h3>
                <p className="text-xs text-gray-500 font-mono">{tender.tenderNumber}</p>
              </div>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ml-2 shrink-0 ${statusBadge.bg} ${statusBadge.text}`}>
              <StatusIcon className="h-3 w-3 mr-1" />
               {daysInfo.text == 'Closed' ? daysInfo.text : statusBadge.label}
              </span>
            </div>

            {tender.description && (
              <p className="text-sm text-gray-600 line-clamp-2 mb-3">{tender.description}</p>
            )}

            <div className="flex items-center text-sm text-gray-500">
              <BuildingOfficeIcon className="h-4 w-4 mr-1 shrink-0" />
              <span className="truncate">{tender.department}</span>
              <span className="mx-2 shrink-0">•</span>
              <DocumentTextIcon className="h-4 w-4 mr-1 shrink-0" />
              <span>{tender.items?.length || 0} item{(tender.items?.length || 0) !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Card Details */}
          <div className={`px-5 py-4 ${
            isAwarded ? 'bg-green-50' : 
            isCancelled ? 'bg-red-50' : 
            isDraft ? 'bg-gray-50' :
            'bg-gray-50'
          }`}>
            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <p className="text-xs text-gray-500 mb-1">Estimated Value</p>
                <p className="text-lg font-semibold text-gray-900">
                  ${tender.totalEstimatedValue?.toLocaleString() || '0'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">
                  {isAwarded ? 'Award Value' : isDraft ? 'Status' : 'Bids Received'}
                </p>
                <p className={`text-lg font-semibold ${isAwarded ? 'text-green-600' : 'text-gray-900'}`}>
                  {isAwarded ? (
                    <span className="text-sm">${tender.awardDetails?.totalAwardValue?.toLocaleString() || 'N/A'}</span>
                  ) : isDraft ? (
                    <span className="text-sm text-gray-500">Draft</span>
                  ) : (
                    tender.bidCount || 0
                  )}
                </p>
              </div>
            </div>

            {/* Evaluation Progress Bar */}
            {tender.status === 'UNDER_EVALUATION' && (
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-gray-500">Evaluation Progress</span>
                  <span className="font-medium">{tender.evaluationProgress || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-1.5">
                  <div className="bg-blue-600 h-1.5 rounded-full transition-all" style={{ width: `${tender.evaluationProgress || 0}%` }} />
                </div>
              </div>
            )}

            {/* Awarded Info */}
            {isAwarded && tender.awardDetails && (
              <div className="mb-2 p-2 bg-white rounded-lg text-xs">
                <div className="flex items-center text-green-700 mb-1">
                  <TrophyIcon className="h-3.5 w-3.5 mr-1 text-yellow-500" />
                  <span className="font-medium">
                    Awarded: {tender.awardDetails.awardDate ? format(new Date(tender.awardDetails.awardDate), 'MMM d, yyyy') : 'N/A'}
                  </span>
                </div>
                {tender.awardDetails.awardedBids?.length > 0 && (
                  <p className="text-green-600 mt-1">
                    Winner{(tender.awardDetails.awardedBids.length || 0) > 1 ? 's' : ''}: {
                      tender.awardDetails.awardedBids.map(a => a.bidderName).join(', ')
                    }
                  </p>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-200">
              {isActive && daysInfo && (
                <div className={`flex items-center text-xs ${daysInfo.urgent ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>
                  <CalendarIcon className="h-3.5 w-3.5 mr-1" />
                  <span>{daysInfo.text}</span>
                </div>
              )}
              {isDraft && (
                <span className="text-xs text-gray-500 flex items-center">
                  <ClockIcon className="h-3.5 w-3.5 mr-1" /> Not published
                </span>
              )}
              {isAwarded && (
                <span className="text-xs text-green-600 font-medium flex items-center">
                  <TrophyIcon className="h-3.5 w-3.5 mr-1" /> Awarded
                </span>
              )}
              {isCancelled && (
                <span className="text-xs text-red-500 flex items-center">
                  <XCircleIcon className="h-3.5 w-3.5 mr-1" /> Cancelled
                </span>
              )}
              
              {/* Quick Action */}
              <div className="flex items-center space-x-2">
                {isAwarded && (
                  <Link
                    to={`/tenders/${tender._id}/winners`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs text-green-600 hover:text-green-700 font-medium flex items-center"
                  >
                    <EyeIcon className="h-3.5 w-3.5 mr-1" /> Winners
                  </Link>
                )}
                {isActive && (
                  <Link
                    to={`/tenders/${tender._id}`}
                    className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center"
                  >
                    <EyeIcon className="h-3.5 w-3.5 mr-1" /> View
                  </Link>
                )}
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  };

  // ============================================
  // TAB COUNTS
  // ============================================
  const tabCounts = {
    active: tenders.filter(t => ['DRAFT', 'PUBLISHED', 'UNDER_EVALUATION'].includes(t.status)).length,
    awarded: tenders.filter(t => ['AWARDED', 'COMPLETED'].includes(t.status)).length,
    cancelled: tenders.filter(t => t.status === 'CANCELLED').length,
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
       
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Tenders</h1>
              <p className="text-sm text-gray-500 mt-1">
                {totalTenders} tender{totalTenders !== 1 ? 's' : ''} total
              </p>
            </div>
            {/* <div className="flex items-center space-x-3">
              {(isDepartmentHead || isAdmin || isProcurementOfficer) && (
                <button
                  onClick={() => navigate('/tenders/select-items')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center font-medium"
                >
                  <ClipboardDocumentListIcon className="h-5 w-5 mr-2" />
                  Select from Master List
                </button>
              )}

              
              {canCreateTender && (
                <Link
                  to="/tenders/create"
                  className="px-4 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors flex items-center font-medium"
                >
                  <PlusIcon className="h-5 w-5 mr-2" />
                  Create Manually
                </Link>
              )}
            </div> */}
            <div className="flex items-center space-x-3">
                {canCreateTender && (
                  <Link
                    to="/tenders/create"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center font-medium"
                  >
                    <PlusIcon className="h-5 w-5 mr-2" />
                    Create Tender
                  </Link>
                )}

                <ActionMenu
                  items={[
                    (isDepartmentHead || isAdmin || isProcurementOfficer) && {
                      label: 'Select from Master List',
                      icon: ClipboardDocumentListIcon,
                      onClick: () => navigate('/tenders/select-items'),
                    },
                    { label: 'Refresh', icon: ArrowPathIcon, onClick: () => refetch() },
                    { divider: true },
                    { label: 'Export List', 
                      // icon: DocumentArrowDownIcon, 
                      // onClick: handleExport
                     },
                  ].filter(Boolean)}
                />
              </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center space-x-1 mt-4 bg-gray-100 rounded-lg p-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
                className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {/* {tab.icon}  */}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Search and Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 min-w-50">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by title or tender number..."
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>

            {/* Department Filter */}
            <select
              value={selectedDepartment}
              onChange={(e) => { setSelectedDepartment(e.target.value); setCurrentPage(1); }}
              className="px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept.replace(/_/g, ' ')}</option>
              ))}
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
              className="px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>
              ))}
            </select>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => { const [by, order] = e.target.value.split('-'); setSortBy(by); setSortOrder(order); }}
              className="px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
            >
              <option value="createdAt-desc">Newest First</option>
              <option value="createdAt-asc">Oldest First</option>
              <option value="title-asc">Title A-Z</option>
              <option value="title-desc">Title Z-A</option>
              <option value="totalEstimatedValue-desc">Highest Value</option>
              <option value="totalEstimatedValue-asc">Lowest Value</option>
            </select>

            {/* View Toggle */}
            <div className="flex items-center border rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-3 py-2 text-sm ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                title="Grid View"
              >
                ▦
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-3 py-2 text-sm border-l ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                title="List View"
              >
                ☰
              </button>
            </div>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors flex items-center"
              >
                <XCircleIcon className="h-4 w-4 mr-1" /> Clear
              </button>
            )}
          </div>
        </div>

        {/* Results Count & Info */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Showing <span className="font-medium text-gray-900">{tenders.length}</span> of{' '}
            <span className="font-medium text-gray-900">{totalTenders}</span> tender{totalTenders !== 1 ? 's' : ''}
            {hasActiveFilters && <span className="text-gray-400 ml-1">(filtered)</span>}
          </p>
          {isFetching && (
            <span className="text-xs text-blue-500 animate-pulse">Refreshing...</span>
          )}
        </div>

        {/* Tenders Display */}
        {isLoading ? (
          <LoadingSpinner />
        ) : tenders.length === 0 ? (
          <EmptyState
            title={
              activeTab === 'awarded' ? 'No Awarded Tenders' :
              activeTab === 'cancelled' ? 'No Cancelled Tenders' :
              hasActiveFilters ? 'No Matching Tenders' :
              'No Active Tenders'
            }
            description={
              activeTab === 'awarded' ? 'Awarded tenders will appear here once a tender is awarded.' :
              activeTab === 'cancelled' ? 'No tenders have been cancelled.' :
              hasActiveFilters ? 'Try adjusting your search or filters.' :
              'Get started by creating your first procurement tender.'
            }
            icon={
              activeTab === 'awarded' ? 'trophy' :
              activeTab === 'cancelled' ? 'archive' :
              hasActiveFilters ? 'search' :
              'document'
            }
            action={!hasActiveFilters && canCreateTender ? {
              label: 'Create Tender',
              onClick: () => navigate('/tenders/create')
            } : hasActiveFilters ? {
              label: 'Clear Filters',
              onClick: clearFilters
            } : undefined}
          />
        ) : viewMode === 'grid' ? (
          /* Grid View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tenders.map((tender, index) => (
              <motion.div
                key={tender._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <TenderCard tender={tender} />
              </motion.div>
            ))}
          </div>
        ) : (
          /* List View */
          <div className="space-y-3">
            {tenders.map((tender, index) => {
              const statusBadge = getStatusBadge(tender.status);
              const StatusIcon = statusBadge.icon;
              return (
                <motion.div
                  key={tender._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <Link
                    to={`/tenders/${tender._id}`}
                    className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md hover:border-gray-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 flex-1 min-w-0">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusBadge.bg} ${statusBadge.text}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />{statusBadge.label}
                        </span>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-gray-900 truncate">{tender.title}</h3>
                          <p className="text-xs text-gray-500">{tender.tenderNumber} • {tender.department}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-6 ml-4">
                        <div className="text-right">
                          <p className="text-sm font-semibold">${tender.totalEstimatedValue?.toLocaleString() || '0'}</p>
                          <p className="text-xs text-gray-500">{tender.items?.length || 0} items</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{tender.bidCount || 0} bids</p>
                          <p className="text-xs text-gray-500">
                            {tender.timeline?.submissionDeadline 
                              ? format(new Date(tender.timeline.submissionDeadline), 'MMM d')
                              : 'N/A'}
                          </p>
                        </div>
                        <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center space-x-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-2 border rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center"
            >
              <ChevronLeftIcon className="h-4 w-4 mr-1" /> Previous
            </button>
            
            {[...Array(totalPages)].map((_, i) => {
              const page = i + 1;
              const showPage = page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1);
              
              if (!showPage) {
                if (page === currentPage - 2 || page === currentPage + 2) {
                  return <span key={page} className="px-2 text-gray-400">...</span>;
                }
                return null;
              }
              
              return (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    page === currentPage
                      ? 'bg-blue-600 text-white'
                      : 'border hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-2 border rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 flex items-center"
            >
              Next <ChevronRightIcon className="h-4 w-4 ml-1" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TenderList;