import React from 'react';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon,
  InboxIcon,
  MagnifyingGlassIcon,
  FolderOpenIcon,
  ArchiveBoxIcon,
  UserGroupIcon,
  ChartBarIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';

const EmptyState = ({
  title = 'No data found',
  description = 'There are no items to display at this time.',
  icon = 'document',
  action,
  secondaryAction,
  size = 'md',
  variant = 'default',
  className = ''
}) => {
  const icons = {
    document: DocumentTextIcon,
    inbox: InboxIcon,
    search: MagnifyingGlassIcon,
    folder: FolderOpenIcon,
    archive: ArchiveBoxIcon,
    users: UserGroupIcon,
    chart: ChartBarIcon,
    files: DocumentDuplicateIcon,
    warning: ExclamationTriangleIcon
  };

  const Icon = icons[icon] || icons.document;

  const sizeClasses = {
    sm: {
      container: 'p-6',
      icon: 'h-12 w-12',
      title: 'text-base',
      description: 'text-xs'
    },
    md: {
      container: 'p-12',
      icon: 'h-16 w-16',
      title: 'text-lg',
      description: 'text-sm'
    },
    lg: {
      container: 'p-16',
      icon: 'h-20 w-20',
      title: 'text-xl',
      description: 'text-base'
    }
  };

  const variantClasses = {
    default: 'bg-white',
    subtle: 'bg-gray-50',
    bordered: 'bg-white border-2 border-dashed border-gray-300',
    transparent: 'bg-transparent'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`
        rounded-xl text-center
        ${sizeClasses[size].container}
        ${variantClasses[variant]}
        ${className}
      `}
    >
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 15 }}
        className="flex justify-center mb-4"
      >
        <div className="p-4 bg-gray-100 rounded-full">
          <Icon className={`${sizeClasses[size].icon} text-gray-400`} />
        </div>
      </motion.div>

      <h3 className={`font-semibold text-gray-900 mb-2 ${sizeClasses[size].title}`}>
        {title}
      </h3>
      
      <p className={`text-gray-500 mb-6 max-w-md mx-auto ${sizeClasses[size].description}`}>
        {description}
      </p>

      {(action || secondaryAction) && (
        <div className="flex items-center justify-center space-x-3">
          {action && (
            <button
              onClick={action.onClick}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              {action.label}
            </button>
          )}
          {secondaryAction && (
            <button
              onClick={secondaryAction.onClick}
              className="px-4 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              {secondaryAction.label}
            </button>
          )}
        </div>
      )}

      {/* Optional illustration/animation */}
      <motion.div
        className="mt-6 flex justify-center space-x-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            className="w-2 h-2 bg-gray-300 rounded-full"
            animate={{
              y: [0, -10, 0],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              delay: i * 0.2
            }}
          />
        ))}
      </motion.div>
    </motion.div>
  );
};

// Specialized empty states
export const NoTendersEmptyState = ({ onCreateTender }) => (
  <EmptyState
    title="No Tenders Found"
    description="You haven't created any procurement tenders yet. Get started by creating your first tender."
    icon="document"
    action={onCreateTender ? {
      label: 'Create Tender',
      onClick: onCreateTender
    } : undefined}
  />
);

export const NoBidsEmptyState = ({ tenderStatus }) => (
  <EmptyState
    title="No Bids Received"
    description={
      tenderStatus === 'PUBLISHED'
        ? 'This tender is open for bidding. Bids will appear here once submitted.'
        : 'No bids have been submitted for this tender yet.'
    }
    icon="inbox"
  />
);

export const NoSearchResultsEmptyState = ({ searchTerm, onClearSearch }) => (
  <EmptyState
    title="No Results Found"
    description={`No items match your search "${searchTerm}". Try adjusting your filters.`}
    icon="search"
    secondaryAction={onClearSearch ? {
      label: 'Clear Search',
      onClick: onClearSearch
    } : undefined}
  />
);

export const NoDocumentsEmptyState = ({ onUpload }) => (
  <EmptyState
    title="No Documents"
    description="Upload supporting documents for this tender."
    icon="files"
    action={onUpload ? {
      label: 'Upload Document',
      onClick: onUpload
    } : undefined}
  />
);

export default EmptyState;