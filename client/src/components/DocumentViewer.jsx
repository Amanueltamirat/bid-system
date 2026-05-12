import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentIcon,
  DocumentTextIcon,
  DocumentChartBarIcon,
  PhotoIcon,
  VideoCameraIcon,
  ArrowDownTrayIcon,
  TrashIcon,
  EyeIcon,
  CloudArrowUpIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ArrowPathIcon,
  LockClosedIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { DocumentIcon as DocumentSolid } from '@heroicons/react/24/solid';
import { format, formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import axios from 'axios';

const DocumentViewer = ({ 
  documents = [], 
  tenderId, 
  onUpload, 
  onDelete,
  onVerify,
  showUpload = true,
  showFilters = true,
  maxFiles = 10,
  maxSize = 10 * 1024 * 1024, // 10MB
  acceptedTypes = {
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png']
  },
  className = ''
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // grid, list

  const getFileIcon = (type) => {
    if (type?.includes('pdf')) return DocumentTextIcon;
    if (type?.includes('word') || type?.includes('document')) return DocumentIcon;
    if (type?.includes('excel') || type?.includes('spreadsheet')) return DocumentChartBarIcon;
    if (type?.includes('image')) return PhotoIcon;
    if (type?.includes('video')) return VideoCameraIcon;
    return DocumentIcon;
  };

  const getFileColor = (type) => {
    if (type?.includes('pdf')) return 'text-red-600 bg-red-50';
    if (type?.includes('word') || type?.includes('document')) return 'text-blue-600 bg-blue-50';
    if (type?.includes('excel') || type?.includes('spreadsheet')) return 'text-green-600 bg-green-50';
    if (type?.includes('image')) return 'text-purple-600 bg-purple-50';
    return 'text-gray-600 bg-gray-50';
  };

  const getDocumentTypeLabel = (doc) => {
    const typeMap = {
      'ISO_CERT': 'ISO Certificate',
      'FDA_REG': 'FDA Registration',
      'CE_MARK': 'CE Mark',
      'COA': 'Certificate of Analysis',
      'COO': 'Certificate of Origin',
      'STERILIZATION': 'Sterilization Certificate',
      'QUALITY_MANUAL': 'Quality Manual',
      'OTHER': 'Other Document'
    };
    return typeMap[doc.type] || doc.type || 'Document';
  };

  const onDrop = useCallback(async (acceptedFiles) => {
    if (!tenderId) {
      toast.error('Tender ID is required for upload');
      return;
    }

    for (const file of acceptedFiles) {
      if (file.size > maxSize) {
        toast.error(`${file.name} exceeds maximum size of ${maxSize / 1024 / 1024}MB`);
        continue;
      }

      setUploading(true);
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('document', file);
      formData.append('tenderId', tenderId);

      try {
        const response = await axios.post('/api/documents/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (progressEvent) => {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(progress);
          }
        });

        toast.success(`${file.name} uploaded successfully`);
        onUpload?.(response.data.document);
      } catch (error) {
        toast.error(`Failed to upload ${file.name}`);
      }
    }

    setUploading(false);
    setUploadProgress(0);
  }, [tenderId, maxSize, onUpload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptedTypes,
    maxFiles,
    disabled: uploading
  });

  const handleDelete = async (docId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      await axios.delete(`/api/documents/${docId}`);
      toast.success('Document deleted successfully');
      onDelete?.(docId);
      if (selectedDoc === docId) setSelectedDoc(null);
      if (previewDoc === docId) setPreviewDoc(null);
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const handleDownload = async (doc) => {
    try {
      const response = await axios.get(`/api/documents/${doc._id}/download`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', doc.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Download started');
    } catch (error) {
      toast.error('Failed to download document');
    }
  };

  const handleVerify = async (docId) => {
    try {
      const response = await axios.post(`/api/documents/${docId}/verify`);
      toast.success('Document verification initiated');
      onVerify?.(response.data);
    } catch (error) {
      toast.error('Failed to verify document');
    }
  };

  const filteredDocuments = documents.filter(doc => {
    if (searchTerm && !doc.name?.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    if (typeFilter && doc.type !== typeFilter) {
      return false;
    }
    if (verificationFilter === 'verified' && !doc.verifiedByAI) {
      return false;
    }
    if (verificationFilter === 'unverified' && doc.verifiedByAI) {
      return false;
    }
    return true;
  });

  const documentTypes = [...new Set(documents.map(d => d.type).filter(Boolean))];

  // Render document card (grid view)
  const renderDocumentCard = (doc, index) => {
    const Icon = getFileIcon(doc.mimeType || doc.type);
    const colorClass = getFileColor(doc.mimeType || doc.type);
    const isSelected = selectedDoc === doc._id;

    return (
      <motion.div
        key={doc._id || index}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className={`relative bg-white rounded-xl border-2 transition-all cursor-pointer ${
          isSelected ? 'border-blue-500 shadow-md' : 'border-gray-200 hover:border-gray-300'
        }`}
        onClick={() => setSelectedDoc(doc._id)}
      >
        <div className="p-4">
          {/* Verification Badge */}
          {doc.verifiedByAI && (
            <div className="absolute top-2 right-2">
              <ShieldCheckIcon className="h-5 w-5 text-green-500" title="AI Verified" />
            </div>
          )}

          {/* Icon */}
          <div className={`w-12 h-12 rounded-lg ${colorClass} flex items-center justify-center mb-3`}>
            <Icon className="h-6 w-6" />
          </div>

          {/* Document Info */}
          <h4 className="font-medium text-gray-900 truncate mb-1" title={doc.name}>
            {doc.name}
          </h4>
          <p className="text-xs text-gray-500 mb-2">
            {getDocumentTypeLabel(doc)}
          </p>

          {/* Meta Info */}
          <div className="text-xs text-gray-400 space-y-1">
            <p>{(doc.size / 1024).toFixed(1)} KB</p>
            <p>{formatDistanceToNow(new Date(doc.uploadedAt), { addSuffix: true })}</p>
          </div>

          {/* AI Verification Status */}
          {doc.aiVerification && (
            <div className="mt-2 pt-2 border-t border-gray-100">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500">AI Confidence</span>
                <span className="text-xs font-medium">{doc.aiConfidence?.toFixed(0) || 0}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
                <div
                  className="bg-green-500 h-1 rounded-full"
                  style={{ width: `${doc.aiConfidence || 0}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Hover Actions */}
        <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center space-x-2">
          <button
            onClick={(e) => { e.stopPropagation(); setPreviewDoc(doc); }}
            className="p-2 bg-white rounded-lg hover:bg-gray-100"
            title="Preview"
          >
            <EyeIcon className="h-5 w-5 text-gray-700" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDownload(doc); }}
            className="p-2 bg-white rounded-lg hover:bg-gray-100"
            title="Download"
          >
            <ArrowDownTrayIcon className="h-5 w-5 text-gray-700" />
          </button>
          {!doc.verifiedByAI && (
            <button
              onClick={(e) => { e.stopPropagation(); handleVerify(doc._id); }}
              className="p-2 bg-white rounded-lg hover:bg-gray-100"
              title="Verify with AI"
            >
              <ShieldCheckIcon className="h-5 w-5 text-blue-600" />
            </button>
          )}
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(doc._id); }}
            className="p-2 bg-white rounded-lg hover:bg-gray-100"
            title="Delete"
          >
            <TrashIcon className="h-5 w-5 text-red-600" />
          </button>
        </div>

        {/* Selection Indicator */}
        {isSelected && (
          <div className="absolute -top-2 -right-2 bg-blue-500 rounded-full p-1">
            <CheckCircleIcon className="h-4 w-4 text-white" />
          </div>
        )}
      </motion.div>
    );
  };

  // Render document row (list view)
  const renderDocumentRow = (doc, index) => {
    const Icon = getFileIcon(doc.mimeType || doc.type);
    const colorClass = getFileColor(doc.mimeType || doc.type);
    const isSelected = selectedDoc === doc._id;

    return (
      <motion.div
        key={doc._id || index}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.03 }}
        className={`flex items-center p-3 border rounded-lg cursor-pointer transition-all ${
          isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
        }`}
        onClick={() => setSelectedDoc(doc._id)}
      >
        <div className={`p-2 rounded-lg ${colorClass} mr-3`}>
          <Icon className="h-5 w-5" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center">
            <p className="font-medium text-gray-900 truncate mr-2">{doc.name}</p>
            {doc.verifiedByAI && (
              <ShieldCheckIcon className="h-4 w-4 text-green-500 flex-shrink-0" />
            )}
          </div>
          <div className="flex items-center text-xs text-gray-500 space-x-3">
            <span>{getDocumentTypeLabel(doc)}</span>
            <span>{(doc.size / 1024).toFixed(1)} KB</span>
            <span>{format(new Date(doc.uploadedAt), 'MMM d, yyyy')}</span>
          </div>
        </div>

        <div className="flex items-center space-x-1 ml-4">
          <button
            onClick={(e) => { e.stopPropagation(); setPreviewDoc(doc); }}
            className="p-1.5 hover:bg-gray-200 rounded"
            title="Preview"
          >
            <EyeIcon className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDownload(doc); }}
            className="p-1.5 hover:bg-gray-200 rounded"
            title="Download"
          >
            <ArrowDownTrayIcon className="h-4 w-4 text-gray-600" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(doc._id); }}
            className="p-1.5 hover:bg-gray-200 rounded"
            title="Delete"
          >
            <TrashIcon className="h-4 w-4 text-red-600" />
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className={className}>
      {/* Upload Area */}
      {showUpload && (
        <div className="mb-6">
          <div
            {...getRootProps()}
            className={`
              border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
              ${isDragActive 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
              }
            `}
          >
            <input {...getInputProps()} />
            
            {uploading ? (
              <div>
                <CloudArrowUpIcon className="h-12 w-12 text-blue-500 mx-auto mb-3 animate-bounce" />
                <p className="text-gray-700 mb-2">Uploading...</p>
                <div className="w-64 mx-auto">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">{uploadProgress}%</p>
                </div>
              </div>
            ) : (
              <>
                <CloudArrowUpIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-700 mb-1">
                  Drag & drop files here, or <span className="text-blue-600">browse</span>
                </p>
                <p className="text-xs text-gray-500">
                  Supported formats: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (Max {maxSize / 1024 / 1024}MB)
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* Filters and View Toggle */}
      {showFilters && documents.length > 0 && (
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3 flex-1">
            {/* Search */}
            <div className="relative flex-1 max-w-xs">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search documents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              {documentTypes.map(type => (
                <option key={type} value={type}>{getDocumentTypeLabel({ type })}</option>
              ))}
            </select>

            {/* Verification Filter */}
            <select
              value={verificationFilter}
              onChange={(e) => setVerificationFilter(e.target.value)}
              className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Documents</option>
              <option value="verified">Verified Only</option>
              <option value="unverified">Unverified Only</option>
            </select>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center border rounded-lg overflow-hidden ml-4">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 text-sm ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            >
              Grid
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-sm border-l ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
            >
              List
            </button>
          </div>
        </div>
      )}

      {/* Document Stats */}
      {documents.length > 0 && (
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            {filteredDocuments.length} document{filteredDocuments.length !== 1 ? 's' : ''}
            {filteredDocuments.length !== documents.length && ` (filtered from ${documents.length})`}
          </p>
          {selectedDoc && (
            <button
              onClick={() => setSelectedDoc(null)}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Clear Selection
            </button>
          )}
        </div>
      )}

      {/* Documents Display */}
      {documents.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center">
          <DocumentIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Documents</h3>
          <p className="text-gray-500">
            {showUpload ? 'Upload documents using the area above' : 'No documents available'}
          </p>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center">
          <MagnifyingGlassIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Matching Documents</h3>
          <p className="text-gray-500">Try adjusting your filters</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredDocuments.map((doc, index) => renderDocumentCard(doc, index))}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredDocuments.map((doc, index) => renderDocumentRow(doc, index))}
        </div>
      )}

      {/* Document Preview Modal */}
      <AnimatePresence>
        {previewDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setPreviewDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Preview Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b">
                <div className="flex items-center">
                  {(() => {
                    const Icon = getFileIcon(previewDoc.mimeType || previewDoc.type);
                    const colorClass = getFileColor(previewDoc.mimeType || previewDoc.type);
                    return (
                      <div className={`p-2 rounded-lg ${colorClass} mr-3`}>
                        <Icon className="h-5 w-5" />
                      </div>
                    );
                  })()}
                  <div>
                    <h3 className="font-semibold text-gray-900">{previewDoc.name}</h3>
                    <p className="text-sm text-gray-500">{getDocumentTypeLabel(previewDoc)}</p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleDownload(previewDoc)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                    title="Download"
                  >
                    <ArrowDownTrayIcon className="h-5 w-5 text-gray-600" />
                  </button>
                  <button
                    onClick={() => setPreviewDoc(null)}
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <XMarkIcon className="h-5 w-5 text-gray-600" />
                  </button>
                </div>
              </div>

              {/* Preview Content */}
              <div className="p-6 overflow-y-auto max-h-[70vh]">
                {previewDoc.mimeType?.includes('image') ? (
                  <img
                    src={previewDoc.url}
                    alt={previewDoc.name}
                    className="max-w-full h-auto mx-auto"
                  />
                ) : previewDoc.mimeType?.includes('pdf') ? (
                  <iframe
                    src={previewDoc.url}
                    className="w-full h-[60vh]"
                    title={previewDoc.name}
                  />
                ) : (
                  <div className="text-center py-12">
                    <DocumentIcon className="h-16 w-16 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">Preview not available</p>
                    <p className="text-sm text-gray-400 mt-1">
                      Download the file to view its contents
                    </p>
                  </div>
                )}

                {/* Document Details */}
                <div className="mt-6 pt-6 border-t">
                  <h4 className="font-medium text-gray-900 mb-3">Document Details</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">File Name</p>
                      <p className="font-medium">{previewDoc.name}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">File Size</p>
                      <p className="font-medium">{(previewDoc.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Uploaded</p>
                      <p className="font-medium">
                        {format(new Date(previewDoc.uploadedAt), 'MMM d, yyyy h:mm a')}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-500">Document Type</p>
                      <p className="font-medium">{getDocumentTypeLabel(previewDoc)}</p>
                    </div>
                    {previewDoc.verifiedByAI && (
                      <>
                        <div>
                          <p className="text-gray-500">AI Verification</p>
                          <p className="font-medium text-green-600 flex items-center">
                            <ShieldCheckIcon className="h-4 w-4 mr-1" />
                            Verified
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Confidence Score</p>
                          <p className="font-medium">{previewDoc.aiConfidence?.toFixed(0) || 0}%</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Preview Footer */}
              <div className="flex items-center justify-end space-x-3 px-6 py-4 border-t bg-gray-50">
                {!previewDoc.verifiedByAI && (
                  <button
                    onClick={() => {
                      handleVerify(previewDoc._id);
                      setPreviewDoc(null);
                    }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                  >
                    <ShieldCheckIcon className="h-4 w-4 mr-2" />
                    Verify with AI
                  </button>
                )}
                <button
                  onClick={() => handleDelete(previewDoc._id)}
                  className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-2" />
                  Delete
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DocumentViewer;