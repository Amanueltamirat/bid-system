import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentTextIcon, MagnifyingGlassIcon, PlusIcon,
  EyeIcon, ArrowDownTrayIcon, TrashIcon, PencilIcon,
  BuildingOfficeIcon, FolderIcon, FunnelIcon,
  DocumentDuplicateIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL, useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import DocumentPreviewModal from '../components/DocumentPreviewModal';
import OrgDocumentUploadModal from '../components/OrgDocumentUploadModal';

const CATEGORY_COLORS = {
  BID_INSTRUCTION: 'bg-blue-100 text-blue-800',
  PROCUREMENT_POLICY: 'bg-purple-100 text-purple-800',
  GUIDELINE: 'bg-green-100 text-green-800',
  TEMPLATE: 'bg-yellow-100 text-yellow-800',
  FORM: 'bg-gray-100 text-gray-800',
  ANNOUNCEMENT: 'bg-pink-100 text-pink-800',
  LEGAL: 'bg-red-100 text-red-800',
  OTHER: 'bg-gray-100 text-gray-800',
};

const CATEGORY_LABELS = {
  BID_INSTRUCTION: 'Bid Instruction',
  PROCUREMENT_POLICY: 'Policy',
  GUIDELINE: 'Guideline',
  TEMPLATE: 'Template',
  FORM: 'Form',
  ANNOUNCEMENT: 'Announcement',
  LEGAL: 'Legal',
  OTHER: 'Other',
};

const Documents = () => {
  const { isAdmin, isProcurementOfficer, isBidder } = useAuth();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('organizational');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [editDoc, setEditDoc] = useState(null);

  const canManage = isAdmin || isProcurementOfficer;

  /* ── Fetch organizational docs ── */
  const { data: orgDocs, isLoading: orgLoading } = useQuery(
    ['org-documents', { search, category: categoryFilter }],
    async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (categoryFilter) params.append('category', categoryFilter);
      const res = await axios.get(
        `${API_URL}/api/documents/organizational?${params}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data.data || [];
    }
  );

  /* ── Delete org doc ── */
  const deleteMutation = useMutation(
    async (id) => {
      const res = await axios.delete(
        `${API_URL}/api/documents/organizational/${id}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Document deleted');
        queryClient.invalidateQueries('org-documents');
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed to delete'),
    }
  );

  /* ── Handle preview ── */
  const handlePreview = async (doc) => {
    setPreviewDoc(doc);
    // Fire-and-forget view count
    try {
      await axios.post(
        `${API_URL}/api/documents/organizational/${doc._id}/view`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
    } catch (e) { /* ignore */ }
  };

  /* ── Handle download ── */
  const handleDownload = async (doc) => {
    try {
      await axios.post(
        `${API_URL}/api/documents/organizational/${doc._id}/download`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
    } catch (e) { /* ignore */ }

    const link = window.document.createElement('a');
    link.href = doc.fileUrl;
    link.download = doc.name;
    link.target = '_blank';
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center">
            <DocumentTextIcon className="h-7 w-7 mr-3 text-blue-600" />
            Documents
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Organizational files, guidelines, and templates
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => { setEditDoc(null); setShowUpload(true); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center font-medium"
          >
            <PlusIcon className="h-5 w-5 mr-2" />
            Upload Document
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm p-1 mb-6 flex gap-1">
        <button
          onClick={() => setActiveTab('organizational')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center ${
            activeTab === 'organizational'
              ? 'bg-blue-600 text-white shadow'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <FolderIcon className="h-4 w-4 mr-2" />
          Organizational ({orgDocs?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('tender')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center ${
            activeTab === 'tender'
              ? 'bg-blue-600 text-white shadow'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <DocumentDuplicateIcon className="h-4 w-4 mr-2" />
          Tender & Bid Files
        </button>
      </div>

      {/* ── Organizational Docs Tab ── */}
      {activeTab === 'organizational' && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex flex-wrap gap-3">
            <div className="flex-1 min-w-[200px] relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search documents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 border rounded-lg"
            >
              <option value="">All Categories</option>
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {orgLoading ? (
            <LoadingSpinner />
          ) : !orgDocs || orgDocs.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <FolderIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-1">No Documents Found</h3>
              <p className="text-gray-500 mb-4">
                {canManage
                  ? 'Upload organizational documents like bid instructions or policies.'
                  : 'No documents have been published yet.'}
              </p>
              {canManage && (
                <button
                  onClick={() => { setEditDoc(null); setShowUpload(true); }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 inline-flex items-center"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Upload First Document
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {orgDocs.map((doc) => (
                <motion.div
                  key={doc._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-all"
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div
                        onClick={() => handlePreview(doc)}
                        className={`p-3 rounded-lg cursor-pointer ${
                          doc.mimeType === 'application/pdf'
                            ? 'bg-red-50 text-red-600'
                            : doc.mimeType?.startsWith('image/')
                            ? 'bg-purple-50 text-purple-600'
                            : doc.mimeType?.includes('word')
                            ? 'bg-blue-50 text-blue-600'
                            : 'bg-gray-50 text-gray-600'
                        }`}
                      >
                        <DocumentTextIcon className="h-6 w-6" />
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          CATEGORY_COLORS[doc.category] || CATEGORY_COLORS.OTHER
                        }`}>
                          {CATEGORY_LABELS[doc.category] || doc.category}
                        </span>
                        {doc.visibility === 'PUBLIC' && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-800">
                            Public
                          </span>
                        )}
                      </div>
                    </div>

                    <h3
                      onClick={() => handlePreview(doc)}
                      className="font-semibold text-gray-900 cursor-pointer hover:text-blue-600 line-clamp-2 mb-1"
                    >
                      {doc.title}
                    </h3>

                    {doc.description && (
                      <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                        {doc.description}
                      </p>
                    )}

                    <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-3">
                      <span>{doc.fileSize ? `${(doc.fileSize / 1024).toFixed(1)} KB` : ''}</span>
                      <span>·</span>
                      <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t">
                      <button
                        onClick={() => handlePreview(doc)}
                        className="text-xs text-blue-600 hover:text-blue-700 flex items-center font-medium"
                      >
                        <EyeIcon className="h-3.5 w-3.5 mr-1" />
                        Preview
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleDownload(doc)}
                          className="p-1.5 hover:bg-gray-100 rounded"
                          title="Download"
                        >
                          <ArrowDownTrayIcon className="h-4 w-4 text-gray-600" />
                        </button>

                        {canManage && (
                          <>
                            <button
                              onClick={() => {
                                setEditDoc(doc);
                                setShowUpload(true);
                              }}
                              className="p-1.5 hover:bg-blue-50 rounded"
                              title="Edit"
                            >
                              <PencilIcon className="h-4 w-4 text-blue-600" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete "${doc.title}"?`)) {
                                  deleteMutation.mutate(doc._id);
                                }
                              }}
                              className="p-1.5 hover:bg-red-50 rounded"
                              title="Delete"
                            >
                              <TrashIcon className="h-4 w-4 text-red-500" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Tender & Bid Docs Tab ── */}
      {activeTab === 'tender' && (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <DocumentDuplicateIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-1">
            Tender & Bid Files
          </h3>
          <p className="text-gray-500">
            Individual tender and bid documents are accessed from their
            respective Tender or Bidder pages.
          </p>
        </div>
      )}

      {/* ── Preview Modal ── */}
      {previewDoc && (
        <DocumentPreviewModal
          document={previewDoc}
          onClose={() => setPreviewDoc(null)}
        />
      )}

      {/* ── Upload Modal ── */}
      <OrgDocumentUploadModal
        isOpen={showUpload}
        editDoc={editDoc}
        onClose={() => {
          setShowUpload(false);
          setEditDoc(null);
        }}
      />
    </div>
  );
};

export default Documents;