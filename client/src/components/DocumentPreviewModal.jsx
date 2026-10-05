import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  XMarkIcon, ArrowDownTrayIcon, ArrowTopRightOnSquareIcon,
  DocumentTextIcon, PhotoIcon, TableCellsIcon, PresentationChartBarIcon,
} from '@heroicons/react/24/outline';
import { API_URL } from '../contexts/AuthContext';

const DocumentPreviewModal = ({ document, onClose }) => {
  const [previewInfo, setPreviewInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  /* ── Fetch preview URL info ── */
  useEffect(() => {
    if (!document) return;
    setLoading(true);

    const docId = document._id || document.id;
    const directUrl = document.fileUrl?.startsWith('http')
      ? document.fileUrl
      : `${API_URL}${document.fileUrl}`;

    // If we have a `_id`, ask backend for preview info
    if (docId) {
      fetch(`${API_URL}/api/documents/${docId}/preview-url`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
        .then(r => r.json())
        .then(res => {
          if (res.success) setPreviewInfo(res.data);
          else setPreviewInfo({ url: directUrl, previewType: 'unsupported' });
        })
        .catch(() => setPreviewInfo({ url: directUrl, previewType: 'unsupported' }))
        .finally(() => setLoading(false));
    } else {
      // Fallback: use direct URL, guess type from mimeType
      const mime = document.mimeType || '';
      let t = 'unsupported';
      if (mime === 'application/pdf') t = 'pdf';
      else if (mime.startsWith('image/')) t = 'image';
      else if (mime.includes('word')) t = 'word';
      else if (mime.includes('excel')) t = 'excel';
      setPreviewInfo({ url: directUrl, previewType: t, name: document.name });
      setLoading(false);
    }
  }, [document]);

  if (!document) return null;

  /* ── Download handler ── */
  const handleDownload = () => {
    const url = previewInfo?.url || document.fileUrl;
    const link = window.document.createElement('a');
    link.href = url;
    link.download = document.name || 'document';
    link.target = '_blank';
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
  };

  /* ── Open in new tab ── */
  const handleOpenNewTab = () => {
    if (previewInfo?.url) window.open(previewInfo.url, '_blank');
  };

  const getIcon = (type) => {
    switch (type) {
      case 'pdf':
      case 'word': return DocumentTextIcon;
      case 'image': return PhotoIcon;
      case 'excel': return TableCellsIcon;
      case 'powerpoint': return PresentationChartBarIcon;
      default: return DocumentTextIcon;
    }
  };

  const Icon = getIcon(previewInfo?.previewType);

  /* ── Render preview body ── */
  const renderPreview = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
        </div>
      );
    }
    const { url, previewType } = previewInfo || {};

  
  console.log('🔍 Preview info:', previewInfo);
  console.log('🔍 Document:', document); 
  console.log('🔍 URL being used:', url);
  console.log('🔍 Type being used:', previewType);
  

    /* ── PDF ── */
    if (previewType === 'pdf') {
      return (
        <iframe
          src={`${url}#toolbar=1&navpanes=0`}
          title={document.name}
          className="w-full h-[75vh] border-0"
        />
      );
    }

    /* ── Image ── */
    if (previewType === 'image') {
      return (
        <div className="flex items-center justify-center h-[75vh] bg-gray-100 p-4">
          <img
            src={url}
            alt={document.name}
            className="max-w-full max-h-full object-contain shadow-lg rounded"
          />
        </div>
      );
    }

    /* ── Word / Excel / PowerPoint ── */
    if (previewType === 'word' || previewType === 'excel' || previewType === 'powerpoint') {
      // Use Microsoft Office Online viewer (works for publicly-accessible URLs)
      const officeViewer = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
      return (
        <iframe
          src={officeViewer}
          title={document.name}
          className="w-full h-[75vh] border-0"
        />
      );
    }

    /* ── Unsupported ── */
    return (
      <div className="flex flex-col items-center justify-center h-96 bg-gray-50">
        <Icon className="h-16 w-16 text-gray-300 mb-4" />
        <p className="text-gray-600 mb-2 font-medium">Preview not available</p>
        <p className="text-sm text-gray-500 mb-6">
          This file type cannot be previewed in the browser.
        </p>
        <button
          onClick={handleDownload}
          className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
        >
          <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
          Download to view
        </button>
      </div>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl overflow-hidden flex flex-col max-h-[90vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b bg-gray-50">
            <div className="flex items-center gap-3 min-w-0">
              <Icon className="h-6 w-6 text-blue-600 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-semibold truncate" title={document.name}>
                  {document.title || document.name}
                </h3>
                <p className="text-xs text-gray-500">
                  {document.mimeType} · {document.fileSize
                    ? `${(document.fileSize / 1024).toFixed(1)} KB`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleOpenNewTab}
                className="p-2 hover:bg-gray-200 rounded-lg"
                title="Open in new tab"
              >
                <ArrowTopRightOnSquareIcon className="h-5 w-5 text-gray-600" />
              </button>
              <button
                onClick={handleDownload}
                className="p-2 hover:bg-gray-200 rounded-lg"
                title="Download"
              >
                <ArrowDownTrayIcon className="h-5 w-5 text-gray-600" />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-200 rounded-lg"
                title="Close"
              >
                <XMarkIcon className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-auto bg-gray-100">
            {renderPreview()}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default DocumentPreviewModal;