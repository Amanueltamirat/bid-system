import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  SparklesIcon,
  LightBulbIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  ArrowTrendingUpIcon,
  ChevronRightIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { SparklesIcon as SparklesSolid } from '@heroicons/react/24/solid';

const AIInsightWidget = ({ insights, onRefresh, className = '' }) => {
  const navigate = useNavigate();

  if (!insights) {
    return (
      <div className={`bg-white rounded-xl shadow-sm p-6 ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <SparklesSolid className="h-5 w-5 text-purple-500 mr-2" />
            <h3 className="text-lg font-semibold text-gray-900">AI Insights</h3>
          </div>
        </div>
        <div className="text-center py-8">
          <SparklesIcon className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 text-sm">No insights available</p>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="mt-3 text-sm text-blue-600 hover:text-blue-700"
            >
              Generate Insights
            </button>
          )}
        </div>
      </div>
    );
  }

  const getInsightIcon = (type) => {
    switch (type) {
      case 'warning':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'success':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'trend':
        return <ArrowTrendingUpIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <LightBulbIcon className="h-5 w-5 text-purple-500" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-gradient-to-br from-white to-purple-50/30 rounded-xl shadow-sm border border-purple-100 ${className}`}
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-purple-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-md mr-3">
              <SparklesSolid className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">AI Insights</h3>
              <p className="text-xs text-gray-500">Real-time analysis</p>
            </div>
          </div>
          
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 hover:bg-white rounded-lg transition-colors"
              title="Refresh Insights"
            >
              <ArrowPathIcon className="h-4 w-4 text-gray-500" />
            </button>
          )}
        </div>
      </div>

      {/* Insight Items */}
      <div className="p-4 space-y-3">
        {insights.topFindings?.slice(0, 3).map((finding, index) => (
          <motion.div
            key={finding.id || index}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="p-3 bg-white rounded-lg border border-gray-100 hover:shadow-sm transition-shadow cursor-pointer"
            onClick={() => finding.action && navigate(finding.action.link)}
          >
            <div className="flex items-start">
              {getInsightIcon(finding.type)}
              <div className="ml-3 flex-1">
                <p className="text-sm text-gray-800">{finding.message}</p>
                {finding.action && (
                  <button className="mt-2 text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center">
                    {finding.action.label}
                    <ChevronRightIcon className="h-3 w-3 ml-1" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}

        {insights.pendingActions && insights.pendingActions.length > 0 && (
          <div className="pt-3 mt-3 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-500 mb-2">Recommended Actions</p>
            {insights.pendingActions.slice(0, 2).map((action, index) => (
              <div key={index} className="flex items-center justify-between py-2">
                <span className="text-sm text-gray-700">{action.title}</span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  action.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                  action.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {action.priority}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-6 py-3 border-t border-purple-100 bg-purple-50/50">
        <button
          onClick={() => navigate('/ai-assistant')}
          className="w-full text-sm text-purple-700 hover:text-purple-900 font-medium flex items-center justify-center"
        >
          <SparklesIcon className="h-4 w-4 mr-1" />
          Open AI Assistant
          <ChevronRightIcon className="h-4 w-4 ml-1" />
        </button>
      </div>
    </motion.div>
  );
};

export default AIInsightWidget;