import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpIcon, ArrowDownIcon, MinusIcon } from '@heroicons/react/24/solid';
import { InformationCircleIcon } from '@heroicons/react/24/outline';

const ReportCard = ({ 
  title, 
  value, 
  icon, 
  trend, 
  trendLabel = 'vs last period',
  subtitle,
  color = 'blue',
  size = 'md',
  onClick,
  loading = false,
  tooltip,
  format = 'default', // default, currency, percentage, number
  precision = 1,
  sparklineData,
  footer
}) => {
  
  // Color variants
  const colorVariants = {
    blue: {
      bg: 'bg-blue-50',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      border: 'border-blue-200',
      text: 'text-blue-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    green: {
      bg: 'bg-green-50',
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      border: 'border-green-200',
      text: 'text-green-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    red: {
      bg: 'bg-red-50',
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600',
      border: 'border-red-200',
      text: 'text-red-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    yellow: {
      bg: 'bg-yellow-50',
      iconBg: 'bg-yellow-100',
      iconColor: 'text-yellow-600',
      border: 'border-yellow-200',
      text: 'text-yellow-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    purple: {
      bg: 'bg-purple-50',
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
      border: 'border-purple-200',
      text: 'text-purple-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    indigo: {
      bg: 'bg-indigo-50',
      iconBg: 'bg-indigo-100',
      iconColor: 'text-indigo-600',
      border: 'border-indigo-200',
      text: 'text-indigo-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    orange: {
      bg: 'bg-orange-50',
      iconBg: 'bg-orange-100',
      iconColor: 'text-orange-600',
      border: 'border-orange-200',
      text: 'text-orange-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    },
    gray: {
      bg: 'bg-gray-50',
      iconBg: 'bg-gray-100',
      iconColor: 'text-gray-600',
      border: 'border-gray-200',
      text: 'text-gray-900',
      trend: {
        up: 'text-green-600',
        down: 'text-red-600',
        neutral: 'text-gray-600'
      }
    }
  };

  // Size variants
  const sizeVariants = {
    sm: {
      padding: 'p-3',
      iconSize: 'h-8 w-8',
      titleSize: 'text-xs',
      valueSize: 'text-lg',
      trendSize: 'text-xs'
    },
    md: {
      padding: 'p-4',
      iconSize: 'h-10 w-10',
      titleSize: 'text-sm',
      valueSize: 'text-2xl',
      trendSize: 'text-xs'
    },
    lg: {
      padding: 'p-6',
      iconSize: 'h-12 w-12',
      titleSize: 'text-base',
      valueSize: 'text-3xl',
      trendSize: 'text-sm'
    }
  };

  // Format value based on type
  const formatValue = (val) => {
    if (val === undefined || val === null) return '-';
    
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(val);
      case 'percentage':
        return `${val.toFixed(precision)}%`;
      case 'number':
        return new Intl.NumberFormat('en-US').format(val);
      case 'decimal':
        return val.toFixed(precision);
      default:
        return String(val);
    }
  };

  // Get trend indicator
  const getTrendIndicator = () => {
    if (trend === undefined || trend === null) return null;
    
    const trendValue = parseFloat(trend);
    const isPositive = trendValue > 0;
    const isNegative = trendValue < 0;
    const isNeutral = trendValue === 0;
    
    return (
      <div className={`flex items-center ${sizeVariants[size].trendSize}`}>
        {isPositive && <ArrowUpIcon className={`h-3 w-3 mr-0.5 ${colorVariants[color].trend.up}`} />}
        {isNegative && <ArrowDownIcon className={`h-3 w-3 mr-0.5 ${colorVariants[color].trend.down}`} />}
        {isNeutral && <MinusIcon className={`h-3 w-3 mr-0.5 ${colorVariants[color].trend.neutral}`} />}
        <span className={`
          ${isPositive ? colorVariants[color].trend.up : ''}
          ${isNegative ? colorVariants[color].trend.down : ''}
          ${isNeutral ? colorVariants[color].trend.neutral : ''}
          font-medium
        `}>
          {Math.abs(trendValue).toFixed(precision)}%
        </span>
        {trendLabel && (
          <span className="text-gray-500 ml-1">{trendLabel}</span>
        )}
      </div>
    );
  };

  // Simple sparkline component
  const Sparkline = ({ data, color }) => {
    if (!data || data.length < 2) return null;
    
    const max = Math.max(...data);
    const min = Math.min(...data);
    const range = max - min;
    
    const points = data.map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = range === 0 ? 50 : ((value - min) / range) * 100;
      return `${x},${100 - y}`;
    }).join(' ');
    
    const lastValue = data[data.length - 1];
    const firstValue = data[0];
    const isUp = lastValue >= firstValue;
    
    return (
      <div className="w-full h-12 mt-2">
        <svg width="100%" height="100%" preserveAspectRatio="none">
          <polyline
            points={points}
            fill="none"
            stroke={isUp ? '#10b981' : '#ef4444'}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {data.map((value, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = range === 0 ? 50 : ((value - min) / range) * 100;
            return (
              <circle
                key={index}
                cx={`${x}%`}
                cy={`${100 - y}%`}
                r="2"
                fill={isUp ? '#10b981' : '#ef4444'}
              />
            );
          })}
        </svg>
      </div>
    );
  };

  // Loading skeleton
  if (loading) {
    return (
      <div className={`bg-white rounded-xl shadow-sm border border-gray-100 ${sizeVariants[size].padding}`}>
        <div className="flex items-center justify-between mb-3">
          <div className={`rounded-lg bg-gray-200 ${sizeVariants[size].iconSize} animate-pulse`} />
          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
          <div className={`h-8 w-32 bg-gray-200 rounded animate-pulse ${sizeVariants[size].valueSize}`} />
          <div className="h-3 w-20 bg-gray-200 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={onClick ? { y: -2, boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' } : {}}
      onClick={onClick}
      className={`
        bg-white rounded-xl shadow-sm border border-gray-100 
        transition-all duration-200
        ${onClick ? 'cursor-pointer' : ''}
        ${sizeVariants[size].padding}
      `}
    >
      {/* Header with Icon and Tooltip */}
      <div className="flex items-center justify-between mb-3">
        <div className={`rounded-lg ${colorVariants[color].iconBg} ${sizeVariants[size].iconSize} flex items-center justify-center`}>
          {icon ? (
            React.cloneElement(icon, { 
              className: `${sizeVariants[size].iconSize === 'h-8 w-8' ? 'h-4 w-4' : 'h-5 w-5'} ${colorVariants[color].iconColor}`
            })
          ) : (
            <div className={`${sizeVariants[size].iconSize === 'h-8 w-8' ? 'h-4 w-4' : 'h-5 w-5'} ${colorVariants[color].iconColor}`}>
              ●
            </div>
          )}
        </div>
        
        {tooltip && (
          <div className="relative group">
            <InformationCircleIcon className="h-4 w-4 text-gray-400 cursor-help" />
            <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-50">
              <div className="bg-gray-900 text-white text-xs rounded-lg py-1 px-2 whitespace-nowrap">
                {tooltip}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Title */}
      <p className={`${sizeVariants[size].titleSize} text-gray-500 font-medium mb-1`}>
        {title}
      </p>

      {/* Main Value */}
      <div className={`${sizeVariants[size].valueSize} font-bold text-gray-900 mb-2`}>
        {formatValue(value)}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <p className="text-xs text-gray-500 mb-2">{subtitle}</p>
      )}

      {/* Trend Indicator */}
      {getTrendIndicator()}

      {/* Sparkline Chart */}
      {sparklineData && sparklineData.length > 0 && (
        <Sparkline data={sparklineData} color={color} />
      )}

      {/* Footer */}
      {footer && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          {footer}
        </div>
      )}
    </motion.div>
  );
};

// Specialized report card variants
export const SavingsCard = ({ savings, budget, percentage, ...props }) => {
  return (
    <ReportCard
      {...props}
      value={savings}
      format="currency"
      subtitle={`Budget: ${new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
      }).format(budget)}`}
      footer={
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">Savings Rate</span>
          <span className={`text-sm font-semibold ${percentage > 20 ? 'text-green-600' : 'text-yellow-600'}`}>
            {percentage.toFixed(1)}%
          </span>
        </div>
      }
    />
  );
};

export const ComplianceCard = ({ score, issues, criticalIssues, ...props }) => {
  const getComplianceColor = (score) => {
    if (score >= 90) return 'green';
    if (score >= 70) return 'blue';
    if (score >= 50) return 'yellow';
    return 'red';
  };

  return (
    <ReportCard
      {...props}
      value={score}
      format="percentage"
      color={getComplianceColor(score)}
      subtitle={`${issues} issues (${criticalIssues} critical)`}
      footer={
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className={`h-2 rounded-full ${
              score >= 90 ? 'bg-green-500' :
              score >= 70 ? 'bg-blue-500' :
              score >= 50 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
      }
    />
  );
};

export const TimelineCard = ({ days, completed, total, ...props }) => {
  const progress = total > 0 ? (completed / total) * 100 : 0;
  
  return (
    <ReportCard
      {...props}
      value={days}
      subtitle={`${completed}/${total} tasks completed`}
      footer={
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">Progress</span>
            <span className="font-medium">{progress.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-blue-600 h-1.5 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      }
    />
  );
};

export const PerformanceCard = ({ score, benchmarks = [], ...props }) => {
  const getPerformanceColor = (score) => {
    if (score >= 85) return 'green';
    if (score >= 70) return 'blue';
    if (score >= 50) return 'yellow';
    return 'red';
  };

  return (
    <ReportCard
      {...props}
      value={score}
      format="percentage"
      color={getPerformanceColor(score)}
      footer={
        <div className="space-y-2">
          {benchmarks.map((benchmark, index) => (
            <div key={index} className="flex items-center justify-between text-xs">
              <span className="text-gray-500">{benchmark.label}</span>
              <div className="flex items-center space-x-2">
                <span className="font-medium">{benchmark.value}%</span>
                <span className={`${
                  benchmark.value >= benchmark.target ? 'text-green-600' : 'text-yellow-600'
                }`}>
                  / {benchmark.target}%
                </span>
              </div>
            </div>
          ))}
        </div>
      }
    />
  );
};

export const TrendCard = ({ current, previous, period, ...props }) => {
  const trend = previous > 0 ? ((current - previous) / previous) * 100 : 0;
  
  return (
    <ReportCard
      {...props}
      value={current}
      trend={trend}
      trendLabel={`vs ${period}`}
      subtitle={`Previous: ${new Intl.NumberFormat('en-US').format(previous)}`}
    />
  );
};

// Example usage component
export const ReportCardExample = () => {
  const exampleData = {
    savings: 125000,
    budget: 1000000,
    percentage: 12.5,
    compliance: 85,
    issues: 3,
    criticalIssues: 1,
    timeline: 15,
    completed: 8,
    total: 12,
    performance: 78,
    benchmarks: [
      { label: 'Quality', value: 85, target: 90 },
      { label: 'Delivery', value: 92, target: 85 },
      { label: 'Cost', value: 72, target: 80 }
    ],
    sparklineData: [65, 70, 68, 75, 72, 80, 78, 85, 82, 88]
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-6">
      <SavingsCard
        title="Cost Savings"
        savings={exampleData.savings}
        budget={exampleData.budget}
        percentage={exampleData.percentage}
        icon={<CurrencyDollarIcon />}
        sparklineData={exampleData.sparklineData}
      />
      
      <ComplianceCard
        title="Compliance Score"
        score={exampleData.compliance}
        issues={exampleData.issues}
        criticalIssues={exampleData.criticalIssues}
        icon={<ShieldCheckIcon />}
        tooltip="Overall regulatory compliance score"
      />
      
      <TimelineCard
        title="Project Timeline"
        days={exampleData.timeline}
        completed={exampleData.completed}
        total={exampleData.total}
        icon={<ClockIcon />}
        trend={-5}
        trendLabel="vs estimate"
      />
      
      <PerformanceCard
        title="Performance Score"
        score={exampleData.performance}
        benchmarks={exampleData.benchmarks}
        icon={<ChartBarIcon />}
        color="purple"
      />
    </div>
  );
};

// Import icons for the example
import { 
  CurrencyDollarIcon, 
  ShieldCheckIcon, 
  ClockIcon, 
  ChartBarIcon 
} from '@heroicons/react/24/outline';

export default ReportCard;