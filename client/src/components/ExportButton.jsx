import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentArrowDownIcon,
  DocumentTextIcon,
  TableCellsIcon,
  PhotoIcon,
  XMarkIcon,
  CheckCircleIcon,
  ArrowPathIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';

const ExportButton = ({
  onExport,
  formats = ['pdf', 'excel', 'csv'],
  isLoading = false,
  disabled = false,
  label = 'Export',
  showLabel = true,
  size = 'md',
  variant = 'primary',
  className = '',
  successMessage = 'Export completed successfully',
  errorMessage = 'Export failed',
  menuPosition = 'bottom-right'
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [exportStatus, setExportStatus] = useState(null); // null, 'loading', 'success', 'error'
  const [selectedFormat, setSelectedFormat] = useState(null);
  const menuRef = useRef(null);
  const buttonRef = useRef(null);

  // Format configurations
  const formatConfig = {
    pdf: {
      label: 'PDF Document',
      icon: DocumentTextIcon,
      color: 'text-red-600',
      bg: 'bg-red-50',
      extension: '.pdf',
      description: 'Best for printing and sharing'
    },
    excel: {
      label: 'Excel Spreadsheet',
      icon: TableCellsIcon,
      color: 'text-green-600',
      bg: 'bg-green-50',
      extension: '.xlsx',
      description: 'Editable spreadsheet format'
    },
    csv: {
      label: 'CSV File',
      icon: TableCellsIcon,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      extension: '.csv',
      description: 'Comma-separated values'
    },
    image: {
      label: 'PNG Image',
      icon: PhotoIcon,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      extension: '.png',
      description: 'High-quality image'
    },
    json: {
      label: 'JSON Data',
      icon: DocumentTextIcon,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      extension: '.json',
      description: 'Raw data format'
    }
  };

  // Size variants
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };

  // Variant classes
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 border border-blue-600',
    secondary: 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300',
    outline: 'bg-transparent text-gray-700 hover:bg-gray-50 border border-gray-300',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100'
  };

  // Menu position classes
  const menuPositionClasses = {
    'bottom-right': 'top-full right-0 mt-2',
    'bottom-left': 'top-full left-0 mt-2',
    'top-right': 'bottom-full right-0 mb-2',
    'top-left': 'bottom-full left-0 mb-2'
  };

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current && 
        !menuRef.current.contains(event.target) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle export
  const handleExport = async (format) => {
    setSelectedFormat(format);
    setExportStatus('loading');
    setIsOpen(false);

    try {
      await onExport(format);
      setExportStatus('success');
      
      // Show success message
      if (successMessage) {
        console.log(successMessage);
      }

      // Reset after delay
      setTimeout(() => {
        setExportStatus(null);
        setSelectedFormat(null);
      }, 2000);
    } catch (error) {
      setExportStatus('error');
      console.error(errorMessage, error);

      // Reset after delay
      setTimeout(() => {
        setExportStatus(null);
        setSelectedFormat(null);
      }, 3000);
    }
  };

  // Get button content based on status
  const getButtonContent = () => {
    if (exportStatus === 'loading') {
      return (
        <>
          <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
          <span>Exporting {formatConfig[selectedFormat]?.label}...</span>
        </>
      );
    }

    if (exportStatus === 'success') {
      return (
        <>
          <CheckCircleIcon className="h-4 w-4 mr-2 text-green-500" />
          <span>Exported Successfully</span>
        </>
      );
    }

    if (exportStatus === 'error') {
      return (
        <>
          <XMarkIcon className="h-4 w-4 mr-2 text-red-500" />
          <span>Export Failed</span>
        </>
      );
    }

    return (
      <>
        <DocumentArrowDownIcon className={`h-4 w-4 ${showLabel ? 'mr-2' : ''}`} />
        {showLabel && <span>{label}</span>}
        {formats.length > 1 && showLabel && (
          <ChevronDownIcon className="h-4 w-4 ml-2" />
        )}
      </>
    );
  };

  return (
    <div className="relative inline-block">
      {/* Main Button */}
      <button
        ref={buttonRef}
        onClick={() => {
          if (formats.length === 1) {
            handleExport(formats[0]);
          } else if (!disabled && exportStatus === null) {
            setIsOpen(!isOpen);
          }
        }}
        disabled={disabled || exportStatus === 'loading'}
        className={`
          inline-flex items-center justify-center
          rounded-lg font-medium
          transition-all duration-200
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          disabled:opacity-50 disabled:cursor-not-allowed
          ${sizeClasses[size]}
          ${variantClasses[variant]}
          ${className}
        `}
      >
        {getButtonContent()}
      </button>

      {/* Format Selection Menu */}
      <AnimatePresence>
        {isOpen && formats.length > 1 && (
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            transition={{ duration: 0.15 }}
            className={`
              absolute z-50
              min-w-[200px]
              bg-white rounded-lg shadow-lg border border-gray-200
              overflow-hidden
              ${menuPositionClasses[menuPosition]}
            `}
          >
            <div className="py-1">
              {formats.map((format) => {
                const config = formatConfig[format];
                const Icon = config.icon;
                
                return (
                  <button
                    key={format}
                    onClick={() => handleExport(format)}
                    className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-start group"
                  >
                    <div className={`p-2 rounded-lg ${config.bg} mr-3 group-hover:scale-110 transition-transform`}>
                      <Icon className={`h-5 w-5 ${config.color}`} />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {config.label}
                      </p>
                      <p className="text-xs text-gray-500">
                        {config.description}
                      </p>
                    </div>
                    <span className="text-xs text-gray-400 ml-2">
                      {config.extension}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Advanced options */}
            <div className="border-t border-gray-100 px-4 py-2 bg-gray-50">
              <button
                onClick={() => {
                  setIsOpen(false);
                  // Handle advanced options
                }}
                className="text-xs text-gray-600 hover:text-gray-900 flex items-center"
              >
                Advanced Options
                <ChevronDownIcon className="h-3 w-3 ml-1" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success/Error Toast (Optional - can be replaced with actual toast library) */}
      <AnimatePresence>
        {exportStatus === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-full left-0 mt-2 bg-green-50 text-green-800 px-3 py-2 rounded-lg text-sm border border-green-200 shadow-sm"
          >
            <CheckCircleIcon className="h-4 w-4 inline mr-1" />
            {successMessage}
          </motion.div>
        )}

        {exportStatus === 'error' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute top-full left-0 mt-2 bg-red-50 text-red-800 px-3 py-2 rounded-lg text-sm border border-red-200 shadow-sm"
          >
            <XMarkIcon className="h-4 w-4 inline mr-1" />
            {errorMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Specialized export buttons
export const ExportPDFButton = ({ onExport, ...props }) => {
  return (
    <ExportButton
      formats={['pdf']}
      onExport={(format) => onExport(format)}
      label="Export PDF"
      {...props}
    />
  );
};

export const ExportExcelButton = ({ onExport, ...props }) => {
  return (
    <ExportButton
      formats={['excel']}
      onExport={(format) => onExport(format)}
      label="Export Excel"
      variant="secondary"
      {...props}
    />
  );
};

export const ExportDropdown = ({ onExport, options = [], ...props }) => {
  const formats = options.map(opt => opt.format);
  
  return (
    <ExportButton
      formats={formats}
      onExport={(format) => {
        const option = options.find(opt => opt.format === format);
        onExport(format, option);
      }}
      {...props}
    />
  );
};

// Export button with confirmation
export const ExportWithConfirmButton = ({ 
  onExport, 
  confirmMessage = 'Are you sure you want to export?',
  ...props 
}) => {
  const handleExport = async (format) => {
    if (window.confirm(confirmMessage)) {
      await onExport(format);
    }
  };

  return <ExportButton onExport={handleExport} {...props} />;
};

// Bulk export button
export const BulkExportButton = ({ 
  selectedCount = 0, 
  totalCount = 0,
  onExport,
  ...props 
}) => {
  const label = selectedCount > 0 
    ? `Export Selected (${selectedCount})`
    : `Export All (${totalCount})`;

  return (
    <ExportButton
      label={label}
      onExport={onExport}
      {...props}
    />
  );
};

// Example usage component
export const ExportButtonExample = () => {
  const handleExport = async (format) => {
    console.log(`Exporting as ${format}...`);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Simulate success
    return { success: true };
  };

  return (
    <div className="p-8 space-y-4">
      <div className="flex items-center space-x-4">
        {/* Basic export button */}
        <ExportButton
          onExport={handleExport}
          formats={['pdf', 'excel', 'csv']}
        />

        {/* PDF only */}
        <ExportPDFButton onExport={handleExport} />

        {/* Excel only */}
        <ExportExcelButton onExport={handleExport} />

        {/* Without label */}
        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          showLabel={false}
          size="sm"
        />

        {/* Loading state example */}
        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          isLoading={true}
        />
      </div>

      <div className="flex items-center space-x-4">
        {/* Different variants */}
        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          variant="secondary"
          label="Secondary"
        />

        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          variant="outline"
          label="Outline"
        />

        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          variant="ghost"
          label="Ghost"
        />
      </div>

      <div className="flex items-center space-x-4">
        {/* Different sizes */}
        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          size="sm"
          label="Small"
        />

        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          size="md"
          label="Medium"
        />

        <ExportButton
          onExport={handleExport}
          formats={['pdf']}
          size="lg"
          label="Large"
        />
      </div>

      {/* Bulk export */}
      <BulkExportButton
        selectedCount={3}
        totalCount={10}
        onExport={handleExport}
      />
    </div>
  );
};

export default ExportButton;