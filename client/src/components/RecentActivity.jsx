import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from 'react-query';
import axios from 'axios';
import {
  ClockIcon,
  DocumentTextIcon,
  UserGroupIcon,
  CheckCircleIcon,
  XCircleIcon,
  BuildingOfficeIcon,
  CurrencyDollarIcon,
  ChevronRightIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { format, formatDistanceToNow } from 'date-fns';

const RecentActivity = ({ limit = 10, showHeader = true, className = '' }) => {
  const { data: activities, isLoading, refetch } = useQuery(
    'recent-activities',
    async () => {
      const response = await axios.get(`/api/dashboard/recent-activities?limit=${limit}`);
      return response.data.data;
    },
    {
      refetchInterval: 60000 // Refetch every minute
    }
  );

  const getActivityIcon = (type) => {
    const icons = {
      TENDER_CREATED: DocumentTextIcon,
      TENDER_PUBLISHED: DocumentTextIcon,
      BID_SUBMITTED: BuildingOfficeIcon,
      BID_EVALUATED: CheckCircleIcon,
      TENDER_AWARDED: CheckCircleIcon,
      TENDER_CANCELLED: XCircleIcon,
      COMMITTEE_VOTE: UserGroupIcon,
      PAYMENT_PROCESSED: CurrencyDollarIcon
    };
    return icons[type] || ClockIcon;
  };

  const getActivityColor = (type) => {
    const colors = {
      TENDER_CREATED: 'text-blue-600 bg-blue-50',
      TENDER_PUBLISHED: 'text-green-600 bg-green-50',
      BID_SUBMITTED: 'text-purple-600 bg-purple-50',
      BID_EVALUATED: 'text-indigo-600 bg-indigo-50',
      TENDER_AWARDED: 'text-emerald-600 bg-emerald-50',
      TENDER_CANCELLED: 'text-red-600 bg-red-50',
      COMMITTEE_VOTE: 'text-orange-600 bg-orange-50',
      PAYMENT_PROCESSED: 'text-teal-600 bg-teal-50'
    };
    return colors[type] || 'text-gray-600 bg-gray-50';
  };

  const getActivityLink = (activity) => {
    if (activity.tenderId) {
      return `/tenders/${activity.tenderId}`;
    }
    if (activity.bidId) {
      return `/bids/${activity.bidId}`;
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className={`bg-white rounded-xl shadow-sm p-6 ${className}`}>
        {showHeader && (
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
          </div>
        )}
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-start space-x-3 animate-pulse">
              <div className="h-10 w-10 bg-gray-200 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-xl shadow-sm ${className}`}>
      {showHeader && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
          <button
            onClick={() => refetch()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            title="Refresh"
          >
            <ArrowPathIcon className="h-4 w-4 text-gray-500" />
          </button>
        </div>
      )}

      <div className="divide-y divide-gray-100">
        {activities?.map((activity, index) => {
          const Icon = getActivityIcon(activity.type);
          const colorClass = getActivityColor(activity.type);
          const link = getActivityLink(activity);
          
          const content = (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="px-6 py-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start space-x-3">
                <div className={`p-2 rounded-full ${colorClass}`}>
                  <Icon className="h-5 w-5" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">
                    <span className="font-medium">{activity.user?.fullName || 'System'}</span>
                    {' '}
                    <span className="text-gray-600">{activity.description}</span>
                  </p>
                  
                  {activity.details && (
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {activity.details}
                    </p>
                  )}
                  
                  <p className="text-xs text-gray-400 mt-1">
                    {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                  </p>
                </div>

                {link && (
                  <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                )}
              </div>
            </motion.div>
          );

          return link ? (
            <Link key={activity._id || index} to={link}>
              {content}
            </Link>
          ) : (
            <div key={activity._id || index}>{content}</div>
          );
        })}
      </div>

      {activities?.length === 0 && (
        <div className="px-6 py-12 text-center">
          <ClockIcon className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No recent activity</p>
        </div>
      )}

      {activities?.length > 0 && (
        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50">
          <Link
            to="/activities"
            className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center justify-center"
          >
            View All Activity
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </Link>
        </div>
      )}
    </div>
  );
};

export default RecentActivity;