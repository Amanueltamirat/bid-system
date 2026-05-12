import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation } from 'react-query';
import axios from 'axios';
import {
  SparklesIcon,
  DocumentTextIcon,
  BeakerIcon,
  ShieldCheckIcon,
  ClipboardDocumentIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LightBulbIcon,
  PlusIcon,
  TrashIcon,
  PencilIcon,
  EyeIcon,
  BookOpenIcon,
  MagnifyingGlassIcon,
  AdjustmentsHorizontalIcon,
  ArrowRightIcon,
  DocumentDuplicateIcon
} from '@heroicons/react/24/outline';
import { SparklesIcon as SparklesSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';

const AISpecGenerator = ({
  onGenerate,
  onApply,
  onClose,
  initialData = {},
  context = 'tender', // tender, item, evaluation
  mode = 'full', // full, compact, inline
  className = ''
}) => {
  const [isExpanded, setIsExpanded] = useState(mode === 'full');
  const [generatedSpecs, setGeneratedSpecs] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [specType, setSpecType] = useState('technical');
  const [regulatoryBody, setRegulatoryBody] = useState('FDA');
  const [deviceClass, setDeviceClass] = useState('CLASS_II');
  const [includeOptions, setIncludeOptions] = useState({
    regulatory: true,
    quality: true,
    environmental: false,
    sterilization: false,
    packaging: false,
    biocompatibility: false,
    electrical: false,
    software: false
  });

  // Form state
  const [formData, setFormData] = useState({
    itemName: initialData.itemName || '',
    category: initialData.category || 'MEDICAL_DEVICE',
    description: initialData.description || '',
    intendedUse: initialData.intendedUse || '',
    keywords: initialData.keywords || '',
    existingSpecs: initialData.existingSpecs || '',
    requirements: initialData.requirements || ''
  });

  // Reference for textarea auto-resize
  const textareaRef = useRef(null);

  // Templates for quick generation
  const templates = {
    surgical_instrument: {
      name: 'Surgical Instrument',
      prompt: 'Generate detailed technical specifications for a surgical instrument including material composition, sterilization requirements, and performance standards'
    },
    implant: {
      name: 'Medical Implant',
      prompt: 'Create comprehensive specifications for a medical implant including biocompatibility, mechanical properties, and regulatory compliance'
    },
    diagnostic_device: {
      name: 'Diagnostic Device',
      prompt: 'Generate specifications for a diagnostic medical device including accuracy requirements, calibration standards, and quality control'
    },
    pharmaceutical: {
      name: 'Pharmaceutical Product',
      prompt: 'Create detailed specifications for a pharmaceutical product including purity, stability, storage conditions, and testing requirements'
    },
    consumable: {
      name: 'Medical Consumable',
      prompt: 'Generate specifications for a single-use medical consumable including material standards, packaging, and sterility requirements'
    },
    equipment: {
      name: 'Medical Equipment',
      prompt: 'Create comprehensive specifications for medical equipment including electrical safety, performance parameters, and maintenance requirements'
    }
  };

  // Generate specification mutation
  const generateMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/ai/generate-specifications', data);
      return response.data;
    },
    {
      onSuccess: (data) => {
        setGeneratedSpecs(data.specifications);
        toast.success('Specifications generated successfully!');
        if (onGenerate) {
          onGenerate(data.specifications);
        }
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to generate specifications');
      }
    }
  );

  // Improve existing specifications mutation
  const improveMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/ai/improve-specifications', data);
      return response.data;
    },
    {
      onSuccess: (data) => {
        setGeneratedSpecs(data.improvedSpecs);
        toast.success('Specifications improved!');
      },
      onError: (error) => {
        toast.error('Failed to improve specifications');
      }
    }
  );

  // Validate specifications mutation
  const validateMutation = useMutation(
    async (specs) => {
      const response = await axios.post('/api/ai/validate-specifications', { specifications: specs });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success(`Validation complete: ${data.issues?.length || 0} issues found`);
      },
      onError: (error) => {
        toast.error('Failed to validate specifications');
      }
    }
  );

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [formData.description]);

  // Handle template selection
  const handleTemplateSelect = (templateKey) => {
    const template = templates[templateKey];
    setSelectedTemplate(templateKey);
    setCustomPrompt(template.prompt);
  };

  // Handle generate
  const handleGenerate = async () => {
    const data = {
      ...formData,
      specType,
      regulatoryBody,
      deviceClass,
      includeOptions,
      context,
      customPrompt: customPrompt || undefined
    };

    generateMutation.mutate(data);
  };

  // Handle improve
  const handleImprove = async () => {
    if (!generatedSpecs && !formData.existingSpecs) {
      toast.error('No specifications to improve');
      return;
    }

    improveMutation.mutate({
      specifications: generatedSpecs || formData.existingSpecs,
      improvements: customPrompt || 'Improve clarity and completeness',
      specType
    });
  };

  // Handle validate
  const handleValidate = async () => {
    if (!generatedSpecs) {
      toast.error('No specifications to validate');
      return;
    }

    validateMutation.mutate(generatedSpecs);
  };

  // Handle copy to clipboard
  const handleCopy = () => {
    if (generatedSpecs) {
      navigator.clipboard.writeText(
        typeof generatedSpecs === 'string' 
          ? generatedSpecs 
          : JSON.stringify(generatedSpecs, null, 2)
      );
      toast.success('Copied to clipboard!');
    }
  };

  // Handle apply
  const handleApply = () => {
    if (onApply && generatedSpecs) {
      onApply(generatedSpecs);
      toast.success('Specifications applied!');
    }
  };

  // Render generated specifications
  const renderGeneratedSpecs = () => {
    if (!generatedSpecs) return null;

    if (typeof generatedSpecs === 'string') {
      return (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-900">Generated Specifications</h4>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                title="Copy to clipboard"
              >
                <ClipboardDocumentIcon className="h-4 w-4 text-gray-600" />
              </button>
              {onApply && (
                <button
                  onClick={handleApply}
                  className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-sans">
            {generatedSpecs}
          </pre>
        </div>
      );
    }

    // Structured specifications
    return (
      <div className="mt-4 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-medium text-gray-900">Generated Specifications</h4>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="p-1.5 hover:bg-gray-200 rounded transition-colors"
              title="Copy to clipboard"
            >
              <ClipboardDocumentIcon className="h-4 w-4 text-gray-600" />
            </button>
            <button
              onClick={handleValidate}
              disabled={validateMutation.isLoading}
              className="p-1.5 hover:bg-gray-200 rounded transition-colors"
              title="Validate specifications"
            >
              <ShieldCheckIcon className="h-4 w-4 text-gray-600" />
            </button>
            {onApply && (
              <button
                onClick={handleApply}
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
              >
                Apply
              </button>
            )}
          </div>
        </div>

        {generatedSpecs.technical && (
          <div className="border rounded-lg p-3">
            <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
              <DocumentTextIcon className="h-4 w-4 mr-1 text-blue-600" />
              Technical Specifications
            </h5>
            <p className="text-sm text-gray-600">{generatedSpecs.technical}</p>
          </div>
        )}

        {generatedSpecs.regulatory && (
          <div className="border rounded-lg p-3">
            <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
              <ShieldCheckIcon className="h-4 w-4 mr-1 text-green-600" />
              Regulatory Requirements
            </h5>
            <ul className="text-sm text-gray-600 list-disc list-inside">
              {Array.isArray(generatedSpecs.regulatory) ? (
                generatedSpecs.regulatory.map((req, i) => (
                  <li key={i}>{req}</li>
                ))
              ) : (
                <li>{generatedSpecs.regulatory}</li>
              )}
            </ul>
          </div>
        )}

        {generatedSpecs.quality && (
          <div className="border rounded-lg p-3">
            <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
              <CheckCircleIcon className="h-4 w-4 mr-1 text-purple-600" />
              Quality Standards
            </h5>
            <ul className="text-sm text-gray-600 list-disc list-inside">
              {Array.isArray(generatedSpecs.quality) ? (
                generatedSpecs.quality.map((std, i) => (
                  <li key={i}>{std}</li>
                ))
              ) : (
                <li>{generatedSpecs.quality}</li>
              )}
            </ul>
          </div>
        )}

        {generatedSpecs.testing && (
          <div className="border rounded-lg p-3">
            <h5 className="text-sm font-medium text-gray-700 mb-2 flex items-center">
              <BeakerIcon className="h-4 w-4 mr-1 text-orange-600" />
              Testing Requirements
            </h5>
            <p className="text-sm text-gray-600">{generatedSpecs.testing}</p>
          </div>
        )}

        {validateMutation.data?.issues && (
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h5 className="text-sm font-medium text-yellow-800 mb-2 flex items-center">
              <ExclamationTriangleIcon className="h-4 w-4 mr-1" />
              Validation Issues ({validateMutation.data.issues.length})
            </h5>
            <ul className="text-xs text-yellow-700 space-y-1">
              {validateMutation.data.issues.map((issue, i) => (
                <li key={i} className="flex items-start">
                  <span className="mr-2">•</span>
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  };

  // Compact mode
  if (mode === 'compact') {
    return (
      <div className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center">
            <SparklesSolid className="h-5 w-5 text-purple-500 mr-2" />
            <span className="font-medium text-gray-900">AI Spec Generator</span>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-100 rounded"
          >
            {isExpanded ? (
              <ChevronUpIcon className="h-4 w-4" />
            ) : (
              <ChevronDownIcon className="h-4 w-4" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <input
                type="text"
                value={formData.itemName}
                onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                placeholder="Enter item name..."
                className="w-full px-3 py-2 text-sm border rounded-lg mb-2"
              />
              
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description (optional)..."
                className="w-full px-3 py-2 text-sm border rounded-lg mb-2"
                rows="2"
              />

              <button
                onClick={handleGenerate}
                disabled={!formData.itemName || generateMutation.isLoading}
                className="w-full px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white text-sm rounded-lg hover:from-blue-600 hover:to-purple-700 disabled:opacity-50"
              >
                {generateMutation.isLoading ? (
                  <>
                    <ArrowPathIcon className="h-4 w-4 inline mr-1 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="h-4 w-4 inline mr-1" />
                    Generate
                  </>
                )}
              </button>

              {generatedSpecs && renderGeneratedSpecs()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Inline mode (for embedding in forms)
  if (mode === 'inline') {
    return (
      <div className={`inline-block ${className}`}>
        <button
          onClick={() => setIsExpanded(true)}
          className="px-3 py-1.5 text-sm bg-gradient-to-r from-blue-50 to-purple-50 text-blue-700 border border-blue-200 rounded-lg hover:from-blue-100 hover:to-purple-100 flex items-center"
        >
          <SparklesIcon className="h-4 w-4 mr-1" />
          Generate with AI
        </button>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={() => setIsExpanded(false)}
            >
              <div
                className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <AISpecGenerator
                    mode="full"
                    onApply={(specs) => {
                      onApply?.(specs);
                      setIsExpanded(false);
                    }}
                    onClose={() => setIsExpanded(false)}
                    initialData={formData}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Full mode
  return (
    <div className={`bg-white rounded-xl shadow-lg ${className}`}>
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 px-6 py-4 rounded-t-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <SparklesSolid className="h-6 w-6 text-white mr-3" />
            <div>
              <h3 className="text-lg font-semibold text-white">AI Specification Generator</h3>
              <p className="text-sm text-blue-100">
                Generate professional medical device specifications
              </p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
            >
              <XCircleIcon className="h-5 w-5 text-white" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Item Information */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Item Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.itemName}
              onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
              placeholder="e.g., Surgical Suture, MRI Contrast Agent, Orthopedic Implant"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="MEDICAL_DEVICE">Medical Device</option>
                <option value="PHARMACEUTICAL">Pharmaceutical</option>
                <option value="SURGICAL_SUPPLY">Surgical Supply</option>
                <option value="IMPLANT">Implant</option>
                <option value="DIAGNOSTIC">Diagnostic</option>
                <option value="CONSUMABLE">Consumable</option>
                <option value="EQUIPMENT">Equipment</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Specification Type
              </label>
              <select
                value={specType}
                onChange={(e) => setSpecType(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="technical">Technical Specifications</option>
                <option value="regulatory">Regulatory Requirements</option>
                <option value="quality">Quality Standards</option>
                <option value="performance">Performance Criteria</option>
                <option value="comprehensive">Comprehensive (All)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              ref={textareaRef}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Provide additional context about the item..."
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
              rows="2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Intended Use (Optional)
            </label>
            <input
              type="text"
              value={formData.intendedUse}
              onChange={(e) => setFormData({ ...formData, intendedUse: e.target.value })}
              placeholder="e.g., Single-use surgical procedure, Diagnostic imaging"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Templates */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quick Templates
          </label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(templates).map(([key, template]) => (
              <button
                key={key}
                onClick={() => handleTemplateSelect(key)}
                className={`p-2 text-sm text-left border rounded-lg transition-colors ${
                  selectedTemplate === key
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <BookOpenIcon className="h-4 w-4 inline mr-1" />
                {template.name}
              </button>
            ))}
          </div>
        </div>

        {/* Advanced Options Toggle */}
        <div className="mb-4">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center text-sm text-gray-600 hover:text-gray-900"
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4 mr-1" />
            Advanced Options
            {showAdvanced ? (
              <ChevronUpIcon className="h-4 w-4 ml-1" />
            ) : (
              <ChevronDownIcon className="h-4 w-4 ml-1" />
            )}
          </button>
        </div>

        {/* Advanced Options */}
        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mb-6"
            >
              <div className="p-4 bg-gray-50 rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Regulatory Body
                    </label>
                    <select
                      value={regulatoryBody}
                      onChange={(e) => setRegulatoryBody(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border rounded"
                    >
                      <option value="FDA">FDA (USA)</option>
                      <option value="CE">CE Mark (EU)</option>
                      <option value="MDR">MDR (EU)</option>
                      <option value="PMDA">PMDA (Japan)</option>
                      <option value="TGA">TGA (Australia)</option>
                      <option value="HC">Health Canada</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Device Class
                    </label>
                    <select
                      value={deviceClass}
                      onChange={(e) => setDeviceClass(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border rounded"
                    >
                      <option value="CLASS_I">Class I (Low Risk)</option>
                      <option value="CLASS_II">Class II (Moderate Risk)</option>
                      <option value="CLASS_III">Class III (High Risk)</option>
                      <option value="NOT_APPLICABLE">Not Applicable</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Include Options
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(includeOptions).map(([key, value]) => (
                      <label key={key} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={value}
                          onChange={(e) => setIncludeOptions({
                            ...includeOptions,
                            [key]: e.target.checked
                          })}
                          className="rounded border-gray-300 text-blue-600 mr-2"
                        />
                        <span className="text-sm text-gray-700 capitalize">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom Instructions
                  </label>
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Add specific requirements or focus areas..."
                    className="w-full px-3 py-2 text-sm border rounded"
                    rows="2"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keywords */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Keywords (Optional)
          </label>
          <input
            type="text"
            value={formData.keywords}
            onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
            placeholder="e.g., sterile, biocompatible, MRI-safe, latex-free"
            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleGenerate}
              disabled={!formData.itemName || generateMutation.isLoading}
              className="px-6 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 flex items-center"
            >
              {generateMutation.isLoading ? (
                <>
                  <ArrowPathIcon className="h-4 w-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <SparklesIcon className="h-4 w-4 mr-2" />
                  Generate Specifications
                </>
              )}
            </button>

            {generatedSpecs && (
              <button
                onClick={handleImprove}
                disabled={improveMutation.isLoading}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                {improveMutation.isLoading ? (
                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                ) : (
                  'Improve'
                )}
              </button>
            )}
          </div>

          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm text-gray-500 hover:text-gray-700 flex items-center"
          >
            <ClockIcon className="h-4 w-4 mr-1" />
            History
          </button>
        </div>

        {/* Generated Results */}
        {renderGeneratedSpecs()}

        {/* History Panel */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-6 pt-6 border-t overflow-hidden"
            >
              <h4 className="font-medium text-gray-900 mb-3">Recent Generations</h4>
              <div className="space-y-2">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium">Surgical Suture Specifications</p>
                  <p className="text-xs text-gray-500">Generated 2 hours ago</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium">MRI Contrast Agent Requirements</p>
                  <p className="text-xs text-gray-500">Generated yesterday</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

// Clock icon component (for history)
const ClockIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

// Exclamation icon component
const ExclamationTriangleIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

export default AISpecGenerator;