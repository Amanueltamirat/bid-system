import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import {
  MagnifyingGlassIcon, PlusIcon, ArrowPathIcon, 
  XCircleIcon, ChevronRightIcon, ClipboardDocumentListIcon,
  Squares2X2Icon, ListBulletIcon, ChevronLeftIcon
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { API_URL, useAuth } from '../contexts/AuthContext';
import ActionMenu from '../components/ActionMenu';
import TenderCard from '../components/TenderCard'; 

const TenderList = () => {
  const navigate = useNavigate();
  const { isDepartmentHead, isAdmin, isProcurementOfficer, canCreateTender, isBidder } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeTab, setActiveTab] = useState('active');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('grid');

  const itemsPerPage = 12;

  const getStatusFilter = () => {
    if (isBidder) {
      switch (activeTab) {
        case 'active': return 'PUBLISHED'; 
        case 'my-bids': return ''; 
        case 'won': return 'AWARDED'; 
        default: return 'PUBLISHED';
      }
    }
    switch (activeTab) {
      case 'active': return 'DRAFT,PUBLISHED,UNDER_EVALUATION';
      case 'awarded': return 'AWARDED,COMPLETED';
      case 'cancelled': return 'CANCELLED';
      case 'all': return '';
      default: return 'DRAFT,PUBLISHED,UNDER_EVALUATION';
    }
  };

  const bidderTabs = [
    { id: 'active', label: 'Available Tenders' },
    { id: 'my-bids', label: 'My Bids' },
    { id: 'won', label: 'Won' },
  ];

  const innerTabs = [
    { id: 'active', label: 'Active Tenders' },
    { id: 'awarded', label: 'Awarded' },
    { id: 'cancelled', label: 'Cancelled' },
    { id: 'all', label: 'All Tenders' },
  ];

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

  const { data: filterOptions } = useQuery('tender-filter-options', async () => {
    const response = await axios.get(`${API_URL}/api/tenders/filter-options`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return response.data.data;
  });

  const tenders = data?.data?.tenders || data?.tenders || [];
  const totalTenders = data?.data?.total || data?.total || tenders.length;
  const totalPages = Math.ceil(totalTenders / itemsPerPage);

  const departments = filterOptions?.departments || [];
  const categories = filterOptions?.categories || [];

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('');
    setSelectedCategory('');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || selectedDepartment || selectedCategory;
  const tabs = isBidder ? bidderTabs : innerTabs;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      
      {/* Page Header - Responsive */}
      <div className="mb-6 md:mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">Tenders</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            {totalTenders} tender{totalTenders !== 1 ? 's' : ''} found
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {canCreateTender && (
            <Link
              to="/tenders/create"
              className="px-4 py-2 md:px-5 md:py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 transition-all hover:scale-105 active:scale-95 flex items-center text-sm md:text-base"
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
              { label: 'Export List' },
            ].filter(Boolean)}
          />
        </div>
      </div>

      {/* Premium Segmented Control Tabs - Made Scrollable for Mobile */}
      <div className="w-full overflow-x-auto pb-2 mb-4 custom-scrollbar">
        <div className="inline-flex bg-slate-200/50 p-1.5 rounded-xl border border-slate-200/60 shadow-sm min-w-max">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setCurrentPage(1); }}
              className={`relative px-4 md:px-5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === tab.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {activeTab === tab.id && (
                <motion.div
                  layoutId="active-tab"
                  className="absolute inset-0 bg-white rounded-lg shadow-sm ring-1 ring-slate-900/5"
                  initial={false}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter Toolbar - Responsive Grid Layout */}
      <div className="bg-white rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] border border-slate-200/60 p-3 mb-6 flex flex-col lg:flex-row flex-wrap gap-3">
        
        <div className="relative w-full lg:flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title or tender number..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-transparent rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all text-sm font-medium text-slate-700 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full lg:w-auto">
          <select
            value={selectedDepartment}
            onChange={(e) => { setSelectedDepartment(e.target.value); setCurrentPage(1); }}
            className="px-3 md:px-4 py-2.5 bg-slate-50 border border-transparent rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:border-blue-500 outline-none cursor-pointer hover:bg-slate-100 transition-colors w-full"
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept} value={dept}>{dept.replace(/_/g, ' ')}</option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value); setCurrentPage(1); }}
            className="px-3 md:px-4 py-2.5 bg-slate-50 border border-transparent rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:border-blue-500 outline-none cursor-pointer hover:bg-slate-100 transition-colors w-full"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat.replace(/_/g, ' ')}</option>
            ))}
          </select>

          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => { const [by, order] = e.target.value.split('-'); setSortBy(by); setSortOrder(order); }}
            className="px-3 md:px-4 py-2.5 bg-slate-50 border border-transparent rounded-xl text-sm font-medium text-slate-700 focus:bg-white focus:border-blue-500 outline-none cursor-pointer hover:bg-slate-100 transition-colors w-full col-span-2 md:col-span-1"
          >
            <option value="createdAt-desc">Newest First</option>
            <option value="createdAt-asc">Oldest First</option>
            <option value="title-asc">Title A-Z</option>
            <option value="title-desc">Title Z-A</option>
            <option value="totalEstimatedValue-desc">Highest Value</option>
            <option value="totalEstimatedValue-asc">Lowest Value</option>
          </select>
        </div>

        {/* View Toggle & Clear */}
        <div className="flex items-center justify-between lg:justify-start w-full lg:w-auto gap-3 mt-1 lg:mt-0">
          <div className="flex items-center bg-slate-50 rounded-xl p-1 border border-transparent">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600 ring-1 ring-slate-900/5' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <Squares2X2Icon className="h-5 w-5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600 ring-1 ring-slate-900/5' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <ListBulletIcon className="h-5 w-5" />
            </button>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center"
            >
              <XCircleIcon className="h-4 w-4 mr-1.5" /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between px-1 gap-2">
        <p className="text-sm font-medium text-slate-500">
          Showing <span className="text-slate-900 font-bold">{tenders.length}</span> of <span className="text-slate-900 font-bold">{totalTenders}</span> results
          {hasActiveFilters && <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-xs font-bold">Filtered</span>}
        </p>
        {isFetching && (
          <span className="text-xs font-semibold text-blue-500 animate-pulse flex items-center">
            <ArrowPathIcon className="h-3.5 w-3.5 mr-1 animate-spin" /> Syncing...
          </span>
        )}
      </div>

      {/* Tenders Display */}
      {isLoading ? (
        <div className="py-20 flex justify-center"><LoadingSpinner /></div>
      ) : tenders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/60 p-8 md:p-12 text-center shadow-sm">
          <EmptyState
            title={
              activeTab === 'awarded' ? 'No Awarded Tenders' :
              activeTab === 'cancelled' ? 'No Cancelled Tenders' :
              hasActiveFilters ? 'No Matching Tenders' : 'No Active Tenders'
            }
            description={
              activeTab === 'awarded' ? 'Awarded tenders will appear here once a tender is awarded.' :
              activeTab === 'cancelled' ? 'No tenders have been cancelled.' :
              hasActiveFilters ? 'Try adjusting your search or filters.' :
              'Get started by creating your first procurement tender.'
            }
            action={!hasActiveFilters && canCreateTender ? {
              label: 'Create Tender',
              onClick: () => navigate('/tenders/create')
            } : hasActiveFilters ? {
              label: 'Clear Filters',
              onClick: clearFilters
            } : undefined}
          />
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
          {tenders.map((tender, index) => (
            <motion.div
              key={tender._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="h-full"
            >
              <TenderCard tender={tender} />
            </motion.div>
          ))}
        </div>
      ) : (
        /* Premium List View - STACKS ON MOBILE */
        <div className="bg-white rounded-2xl shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)] border border-slate-200/60 overflow-hidden">
          {tenders.map((tender, index) => (
            <motion.div
              key={tender._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
            >
              <Link
                to={`/tenders/${tender._id}`}
                className="block p-4 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0 group"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Title Area */}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors">{tender.title}</h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">{tender.tenderNumber} <span className="mx-1">•</span> {tender.department}</p>
                  </div>
                  
                  {/* Stats Area - Hidden on very small screens if needed, but here we stack them nicely */}
                  <div className="flex items-center justify-between md:justify-end gap-6 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="text-sm font-bold text-slate-800">${tender.totalEstimatedValue?.toLocaleString() || '0'}</p>
                      <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{tender.items?.length || 0} items</p>
                    </div>
                    <div className="text-left md:text-right">
                      <p className="text-sm font-bold text-slate-800">{tender.bidCount || 0} bids</p>
                      <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                        {tender.timeline?.submissionDeadline ? format(new Date(tender.timeline.submissionDeadline), 'MMM d') : 'N/A'}
                      </p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg p-1.5 group-hover:bg-blue-50 group-hover:border-blue-200 transition-colors hidden md:block">
                      <ChevronRightIcon className="h-4 w-4 text-slate-400 group-hover:text-blue-600" />
                    </div>
                  </div>
                  
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {/* Premium Pagination - Responsive */}
      {totalPages > 1 && (
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white px-4 py-3 rounded-2xl border border-slate-200/60 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Page <span className="font-bold text-slate-900">{currentPage}</span> of <span className="font-bold text-slate-900">{totalPages}</span>
          </p>
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 border border-slate-200 rounded-lg text-slate-500 disabled:opacity-50 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
            
            {/* Keep pagination logic */}
            {[...Array(totalPages)].map((_, i) => {
              const page = i + 1;
              const showPage = page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1);
              if (!showPage) return (page === currentPage - 2 || page === currentPage + 2) ? <span key={page} className="px-1 text-slate-400">...</span> : null;
              return (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`h-8 w-8 md:h-9 md:w-9 rounded-lg text-sm font-bold transition-all ${
                    page === currentPage ? 'bg-blue-600 text-white shadow-md' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 border border-slate-200 rounded-lg text-slate-500 disabled:opacity-50 hover:bg-slate-50 transition-colors"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenderList;