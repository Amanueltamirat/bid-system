import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import {
  DocumentTextIcon, CalendarIcon, BuildingOfficeIcon,
  CheckCircleIcon, ClockIcon, XCircleIcon, TrophyIcon,
  PlayIcon, EyeIcon
} from '@heroicons/react/24/outline';

const TenderCard = ({ tender }) => {
  const getStatusBadge = (status) => {
    const badges = {
      DRAFT: { label: 'Draft', bg: 'bg-slate-100', text: 'text-slate-700', ring: 'ring-slate-500/20', icon: DocumentTextIcon },
      PUBLISHED: { label: 'Active', bg: 'bg-blue-50', text: 'text-blue-700', ring: 'ring-blue-500/20', icon: PlayIcon },
      UNDER_EVALUATION: { label: 'Evaluating', bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-500/20', icon: ClockIcon },
      AWARDED: { label: 'Awarded', bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-500/20', icon: TrophyIcon },
      COMPLETED: { label: 'Completed', bg: 'bg-purple-50', text: 'text-purple-700', ring: 'ring-purple-500/20', icon: CheckCircleIcon },
      CANCELLED: { label: 'Cancelled', bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-500/20', icon: XCircleIcon }
    };
    return badges[status] || badges.DRAFT;
  };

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

  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 12px 30px -10px rgba(0,0,0,0.08)' }}
      className="group relative bg-white rounded-2xl border border-slate-200/60 overflow-hidden hover:border-slate-300 transition-all duration-300 flex flex-col h-full shadow-[0_2px_15px_-3px_rgba(0,0,0,0.04)]"
    >
      <Link to={`/tenders/${tender._id}`} className="flex flex-col h-full flex-1">
        {/* Card Header */}
        <div className="p-4 md:p-6 pb-3 md:pb-4 flex-1">
          <div className="flex items-start justify-between mb-2 md:mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold ring-1 ring-inset ${statusBadge.bg} ${statusBadge.text} ${statusBadge.ring}`}>
                  <StatusIcon className="h-3.5 w-3.5 mr-1.5" />
                  {daysInfo?.text === 'Closed' ? 'Closed' : statusBadge.label}
                </span>
              </div>
              <h3 className="font-bold text-base md:text-lg text-slate-800 leading-tight line-clamp-2 group-hover:text-blue-600 transition-colors">
                {tender.title}
              </h3>
              <p className="text-[11px] md:text-xs font-mono text-slate-400 mt-1">
                {tender.tenderNumber}
              </p>
            </div>
          </div>

          {tender.description && (
            <p className="text-sm text-slate-500 line-clamp-2 mb-3 md:mb-4 leading-relaxed">
              {tender.description}
            </p>
          )}

          <div className="flex flex-wrap items-center text-xs font-medium text-slate-500">
            <BuildingOfficeIcon className="h-4 w-4 mr-1.5 text-slate-400 shrink-0" />
            <span className="truncate max-w-[120px] md:max-w-none">{tender.department}</span>
            <span className="mx-2 text-slate-300">•</span>
            <DocumentTextIcon className="h-4 w-4 mr-1.5 text-slate-400 shrink-0" />
            <span>{tender.items?.length || 0} items</span>
          </div>
        </div>

        {/* Card Footer Details */}
        <div className="px-4 md:px-6 py-4 bg-slate-50/50 border-t border-slate-100">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="text-[10px] md:text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Estimated Value</p>
              <p className="text-base md:text-lg font-bold text-slate-800">
                ${tender.totalEstimatedValue?.toLocaleString() || '0'}
              </p>
            </div>
            <div>
              <p className="text-[10px] md:text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                {isAwarded ? 'Award Value' : isDraft ? 'Status' : 'Bids Received'}
              </p>
              <p className={`text-base md:text-lg font-bold ${isAwarded ? 'text-emerald-600' : 'text-slate-800'}`}>
                {isAwarded ? (
                  <span>${tender.awardDetails?.totalAwardValue?.toLocaleString() || 'N/A'}</span>
                ) : isDraft ? (
                  <span className="text-slate-400">Draft</span>
                ) : (
                  tender.bidCount || 0
                )}
              </p>
            </div>
          </div>

          {/* Evaluation Progress Bar */}
          {tender.status === 'UNDER_EVALUATION' && (
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-500">Evaluation Progress</span>
                <span className="font-bold text-amber-600">{tender.evaluationProgress || 0}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${tender.evaluationProgress || 0}%` }}
                  className="bg-gradient-to-r from-amber-400 to-amber-500 h-1.5 rounded-full"
                />
              </div>
            </div>
          )}

          {/* Footer Info */}
          <div className="flex flex-wrap items-center justify-between pt-3 border-t border-slate-200/60 gap-2">
            {isActive && daysInfo && (
              <div className={`flex items-center text-[10px] md:text-xs font-semibold px-2 py-1 rounded-md ${daysInfo.urgent ? 'bg-orange-100 text-orange-700' : 'text-slate-500'}`}>
                <CalendarIcon className="h-3.5 w-3.5 mr-1.5" />
                <span>{daysInfo.text}</span>
              </div>
            )}
            {isDraft && (
              <span className="text-xs font-medium text-slate-500 flex items-center">
                <ClockIcon className="h-3.5 w-3.5 mr-1.5" /> Not published
              </span>
            )}
            {isAwarded && (
              <span className="text-[10px] md:text-xs font-semibold text-emerald-600 flex items-center bg-emerald-50 px-2 py-1 rounded-md ring-1 ring-emerald-500/20">
                <TrophyIcon className="h-3.5 w-3.5 mr-1.5" /> Awarded
              </span>
            )}
            {isCancelled && (
              <span className="text-[10px] md:text-xs font-semibold text-red-600 flex items-center bg-red-50 px-2 py-1 rounded-md ring-1 ring-red-500/20">
                <XCircleIcon className="h-3.5 w-3.5 mr-1.5" /> Cancelled
              </span>
            )}
            
            <div className="flex items-center space-x-2 ml-auto">
              {isAwarded && (
                <Link
                  to={`/tenders/${tender._id}/winners`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[10px] md:text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center bg-white border border-emerald-200 px-2.5 py-1.5 rounded-lg shadow-sm transition-colors"
                >
                  <EyeIcon className="h-3.5 w-3.5 mr-1" /> Winners
                </Link>
              )}
              {isActive && (
                <div className="text-[10px] md:text-xs font-semibold text-blue-600 flex items-center bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg shadow-sm group-hover:border-blue-300 group-hover:text-blue-700 transition-colors">
                  <EyeIcon className="h-3.5 w-3.5 mr-1" /> View
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default TenderCard;