import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import {
  XMarkIcon, DocumentArrowUpIcon, CheckCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

const CATEGORIES = [
  { value: 'BID_INSTRUCTION', label: 'Bid Instructions' },
  { value: 'PROCUREMENT_POLICY', label: 'Procurement Policy' },
  { value: 'GUIDELINE', label: 'Guideline' },
  { value: 'TEMPLATE', label: 'Template' },
  { value: 'FORM', label: 'Form' },
  { value: 'ANNOUNCEMENT', label: 'Announcement' },
  { value: 'LEGAL', label: 'Legal Document' },
  { value: 'OTHER', label: 'Other' },
];

const OrgDocumentUploadModal = ({ isOpen, onClose, editDoc = null }) => {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);

  const [form, setForm] = useState({
    title: editDoc?.title || '',
    description: editDoc?.description || '',
    category: editDoc?.category || 'BID_INSTRUCTION',
    visibility: editDoc?.visibility || 'INTERNAL',
    tags: editDoc?.tags?.join(', ') || '',
  });

  const isEdit = !!editDoc;

  const mutation = useMutation(
    async () => {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('category', form.category);
      fd.append('visibility', form.visibility);
      fd.append('tags', form.tags);
      if (file) fd.append('document', file);

      const url = isEdit
        ? `${API_URL}/api/documents/organizational/${editDoc._id}`
        : `${API_URL}/api/documents/organizational`;

      const res = await axios({
        method: isEdit ? 'put' : 'post',
        url,
        data: fd,
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      return res.data;
    },
    {
      onSuccess: () => {
        toast.success(isEdit ? 'Document updated' : 'Document uploaded');
        queryClient.invalidateQueries('org-documents');
        onClose();
      },
      onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
    }
  );

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Title is required');
    if (!isEdit && !file) return toast.error('Please choose a file');
    mutation.mutate();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">
              {isEdit ? 'Edit Document' : 'Upload Organizational Document'}
            </h3>
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
              <XMarkIcon className="h-5 w-5" />
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Title *</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Bid Submission Instructions 2026"
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows="2"
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {CATEGORIES.map(c => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Visibility</label>
                <select
                  value={form.visibility}
                  onChange={(e) => setForm({ ...form, visibility: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="INTERNAL">Internal only</option>
                  <option value="PUBLIC">Public (bidders can see)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="e.g., 2026, surgery, mandatory"
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>

            {/* File input */}
            <div>
              <label className="block text-sm font-medium mb-1">
                {isEdit ? 'Replace file (optional)' : 'File *'}
              </label>
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50"
              >
                <DocumentArrowUpIcon className="h-8 w-8 text-gray-400 mx-auto mb-1" />
                <p className="text-sm text-gray-600">
                  {file ? file.name : editDoc ? editDoc.name : 'Click to choose file'}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  PDF, DOC, XLS, PPT, JPG, PNG · Max 25MB
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                onChange={(e) => setFile(e.target.files[0])}
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 border rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={mutation.isLoading}
                className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center font-medium"
              >
                {mutation.isLoading
                  ? 'Processing...'
                  : <><CheckCircleIcon className="h-5 w-5 mr-2" />{isEdit ? 'Update' : 'Upload'}</>}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OrgDocumentUploadModal;