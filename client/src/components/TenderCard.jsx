import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  DocumentTextIcon,
  CalendarIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PlayIcon,
  PauseIcon,
  ChevronRightIcon,
  UsersIcon,
  ChartBarIcon,
  PencilIcon,
  TrashIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';

const TenderCard = ({ tender, onClick, showActions = true, onDelete }) => {
  const queryClient = useQueryClient();

  const { user, loading, isAuthenticated } = useAuth();
  
  // Get user role from localStorage
  // const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'admin' || user.role === 'ADMIN';
  
  // Delete mutation
const deleteMutation = useMutation(
  async () => {
    const token = localStorage.getItem('token');
    const response = await axios.delete(`${process.env.BASE_URL}/api/tenders/${tender._id}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  },
  {
    onSuccess: () => {
      toast.success('Tender deleted successfully');
      queryClient.invalidateQueries('tenders');
      if (onDelete) onDelete(tender._id);
    },
    onError: (error) => {
      // Show detailed error message
      console.error('Delete error details:', error.response);
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          'Failed to delete tender';
      toast.error(errorMessage);
    }
  }
);
const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (window.confirm(`Are you sure you want to delete "${tender.title}"? This action cannot be undone.`)) {
      deleteMutation.mutate();
    }
  };

  const getStatusConfig = (status) => {
    const configs = {
      DRAFT: {
        label: 'Draft',
        color: 'gray',
        bg: 'bg-gray-100',
        text: 'text-gray-800',
        icon: DocumentTextIcon
      },
      PUBLISHED: {
        label: 'Active',
        color: 'blue',
        bg: 'bg-blue-100',
        text: 'text-blue-800',
        icon: PlayIcon
      },
      UNDER_EVALUATION: {
        label: 'Under Evaluation',
        color: 'yellow',
        bg: 'bg-yellow-100',
        text: 'text-yellow-800',
        icon: ClockIcon
      },
      AWARDED: {
        label: 'Awarded',
        color: 'green',
        bg: 'bg-green-100',
        text: 'text-green-800',
        icon: CheckCircleIcon
      },
      COMPLETED: {
        label: 'Completed',
        color: 'purple',
        bg: 'bg-purple-100',
        text: 'text-purple-800',
        icon: CheckCircleIcon
      },
      CANCELLED: {
        label: 'Cancelled',
        color: 'red',
        bg: 'bg-red-100',
        text: 'text-red-800',
        icon: XCircleIcon
      },
      SUSPENDED: {
        label: 'Suspended',
        color: 'orange',
        bg: 'bg-orange-100',
        text: 'text-orange-800',
        icon: PauseIcon
      }
    };
    return configs[status] || configs.DRAFT;
  };

  const statusConfig = getStatusConfig(tender.status);
  const StatusIcon = statusConfig.icon;

  const getDaysRemaining = () => {
    if (!tender.timeline?.submissionDeadline) return null;
    const days = Math.ceil((new Date(tender.timeline.submissionDeadline) - new Date()) / (1000 * 60 * 60 * 24));
    if (days < 0) return 'Closed';
    if (days === 0) return 'Closes today';
    return `${days} day${days !== 1 ? 's' : ''} left`;
  };

  const daysRemaining = getDaysRemaining();
  const isUrgent = daysRemaining && typeof daysRemaining === 'string' && daysRemaining.includes('day') && parseInt(daysRemaining) <= 3;

  

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/tenders/${tender._id}/edit`;
  };

  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)' }}
      className="group bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:border-gray-300 transition-all relative"
    >
      {/* Edit/Delete Actions - Only show for admin users */}
      {isAdmin && (
        <div className="absolute top-3 right-3 z-10 flex space-x-1">
          <Link
            to={`/tenders/${tender._id}/edit`}
            onClick={(e) => e.stopPropagation()}
            className="p-1.5 bg-white rounded-lg shadow-sm border border-gray-200 hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors"
            title="Edit tender"
          >
            <PencilIcon className="h-4 w-4" />
          </Link>
          
          <button
            onClick={handleDelete}
            disabled={deleteMutation.isLoading}
            className="p-1.5 bg-white rounded-lg shadow-sm border border-gray-200 hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
            title="Delete tender"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      <Link to={`/tenders/${tender._id}`} onClick={onClick}>
        {/* Header */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-start justify-between mb-3">
            <div className={`flex-1 ${isAdmin ? 'pr-16' : ''}`}>
              <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                {tender.title}
              </h3>
              <p className="text-xs text-gray-500 font-mono">
                {tender.tenderNumber}
              </p>
            </div>
            {/* { isAdmin && <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
              <StatusIcon className="h-3 w-3 mr-1" />
              {statusConfig.label}
            </span>} */}
          </div>

          <p className="text-sm text-gray-600 line-clamp-2 mb-3">
            {tender.description || 'No description provided.'}
          </p>

          <div className="flex items-center text-sm text-gray-500">
            <BuildingOfficeIcon className="h-4 w-4 mr-1" />
            <span>{tender.department}</span>
            <span className="mx-2">•</span>
            <DocumentTextIcon className="h-4 w-4 mr-1" />
            <span>{tender.items?.length || 0} items</span>
          </div>
        </div>

        {/* Details */}
        <div className="px-5 py-4 bg-gray-50">
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <p className="text-xs text-gray-500 mb-1">Estimated Value</p>
              <p className="text-lg font-semibold text-gray-900">
                ${tender.totalEstimatedValue?.toLocaleString() || '0'}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Bids Received</p>
              <p className="text-lg font-semibold text-gray-900">
                {tender.bidCount || 0}
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          {tender.status === 'UNDER_EVALUATION' && (
            <div className="mb-3">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-gray-500">Evaluation Progress</span>
                <span className="font-medium">{tender.evaluationProgress || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div
                  className="bg-blue-600 h-1.5 rounded-full transition-all"
                  style={{ width: `${tender.evaluationProgress || 0}%` }}
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between">
            <div className="flex items-center text-xs">
              <CalendarIcon className="h-3.5 w-3.5 mr-1 text-gray-400" />
              <span className={`${isUrgent ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>
                {daysRemaining || 'No deadline'}
              </span>
            </div>

            {tender.committeeMembers && (
              <div className="flex items-center text-xs text-gray-500">
                <UsersIcon className="h-3.5 w-3.5 mr-1" />
                <span>{tender.committeeMembers.length}</span>
              </div>
            )}

            <ChevronRightIcon className="h-4 w-4 text-gray-400" />
          </div>
        </div>
      </Link>

      {/* Quick Actions */}
      {showActions && tender.status === 'PUBLISHED' && (
        <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-end space-x-2">
          <button
            onClick={() => {/* Handle quick view */}}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            Quick View
          </button>
        </div>
      )}
    </motion.div>
  );
};

// Compact tender card for list views with edit/delete (admin only)
export const TenderListItem = ({ tender, onDelete }) => {
  const queryClient = useQueryClient();
  
  // Get user role from localStorage
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const isAdmin = user.role === 'admin' || user.role === 'ADMIN';
  
  const deleteMutation = useMutation(
    async () => {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${process.env.BASE_URL}/api/tenders/${tender._id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Tender deleted successfully');
        queryClient.invalidateQueries('tenders');
        if (onDelete) onDelete(tender._id);
      },
      onError: (error) => {
        toast.error(error.response?.data?.error || 'Failed to delete tender');
      }
    }
  );

  const statusConfig = {
    DRAFT: 'bg-gray-100 text-gray-800',
    PUBLISHED: 'bg-blue-100 text-blue-800',
    UNDER_EVALUATION: 'bg-yellow-100 text-yellow-800',
    AWARDED: 'bg-green-100 text-green-800',
    COMPLETED: 'bg-purple-100 text-purple-800',
    CANCELLED: 'bg-red-100 text-red-800'
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${tender.title}"?`)) {
      deleteMutation.mutate();
    }
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.location.href = `/tenders/${tender._id}/edit`;
  };

  return (
    <div className="relative group">
      <Link
        to={`/tenders/${tender._id}`}
        className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
      >
        
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center space-x-3 mb-2">
              <h4 className="font-medium text-gray-900">{tender.title}</h4>
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig[tender.status]}`}>
                {tender.status.replace('_', ' ')}
              </span>
            </div>
            
            <div className="grid grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Number:</span>
                <span className="ml-2 font-mono">{tender.tenderNumber}</span>
              </div>
              <div>
                <span className="text-gray-500">Department:</span>
                <span className="ml-2">{tender.department}</span>
              </div>
              <div>
                <span className="text-gray-500">Items:</span>
                <span className="ml-2">{tender.items?.length || 0}</span>
              </div>
              <div>
                <span className="text-gray-500">Value:</span>
                <span className="ml-2 font-medium">${tender.totalEstimatedValue?.toLocaleString()}</span>
              </div>
            </div>
          </div>
          
          {/* Action buttons - Only show for admin users */}
          {isAdmin && (
            <div className="flex items-center space-x-2 ml-4">
              <Link
                to={`/tenders/${tender._id}/edit`}
                onClick={(e) => e.stopPropagation()}
                className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                title="Edit tender"
              >
                <PencilIcon className="h-5 w-5" />
              </Link>
              
              <button
                onClick={handleDelete}
                disabled={deleteMutation.isLoading}
                className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                title="Delete tender"
              >
                <TrashIcon className="h-5 w-5" />
              </button>
            </div>
          )}
          <ChevronRightIcon className="h-5 w-5 text-gray-400 ml-4" />
        </div>
      </Link>
    </div>
  );
};

export default TenderCard;