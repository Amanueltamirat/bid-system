import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentArrowUpIcon, TrashIcon, ArrowDownTrayIcon,
  CheckCircleIcon, XCircleIcon, ClockIcon, XMarkIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';
import DocumentPreviewModal from './DocumentPreviewModal';

const AdminDocumentManager = ({ bidderId, readOnly = false }) => {
  const queryClient = useQueryClient();
  const [verifyingDoc, setVerifyingDoc] = useState(null);
  const [verifyNotes, setVerifyNotes] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null);
  /* ── Fetch documents ── */
  const { data: documents, isLoading } = useQuery(
    ['bidder-documents', bidderId],
    async () => {
      const res = await axios.get(
        `${API_URL}/api/bidders/admin/${bidderId}/documents`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data.data || [];
    },
    { enabled: !!bidderId }
  );

  /* ── Verify ── */
  const verifyMutation = useMutation(
    async ({ docId, verified, notes }) => {
      const res = await axios.post(
        `${API_URL}/api/bidders/admin/${bidderId}/documents/${docId}/verify`,
        { verified, notes },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Document updated');
        queryClient.invalidateQueries(['bidder-documents', bidderId]);
        setVerifyingDoc(null);
        setVerifyNotes('');
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
    }
  );

  /* ── Delete ── */
  const deleteMutation = useMutation(
    async (docId) => {
      const res = await axios.delete(
        `${API_URL}/api/bidders/admin/${bidderId}/documents/${docId}`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success('Document deleted');
        queryClient.invalidateQueries(['bidder-documents', bidderId]);
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
    }
  );

  if (isLoading) {
    return (
      <div className="text-center py-8 text-gray-500">Loading documents...</div>
    );
  }

  const list = documents || [];

  /* ── Empty state ── */
  if (list.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-xl">
        <DocumentArrowUpIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">No documents uploaded by this bidder</p>
      </div>
    );
  }

  return (
    <>
    <div className="space-y-3">
      {list.map((doc) => {
        const fullUrl = doc.fileUrl?.startsWith('http')
          ? doc.fileUrl
          : `${API_URL}${doc.fileUrl}`;

        return (
          <motion.div
            key={doc._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl border-2 ${
              doc.verified
                ? 'border-green-200 bg-green-50'
                : 'border-gray-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              {/* Icon + info */}
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <DocumentArrowUpIcon className="h-6 w-6 text-blue-500 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium truncate">{doc.name}</p>

                  <div className="flex items-center flex-wrap gap-2 text-xs text-gray-600 mt-1">
                    <span className="px-2 py-0.5 bg-white rounded border">
                      {doc.type?.replace(/_/g, ' ')}
                    </span>
                    <span>{(doc.fileSize / 1024).toFixed(1)} KB</span>
                    <span>·</span>
                    <span>{new Date(doc.uploadedAt).toLocaleDateString()}</span>

                    {doc.verified ? (
                      <span className="flex items-center text-green-700 font-medium">
                        <CheckCircleIcon className="h-3.5 w-3.5 mr-1" />
                        Verified
                        {doc.verifiedAt && ` · ${new Date(doc.verifiedAt).toLocaleDateString()}`}
                      </span>
                    ) : (
                      <span className="flex items-center text-yellow-700 font-medium">
                        <ClockIcon className="h-3.5 w-3.5 mr-1" />
                        Pending
                      </span>
                    )}
                  </div>

                  {doc.description && (
                    <p className="text-xs text-gray-500 mt-1 italic">{doc.description}</p>
                  )}

                  {doc.notes && (
                    <div className="mt-2 p-2 bg-white border rounded text-xs">
                      <strong>Admin notes:</strong> {doc.notes}
                    </div>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                    onClick={() => setPreviewDoc(doc)}
                    className="p-2 hover:bg-blue-50 rounded-lg"
                    title="Preview"
                    >
                    <EyeIcon className="h-5 w-5 text-gray-600" />
                    </button>

                {!readOnly && (
                  <>
                    <button
                      onClick={() => {
                        setVerifyingDoc(doc);
                        setVerifyNotes(doc.notes || '');
                      }}
                      className={`p-2 rounded-lg ${
                        doc.verified
                          ? 'hover:bg-yellow-50 text-yellow-600'
                          : 'hover:bg-green-50 text-green-600'
                      }`}
                      title={doc.verified ? 'Unverify' : 'Verify'}
                    >
                      {doc.verified ? (
                        <XCircleIcon className="h-5 w-5" />
                      ) : (
                        <CheckCircleIcon className="h-5 w-5" />
                      )}
                    </button>

                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${doc.name}"?`)) {
                          deleteMutation.mutate(doc._id);
                        }
                      }}
                      className="p-2 hover:bg-red-50 rounded-lg"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5 text-red-500" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* Verify Modal */}
      <AnimatePresence>
        {verifyingDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setVerifyingDoc(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">
                  {verifyingDoc.verified ? 'Unverify Document' : 'Verify Document'}
                </h3>
                <button
                  onClick={() => setVerifyingDoc(null)}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>

              <div className="bg-gray-50 rounded-lg p-3 mb-4 text-sm">
                <p className="font-medium">{verifyingDoc.name}</p>
                <p className="text-xs text-gray-500">
                  {verifyingDoc.type?.replace(/_/g, ' ')}
                </p>
              </div>

              <label className="block text-sm font-medium mb-2">
                Notes (optional)
              </label>
              <textarea
                value={verifyNotes}
                onChange={(e) => setVerifyNotes(e.target.value)}
                rows="3"
                placeholder="e.g., Verified on 2026-10-02, authentic certificate"
                className="w-full px-3 py-2 border rounded-lg mb-4"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => setVerifyingDoc(null)}
                  className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    verifyMutation.mutate({
                      docId: verifyingDoc._id,
                      verified: !verifyingDoc.verified,
                      notes: verifyNotes,
                    });
                  }}
                  disabled={verifyMutation.isLoading}
                  className={`flex-1 py-2 rounded-lg text-white font-medium disabled:opacity-50 ${
                    verifyingDoc.verified
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {verifyMutation.isLoading
                    ? 'Processing...'
                    : verifyingDoc.verified
                    ? 'Unverify'
                    : 'Verify'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    {previewDoc && (
  <DocumentPreviewModal
    document={previewDoc}
    onClose={() => setPreviewDoc(null)}
  />
)}
</>
  );
};

export default AdminDocumentManager;