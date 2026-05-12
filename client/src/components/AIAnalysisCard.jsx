import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SparklesIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon,
  DocumentTextIcon,
  ShieldCheckIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ChartBarIcon,
  LightBulbIcon,
  MagnifyingGlassIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { SparklesIcon as SparklesSolid } from '@heroicons/react/24/solid';

const AIAnalysisCard = ({ 
  analysis, 
  onRefresh, 
  onAction,
  isLoading = false,
  compact = false,
  showActions = true,
  className = ''
}) => {
  const [expandedSections, setExpandedSections] = useState({
    summary: true,
    strengths: true,
    weaknesses: true,
    compliance: true,
    financial: true,
    recommendations: true
  });
  const [showDetailedAnalysis, setShowDetailedAnalysis] = useState(false);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Get risk level styling
  const getRiskLevelStyle = (level) => {
    const styles = {
      LOW: {
        bg: 'bg-green-50',
        border: 'border-green-200',
        text: 'text-green-800',
        icon: CheckCircleIcon,
        iconColor: 'text-green-600'
      },
      MEDIUM: {
        bg: 'bg-yellow-50',
        border: 'border-yellow-200',
        text: 'text-yellow-800',
        icon: ExclamationTriangleIcon,
        iconColor: 'text-yellow-600'
      },
      HIGH: {
        bg: 'bg-red-50',
        border: 'border-red-200',
        text: 'text-red-800',
        icon: XCircleIcon,
        iconColor: 'text-red-600'
      },
      UNKNOWN: {
        bg: 'bg-gray-50',
        border: 'border-gray-200',
        text: 'text-gray-800',
        icon: InformationCircleIcon,
        iconColor: 'text-gray-600'
      }
    };
    return styles[level] || styles.UNKNOWN;
  };

  // Get recommendation style
  const getRecommendationStyle = (recommendation) => {
    const styles = {
      SHORTLIST: {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        text: 'text-blue-800',
        icon: CheckCircleIcon
      },
      AWARD: {
        bg: 'bg-green-50',
        border: 'border-green-200',
        text: 'text-green-800',
        icon: CheckCircleIcon
      },
      REJECT: {
        bg: 'bg-red-50',
        border: 'border-red-200',
        text: 'text-red-800',
        icon: XCircleIcon
      },
      REQUEST_CLARIFICATION: {
        bg: 'bg-yellow-50',
        border: 'border-yellow-200',
        text: 'text-yellow-800',
        icon: InformationCircleIcon
      },
      REVIEW: {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        text: 'text-purple-800',
        icon: MagnifyingGlassIcon
      }
    };
    return styles[recommendation] || styles.REVIEW;
  };

  // Get compliance severity style
  const getSeverityStyle = (severity) => {
    const styles = {
      INFO: {
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        icon: InformationCircleIcon
      },
      WARNING: {
        bg: 'bg-yellow-50',
        text: 'text-yellow-700',
        icon: ExclamationTriangleIcon
      },
      CRITICAL: {
        bg: 'bg-red-50',
        text: 'text-red-700',
        icon: XCircleIcon
      }
    };
    return styles[severity] || styles.INFO;
  };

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
          <div className="h-3 bg-gray-200 rounded animate-pulse" />
          <div className="h-3 bg-gray-200 rounded w-5/6 animate-pulse" />
          <div className="h-3 bg-gray-200 rounded w-4/6 animate-pulse" />
        </div>
      </div>
    );
  }

  // No analysis data
  if (!analysis) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}>
        <div className="text-center">
          <SparklesIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">No AI analysis available</p>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
            >
              Generate Analysis
            </button>
          )}
        </div>
      </div>
    );
  }

  const riskStyle = getRiskLevelStyle(analysis.riskLevel);
  const RiskIcon = riskStyle.icon;
  const recommendationStyle = analysis.recommendation ? 
    getRecommendationStyle(analysis.recommendation) : null;
  const RecommendationIcon = recommendationStyle?.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden ${className}`}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 via-purple-50 to-pink-50 px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg shadow-lg">
              <SparklesIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 flex items-center">
                AI-Powered Analysis
                <span className="ml-2 px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded-full">
                  BETA
                </span>
              </h3>
              {analysis.generatedAt && (
                <p className="text-xs text-gray-500">
                  Generated: {new Date(analysis.generatedAt).toLocaleString()}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="p-2 hover:bg-white/50 rounded-lg transition-colors"
                title="Refresh Analysis"
              >
                <ArrowPathIcon className="h-4 w-4 text-gray-600" />
              </button>
            )}
            
            <div className={`px-3 py-1 rounded-full ${riskStyle.bg} ${riskStyle.text} text-sm font-medium flex items-center`}>
              <RiskIcon className={`h-4 w-4 mr-1 ${riskStyle.iconColor}`} />
              {analysis.riskLevel || 'UNKNOWN'} Risk
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Summary Section */}
        {analysis.summary && (
          <div className="mb-6">
            <button
              onClick={() => toggleSection('summary')}
              className="w-full flex items-center justify-between mb-2"
            >
              <h4 className="font-medium text-gray-900 flex items-center">
                <DocumentTextIcon className="h-4 w-4 mr-2 text-gray-500" />
                Executive Summary
              </h4>
              {expandedSections.summary ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-400" />
              )}
            </button>
            
            <AnimatePresence>
              {expandedSections.summary && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 rounded-lg p-4">
                    {analysis.summary}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Recommendation Badge */}
        {analysis.recommendation && (
          <div className={`mb-6 p-4 rounded-lg border ${recommendationStyle?.bg} ${recommendationStyle?.border}`}>
            <div className="flex items-start">
              {RecommendationIcon && (
                <RecommendationIcon className="h-5 w-5 mr-3 mt-0.5 text-gray-700" />
              )}
              <div>
                <p className="font-medium text-gray-900 mb-1">
                  AI Recommendation
                </p>
                <p className={`text-sm ${recommendationStyle?.text}`}>
                  {analysis.recommendation.replace(/_/g, ' ')}
                </p>
                {analysis.recommendationReason && (
                  <p className="text-xs text-gray-600 mt-2">
                    {analysis.recommendationReason}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Strengths & Weaknesses Grid */}
        {!compact && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {/* Strengths */}
            {analysis.strengths && analysis.strengths.length > 0 && (
              <div>
                <button
                  onClick={() => toggleSection('strengths')}
                  className="w-full flex items-center justify-between mb-2"
                >
                  <h4 className="font-medium text-gray-900 flex items-center">
                    <CheckCircleIcon className="h-4 w-4 mr-2 text-green-600" />
                    Strengths
                  </h4>
                  {expandedSections.strengths ? (
                    <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                  )}
                </button>
                
                <AnimatePresence>
                  {expandedSections.strengths && (
                    <motion.ul
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="space-y-2 overflow-hidden"
                    >
                      {analysis.strengths.map((strength, index) => (
                        <motion.li
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start text-sm"
                        >
                          <CheckCircleIcon className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{strength}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Weaknesses */}
            {analysis.weaknesses && analysis.weaknesses.length > 0 && (
              <div>
                <button
                  onClick={() => toggleSection('weaknesses')}
                  className="w-full flex items-center justify-between mb-2"
                >
                  <h4 className="font-medium text-gray-900 flex items-center">
                    <ExclamationTriangleIcon className="h-4 w-4 mr-2 text-yellow-600" />
                    Areas of Concern
                  </h4>
                  {expandedSections.weaknesses ? (
                    <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                  ) : (
                    <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                  )}
                </button>
                
                <AnimatePresence>
                  {expandedSections.weaknesses && (
                    <motion.ul
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="space-y-2 overflow-hidden"
                    >
                      {analysis.weaknesses.map((weakness, index) => (
                        <motion.li
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start text-sm"
                        >
                          <ExclamationTriangleIcon className="h-4 w-4 text-yellow-500 mr-2 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700">{weakness}</span>
                        </motion.li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* Compliance Flags */}
        {analysis.complianceFlags && analysis.complianceFlags.length > 0 && (
          <div className="mb-6">
            <button
              onClick={() => toggleSection('compliance')}
              className="w-full flex items-center justify-between mb-2"
            >
              <h4 className="font-medium text-gray-900 flex items-center">
                <ShieldCheckIcon className="h-4 w-4 mr-2 text-gray-500" />
                Compliance Alerts
                <span className="ml-2 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                  {analysis.complianceFlags.length}
                </span>
              </h4>
              {expandedSections.compliance ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-400" />
              )}
            </button>
            
            <AnimatePresence>
              {expandedSections.compliance && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-2 overflow-hidden"
                >
                  {analysis.complianceFlags.map((flag, index) => {
                    const severityStyle = getSeverityStyle(flag.severity);
                    const SeverityIcon = severityStyle.icon;
                    
                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`p-3 rounded-lg ${severityStyle.bg}`}
                      >
                        <div className="flex items-start">
                          <SeverityIcon className={`h-4 w-4 mr-2 mt-0.5 ${severityStyle.text}`} />
                          <div className="flex-1">
                            <p className={`text-sm font-medium ${severityStyle.text}`}>
                              {flag.item || 'Compliance Issue'}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {flag.issue}
                            </p>
                            {flag.recommendation && (
                              <p className="text-xs text-gray-500 mt-2">
                                <LightBulbIcon className="h-3 w-3 inline mr-1" />
                                {flag.recommendation}
                              </p>
                            )}
                          </div>
                          {flag.severity && (
                            <span className={`text-xs px-2 py-0.5 rounded-full ${severityStyle.bg} ${severityStyle.text} font-medium`}>
                              {flag.severity}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Financial Analysis */}
        {analysis.financialAnalysis && !compact && (
          <div className="mb-6">
            <button
              onClick={() => toggleSection('financial')}
              className="w-full flex items-center justify-between mb-2"
            >
              <h4 className="font-medium text-gray-900 flex items-center">
                <CurrencyDollarIcon className="h-4 w-4 mr-2 text-gray-500" />
                Financial Analysis
              </h4>
              {expandedSections.financial ? (
                <ChevronUpIcon className="h-4 w-4 text-gray-400" />
              ) : (
                <ChevronDownIcon className="h-4 w-4 text-gray-400" />
              )}
            </button>
            
            <AnimatePresence>
              {expandedSections.financial && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-gray-50 rounded-lg p-4">
                    {analysis.financialAnalysis.priceCompetitiveness !== undefined && (
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-600">Price Competitiveness</span>
                          <span className="text-sm font-medium">
                            {analysis.financialAnalysis.priceCompetitiveness}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${analysis.financialAnalysis.priceCompetitiveness}%` }}
                          />
                        </div>
                      </div>
                    )}
                    
                    {analysis.financialAnalysis.marketComparison && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">vs Market Average</span>
                        <span className={`text-sm font-medium flex items-center ${
                          analysis.financialAnalysis.marketComparison === 'BELOW_AVERAGE' ? 'text-green-600' :
                          analysis.financialAnalysis.marketComparison === 'ABOVE_AVERAGE' ? 'text-red-600' :
                          'text-yellow-600'
                        }`}>
                          {analysis.financialAnalysis.marketComparison === 'BELOW_AVERAGE' && (
                            <ArrowTrendingDownIcon className="h-4 w-4 mr-1" />
                          )}
                          {analysis.financialAnalysis.marketComparison === 'ABOVE_AVERAGE' && (
                            <ArrowTrendingUpIcon className="h-4 w-4 mr-1" />
                          )}
                          {analysis.financialAnalysis.marketComparison === 'AVERAGE' && (
                            <MinusIcon className="h-4 w-4 mr-1" />
                          )}
                          {analysis.financialAnalysis.marketComparison.replace(/_/g, ' ')}
                        </span>
                      </div>
                    )}
                    
                    {analysis.financialAnalysis.tco && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs text-gray-500 mb-1">Total Cost of Ownership (5 Year)</p>
                        <p className="text-lg font-semibold text-gray-900">
                          ${analysis.financialAnalysis.tco.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Equivalency Analysis */}
        {analysis.equivalencyAnalysis && analysis.equivalencyAnalysis.length > 0 && !compact && (
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 mb-2 flex items-center">
              <MagnifyingGlassIcon className="h-4 w-4 mr-2 text-gray-500" />
              Equivalency Analysis
            </h4>
            
            <div className="space-y-3">
              {analysis.equivalencyAnalysis.map((item, index) => (
                <div key={index} className="border rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">{item.tenderItem}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      item.matchPercentage >= 90 ? 'bg-green-100 text-green-800' :
                      item.matchPercentage >= 70 ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {item.matchPercentage}% Match
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-2">
                    Offered: {item.bidderItem}
                  </p>
                  {item.notes && (
                    <p className="text-xs text-gray-500">{item.notes}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Detailed Analysis Toggle */}
        {analysis.detailedAnalysis && (
          <div className="mt-4">
            <button
              onClick={() => setShowDetailedAnalysis(!showDetailedAnalysis)}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
            >
              {showDetailedAnalysis ? (
                <>
                  <ChevronUpIcon className="h-4 w-4 mr-1" />
                  Hide Detailed Analysis
                </>
              ) : (
                <>
                  <ChevronDownIcon className="h-4 w-4 mr-1" />
                  Show Detailed Analysis
                </>
              )}
            </button>
            
            <AnimatePresence>
              {showDetailedAnalysis && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mt-4 p-4 bg-gray-50 rounded-lg overflow-hidden"
                >
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono">
                    {JSON.stringify(analysis.detailedAnalysis, null, 2)}
                  </pre>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Action Buttons */}
        {showActions && onAction && (
          <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-end space-x-3">
            {analysis.suggestedActions?.map((action, index) => (
              <button
                key={index}
                onClick={() => onAction(action)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {action.label}
              </button>
            ))}
            
            <button
              onClick={() => onAction({ type: 'VIEW_FULL_REPORT' })}
              className="px-4 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all"
            >
              Generate Full Report
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Specialized AI Insight Widget for Dashboard
export const AIInsightWidget = ({ insights, className = '' }) => {
  if (!insights) return null;

  return (
    <div className={`bg-white rounded-xl shadow-sm p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center">
          <SparklesSolid className="h-5 w-5 text-blue-600 mr-2" />
          AI Insights
        </h3>
        <span className="text-xs text-gray-500">Real-time analysis</span>
      </div>
      
      <div className="space-y-4">
        {insights.topFindings?.map((finding, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="flex items-start p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg"
          >
            <LightBulbIcon className="h-5 w-5 text-yellow-500 mr-3 flex-shrink-0" />
            <div>
              <p className="text-sm text-gray-800">{finding.message}</p>
              {finding.action && (
                <button className="text-xs text-blue-600 hover:text-blue-700 mt-1">
                  {finding.action} →
                </button>
              )}
            </div>
          </motion.div>
        ))}
        
        {insights.pendingActions && insights.pendingActions.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-medium text-gray-500 mb-2">Recommended Actions</p>
            {insights.pendingActions.map((action, index) => (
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
    </div>
  );
};

// Compact AI Analysis Badge for quick display
export const AIAnalysisBadge = ({ analysis, onClick }) => {
  if (!analysis) return null;
  
  const riskStyle = {
    LOW: 'bg-green-100 text-green-800 border-green-300',
    MEDIUM: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    HIGH: 'bg-red-100 text-red-800 border-red-300'
  }[analysis.riskLevel] || 'bg-gray-100 text-gray-800 border-gray-300';

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`inline-flex items-center px-3 py-1.5 rounded-full border ${riskStyle} transition-all cursor-pointer`}
    >
      <SparklesIcon className="h-3.5 w-3.5 mr-1.5" />
      <span className="text-xs font-medium">
        AI Score: {analysis.overallScore || 'N/A'}%
      </span>
    </motion.button>
  );
};

export default AIAnalysisCard;