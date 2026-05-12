import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  SparklesIcon,
  BeakerIcon,
  HeartIcon,
  BuildingOfficeIcon,
  DocumentTextIcon 
} from '@heroicons/react/24/outline';

const LoadingOverlay = ({ 
  visible = false, 
  message = 'Loading...',
  subMessage = 'Please wait while we process your request',
  type = 'default', // default, medical, procurement, ai, pulse
  transparent = false,
  blur = true,
  fullscreen = true,
  spinnerSize = 'lg',
  showProgress = false,
  progress = 0,
  onCancel,
  cancelText = 'Cancel'
}) => {
  
  // Spinner size variants
  const spinnerSizes = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-20 w-20'
  };

  // Get icon based on type
  const getTypeIcon = () => {
    const iconProps = {
      className: `${spinnerSizes[spinnerSize]} text-blue-600`
    };

    switch (type) {
      case 'medical':
        return <HeartIcon {...iconProps} />;
      case 'procurement':
        return <BuildingOfficeIcon {...iconProps} />;
      case 'ai':
        return <SparklesIcon {...iconProps} />;
      case 'pulse':
        return <BeakerIcon {...iconProps} />;
      default:
        return null;
    }
  };

  // Loading animation variants
  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 }
  };

  const contentVariants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: { 
      scale: 1, 
      opacity: 1,
      transition: { 
        type: 'spring',
        damping: 20,
        stiffness: 300
      }
    },
    exit: { 
      scale: 0.8, 
      opacity: 0,
      transition: { duration: 0.2 }
    }
  };

  // Spinner component
  const Spinner = () => {
    if (type === 'pulse') {
      return (
        <div className="relative">
          <motion.div
            className={`${spinnerSizes[spinnerSize]} bg-blue-500 rounded-full opacity-20`}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.2, 0.1, 0.2]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
          <motion.div
            className="absolute inset-0 bg-blue-600 rounded-full"
            animate={{
              scale: [1, 0.8, 1]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
        </div>
      );
    }

    if (type === 'ai') {
      return (
        <div className="relative">
          <motion.div
            className={`${spinnerSizes[spinnerSize]} bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg`}
            animate={{
              rotate: 360
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'linear'
            }}
          >
            <SparklesIcon className="h-full w-full text-white p-2" />
          </motion.div>
          <motion.div
            className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-purple-500 rounded-xl opacity-30 blur-xl"
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
          />
        </div>
      );
    }

    // Default spinner
    return (
      <div className="relative">
        <svg
          className={`${spinnerSizes[spinnerSize]} animate-spin`}
          viewBox="0 0 50 50"
        >
          <circle
            className="text-gray-200"
            cx="25"
            cy="25"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
          />
          <circle
            className="text-blue-600"
            cx="25"
            cy="25"
            r="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="80, 120"
          />
        </svg>
        
        {type === 'medical' && (
          <HeartIcon className={`absolute inset-0 m-auto ${spinnerSizes[spinnerSize] === 'h-8 w-8' ? 'h-4 w-4' : 'h-6 w-6'} text-red-500`} />
        )}
        {type === 'procurement' && (
          <BuildingOfficeIcon className={`absolute inset-0 m-auto ${spinnerSizes[spinnerSize] === 'h-8 w-8' ? 'h-4 w-4' : 'h-6 w-6'} text-blue-600`} />
        )}
      </div>
    );
  };

  // Progress bar
  const ProgressBar = () => (
    <div className="w-64 mt-4">
      <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
        <span>Progress</span>
        <span>{Math.round(progress)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <motion.div
          className="bg-gradient-to-r from-blue-500 to-purple-600 h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>
    </div>
  );

  // Loading dots animation
  const LoadingDots = () => (
    <div className="flex items-center space-x-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-blue-600 rounded-full"
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.5, 1, 0.5]
          }}
          transition={{
            duration: 1,
            repeat: Infinity,
            delay: i * 0.2
          }}
        />
      ))}
    </div>
  );

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="hidden"
          className={`
            ${fullscreen ? 'fixed inset-0' : 'absolute inset-0'}
            flex items-center justify-center
            ${transparent ? '' : 'bg-white/90'}
            ${blur ? 'backdrop-blur-sm' : ''}
            z-50
          `}
        >
          <motion.div
            variants={contentVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col items-center justify-center p-8"
          >
            {/* Icon/Spinner */}
            {getTypeIcon() || <Spinner />}
            
            {/* Message */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 text-center"
            >
              <p className="text-lg font-semibold text-gray-900">
                {message}
              </p>
              {subMessage && (
                <p className="text-sm text-gray-500 mt-1">
                  {subMessage}
                </p>
              )}
            </motion.div>

            {/* Loading Dots */}
            {!showProgress && (
              <div className="mt-3">
                <LoadingDots />
              </div>
            )}

            {/* Progress Bar */}
            {showProgress && <ProgressBar />}

            {/* Cancel Button */}
            {onCancel && (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                onClick={onCancel}
                className="mt-6 px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                {cancelText}
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Specialized loading overlays for specific use cases
export const AILoadingOverlay = ({ visible, message = 'AI Analysis in Progress', ...props }) => {
  const aiMessages = [
    'Analyzing bid documents...',
    'Checking compliance requirements...',
    'Evaluating pricing data...',
    'Generating insights...',
    'Preparing recommendations...'
  ];

  const [currentMessage, setCurrentMessage] = React.useState(aiMessages[0]);
  const [messageIndex, setMessageIndex] = React.useState(0);

  React.useEffect(() => {
    if (!visible) return;

    const interval = setInterval(() => {
      setMessageIndex((prev) => {
        const next = (prev + 1) % aiMessages.length;
        setCurrentMessage(aiMessages[next]);
        return next;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [visible]);

  return (
    <LoadingOverlay
      visible={visible}
      message={message}
      subMessage={currentMessage}
      type="ai"
      {...props}
    />
  );
};

export const MedicalLoadingOverlay = ({ visible, message = 'Processing Medical Data', ...props }) => {
  return (
    <LoadingOverlay
      visible={visible}
      message={message}
      subMessage="Ensuring HIPAA compliance and data security"
      type="medical"
      {...props}
    />
  );
};

export const ProcurementLoadingOverlay = ({ visible, message = 'Processing Procurement', ...props }) => {
  return (
    <LoadingOverlay
      visible={visible}
      message={message}
      subMessage="Validating procurement regulations"
      type="procurement"
      {...props}
    />
  );
};

export const BidSubmissionOverlay = ({ visible, fileName, progress, ...props }) => {
  return (
    <LoadingOverlay
      visible={visible}
      message="Uploading Bid Documents"
      subMessage={fileName ? `Uploading: ${fileName}` : 'Preparing files for upload...'}
      showProgress={true}
      progress={progress}
      type="pulse"
      {...props}
    />
  );
};

export const EvaluationOverlay = ({ visible, currentStep, totalSteps, ...props }) => {
  const progress = totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0;
  
  return (
    <LoadingOverlay
      visible={visible}
      message="Evaluating Bids"
      subMessage={`Step ${currentStep} of ${totalSteps}: Processing evaluation criteria`}
      showProgress={true}
      progress={progress}
      {...props}
    />
  );
};

// Compact inline loader for smaller components
export const InlineLoader = ({ size = 'md', color = 'blue', className = '' }) => {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  };

  const colorClasses = {
    blue: 'border-blue-600',
    gray: 'border-gray-600',
    white: 'border-white',
    green: 'border-green-600',
    red: 'border-red-600'
  };

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      <div
        className={`
          ${sizeClasses[size]}
          border-2 border-gray-200
          border-t-2 ${colorClasses[color]}
          rounded-full animate-spin
        `}
      />
    </div>
  );
};

// Skeleton loader for content placeholders
export const SkeletonLoader = ({ 
  type = 'text', 
  count = 1, 
  className = '',
  animated = true 
}) => {
  const baseClass = `bg-gray-200 rounded ${animated ? 'animate-pulse' : ''} ${className}`;

  if (type === 'text') {
    return (
      <div className="space-y-2">
        {[...Array(count)].map((_, i) => (
          <div key={i} className={`h-4 ${baseClass}`} style={{ width: `${85 + Math.random() * 15}%` }} />
        ))}
      </div>
    );
  }

  if (type === 'title') {
    return <div className={`h-8 w-3/4 ${baseClass}`} />;
  }

  if (type === 'avatar') {
    return <div className={`h-12 w-12 rounded-full ${baseClass}`} />;
  }

  if (type === 'card') {
    return (
      <div className={`p-4 border border-gray-200 rounded-lg ${animated ? 'animate-pulse' : ''}`}>
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
        <div className="space-y-2">
          <div className="h-3 bg-gray-200 rounded" />
          <div className="h-3 bg-gray-200 rounded w-5/6" />
          <div className="h-3 bg-gray-200 rounded w-4/6" />
        </div>
      </div>
    );
  }

  if (type === 'table-row') {
    return (
      <div className={`flex items-center space-x-4 py-3 ${animated ? 'animate-pulse' : ''}`}>
        <div className="h-4 bg-gray-200 rounded w-1/4" />
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-4 bg-gray-200 rounded w-1/4" />
        <div className="h-4 bg-gray-200 rounded w-1/6" />
      </div>
    );
  }

  return null;
};

// Page loader with hospital theme
export const PageLoader = ({ message = 'Loading Hospital Procurement System' }) => {
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center z-50">
      <div className="text-center">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 360]
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut'
          }}
          className="mb-8"
        >
          <div className="relative">
            <BuildingOfficeIcon className="h-20 w-20 text-blue-600" />
            <motion.div
              className="absolute -top-2 -right-2"
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{
                duration: 2,
                repeat: Infinity
              }}
            >
              <HeartIcon className="h-8 w-8 text-red-500" />
            </motion.div>
          </div>
        </motion.div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {message}
        </h1>
        
        <div className="flex items-center justify-center space-x-2">
          <InlineLoader size="md" color="blue" />
          <span className="text-gray-500">Please wait...</span>
        </div>
      </div>
    </div>
  );
};

// Usage example component
export const LoadingOverlayExample = () => {
  const [showOverlay, setShowOverlay] = React.useState(false);
  const [progress, setProgress] = React.useState(0);

  React.useEffect(() => {
    if (showOverlay) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => setShowOverlay(false), 500);
            return 100;
          }
          return prev + 10;
        });
      }, 500);
      return () => clearInterval(interval);
    }
  }, [showOverlay]);

  return (
    <div className="p-8 space-y-4">
      <button
        onClick={() => setShowOverlay(true)}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg"
      >
        Show Loading Overlay
      </button>

      <LoadingOverlay
        visible={showOverlay}
        message="Processing Request"
        subMessage="This may take a few moments"
        showProgress={true}
        progress={progress}
        onCancel={() => setShowOverlay(false)}
      />

      {/* Inline loader example */}
      <div className="flex items-center space-x-2">
        <InlineLoader size="sm" />
        <span>Loading data...</span>
      </div>

      {/* Skeleton examples */}
      <div className="space-y-4">
        <SkeletonLoader type="title" />
        <SkeletonLoader type="text" count={3} />
        <div className="grid grid-cols-3 gap-4">
          <SkeletonLoader type="card" />
          <SkeletonLoader type="card" />
          <SkeletonLoader type="card" />
        </div>
      </div>
    </div>
  );
};

export default LoadingOverlay;