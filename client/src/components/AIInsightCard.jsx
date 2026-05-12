import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SparklesIcon,
  LightBulbIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ShieldCheckIcon,
  ChevronRightIcon,
  XMarkIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { SparklesIcon as SparklesSolid } from '@heroicons/react/24/solid';

const AIInsightCard = ({ 
  insights,
  onAction,
  onDismiss,
  onRefresh,
  isLoading = false,
  compact = false,
  className = '',
  showHeader = true,
  maxItems = 3
}) => {
  const [dismissedItems, setDismissedItems] = useState([]);
  const [expanded, setExpanded] = useState(!compact);

  const handleDismiss = (id) => {
    setDismissedItems(prev => [...prev, id]);
    if (onDismiss) {
      onDismiss(id);
    }
  };

  const getInsightIcon = (type, priority) => {
    const iconProps = {
      className: `h-5 w-5 ${
        priority === 'HIGH' ? 'text-red-500' :
        priority === 'MEDIUM' ? 'text-yellow-500' :
        'text-blue-500'
      }`
    };

    switch (type) {
      case 'warning':
        return <ExclamationTriangleIcon {...iconProps} />;
      case 'success':
        return <CheckCircleIcon {...iconProps} />;
      case 'info':
        return <InformationCircleIcon {...iconProps} />;
      case 'trend-up':
        return <ArrowTrendingUpIcon {...iconProps} />;
      case 'trend-down':
        return <ArrowTrendingDownIcon {...iconProps} />;
      case 'financial':
        return <CurrencyDollarIcon {...iconProps} />;
      case 'compliance':
        return <ShieldCheckIcon {...iconProps} />;
      case 'timeline':
        return <ClockIcon {...iconProps} />;
      case 'analysis':
        return <ChartBarIcon {...iconProps} />;
      default:
        return <LightBulbIcon {...iconProps} />;
    }
  };

  const getPriorityStyles = (priority) => {
    switch (priority) {
      case 'HIGH':
        return {
          border: 'border-l-4 border-red-500',
          bg: 'bg-red-50',
          badge: 'bg-red-100 text-red-800'
        };
      case 'MEDIUM':
        return {
          border: 'border-l-4 border-yellow-500',
          bg: 'bg-yellow-50',
          badge: 'bg-yellow-100 text-yellow-800'
        };
      case 'LOW':
        return {
          border: 'border-l-4 border-blue-500',
          bg: 'bg-blue-50',
          badge: 'bg-blue-100 text-blue-800'
        };
      default:
        return {
          border: '',
          bg: 'bg-gray-50',
          badge: 'bg-gray-100 text-gray-800'
        };
    }
  };

  // Filter out dismissed items
  const visibleInsights = insights?.items?.filter(
    item => !dismissedItems.includes(item.id)
  ) || [];

  // Limit items based on maxItems
  const displayedInsights = expanded 
    ? visibleInsights 
    : visibleInsights.slice(0, maxItems);

  const hasMoreItems = visibleInsights.length > maxItems;

  // Loading skeleton
  if (isLoading) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}>
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
            <SparklesIcon className="h-5 w-5 text-white animate-pulse" />
          </div>
          <div className="flex-1">
            <div className="h-4 bg-gray-200 rounded w-32 mb-2 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-48 animate-pulse" />
          </div>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-3 bg-gray-50 rounded-lg">
              <div className="h-3 bg-gray-200 rounded w-3/4 mb-2 animate-pulse" />
              <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // No insights
  if (!insights || !visibleInsights.length) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}>
        <div className="text-center">
          <SparklesIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm mb-2">No AI insights available</p>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center justify-center mx-auto"
            >
              <ArrowPathIcon className="h-4 w-4 mr-1" />
              Generate Insights
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}
    >
      {/* Header */}
      {showHeader && (
        <div className="bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-lg">
                <SparklesSolid className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 flex items-center">
                  AI Insights
                  <span className="ml-2 px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
                    {visibleInsights.length} new
                  </span>
                </h3>
                <p className="text-xs text-gray-500">
                  {insights.generatedAt 
                    ? `Generated ${new Date(insights.generatedAt).toLocaleTimeString()}`
                    : 'Real-time analysis'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                  title="Refresh Insights"
                >
                  <ArrowPathIcon className="h-4 w-4 text-gray-600" />
                </button>
              )}
              
              {compact && (
                <button
                  onClick={() => setExpanded(!expanded)}
                  className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                >
                  <ChevronRightIcon 
                    className={`h-4 w-4 text-gray-600 transition-transform ${
                      expanded ? 'rotate-90' : ''
                    }`} 
                  />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Insights List */}
      <div className="p-4">
        <AnimatePresence>
          {displayedInsights.map((insight, index) => {
            const priorityStyles = getPriorityStyles(insight.priority);
            
            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 }}
                className={`mb-3 last:mb-0 ${priorityStyles.border}`}
              >
                <div className={`p-4 rounded-lg ${priorityStyles.bg} relative group`}>
                  {/* Dismiss button */}
                  <button
                    onClick={() => handleDismiss(insight.id)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200/50 rounded"
                  >
                    <XMarkIcon className="h-4 w-4 text-gray-500" />
                  </button>

                  <div className="flex items-start space-x-3">
                    {/* Icon */}
                    <div className="flex-shrink-0">
                      {getInsightIcon(insight.type, insight.priority)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      {/* Title */}
                      <div className="flex items-center flex-wrap gap-2 mb-1">
                        <h4 className="font-medium text-gray-900 text-sm">
                          {insight.title}
                        </h4>
                        {insight.priority && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityStyles.badge}`}>
                            {insight.priority}
                          </span>
                        )}
                        {insight.category && (
                          <span className="text-xs px-2 py-0.5 bg-white/50 text-gray-600 rounded-full">
                            {insight.category}
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <p className="text-sm text-gray-600 mb-2">
                        {insight.description}
                      </p>

                      {/* Metrics (if any) */}
                      {insight.metrics && (
                        <div className="grid grid-cols-2 gap-2 mb-2">
                          {Object.entries(insight.metrics).map(([key, value]) => (
                            <div key={key} className="bg-white/50 rounded px-2 py-1">
                              <p className="text-xs text-gray-500">{key}</p>
                              <p className="text-sm font-medium text-gray-900">{value}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Action buttons */}
                      {insight.actions && insight.actions.length > 0 && (
                        <div className="flex items-center space-x-2 mt-2">
                          {insight.actions.map((action, actionIndex) => (
                            <button
                              key={actionIndex}
                              onClick={() => onAction && onAction(action)}
                              className="text-xs px-3 py-1 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors flex items-center"
                            >
                              {action.label}
                              <ChevronRightIcon className="h-3 w-3 ml-1" />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Timestamp */}
                      {insight.timestamp && (
                        <p className="text-xs text-gray-400 mt-2">
                          {new Date(insight.timestamp).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Show more button */}
        {!expanded && hasMoreItems && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => setExpanded(true)}
            className="w-full mt-3 py-2 text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center justify-center"
          >
            View {visibleInsights.length - maxItems} more insights
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </motion.button>
        )}

        {/* Summary footer */}
        {insights.summary && expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 pt-4 border-t border-gray-100"
          >
            <p className="text-sm text-gray-600 flex items-start">
              <LightBulbIcon className="h-4 w-4 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
              <span>{insights.summary}</span>
            </p>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

// Compact AI Insight widget for sidebars
export const AIInsightWidget = ({ insights, className = '' }) => {
  return (
    <AIInsightCard
      insights={insights}
      compact={true}
      showHeader={true}
      maxItems={2}
      className={className}
    />
  );
};

// Quick insight badge
export const AIInsightBadge = ({ count, onClick, className = '' }) => {
  if (!count || count === 0) return null;

  return (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative ${className}`}
    >
      <SparklesSolid className="h-6 w-6 text-purple-500" />
      <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
        {count > 9 ? '9+' : count}
      </span>
    </motion.button>
  );
};

export default AIInsightCard;