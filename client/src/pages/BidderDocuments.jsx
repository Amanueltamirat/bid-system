import React from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import { DocumentTextIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import DocumentUploader from '../components/DocumentUploader';
import { API_URL } from '../contexts/AuthContext';

// const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const BidderDocuments = () => {
  const queryClient = useQueryClient();

  const { data: docs, isLoading } = useQuery(
    ['my-documents'],
    async () => {
      const res = await axios.get(`${API_URL}/api/bidders/my-documents`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data || [];
    }
  );

  const uploadMutation = useMutation(
    async ({ file, type }) => {
      const fd = new FormData();
      fd.append('document', file);
      fd.append('type', type || 'OTHER');
      const res = await axios.post(`${API_URL}/api/bidders/my-documents`, fd, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      return res.data;
    },
    {
      onSuccess: () => { toast.success('Document uploaded'); queryClient.invalidateQueries('my-documents'); },
      onError: (err) => toast.error(err.response?.data?.message || 'Upload failed'),
    }
  );

  const updateMutation = useMutation(
    async ({ id, updates }) => {
      const res = await axios.put(`${API_URL}/api/bidders/my-documents/${id}`, updates, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data;
    },
    {
      onSuccess: () => { toast.success('Document updated'); queryClient.invalidateQueries('my-documents'); },
      onError: (err) => toast.error(err.response?.data?.message || 'Update failed'),
    }
  );

  const deleteMutation = useMutation(
    async (id) => {
      const res = await axios.delete(`${API_URL}/api/bidders/my-documents/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data;
    },
    {
      onSuccess: () => { toast.success('Document deleted'); queryClient.invalidateQueries('my-documents'); },
      onError: (err) => toast.error(err.response?.data?.message || 'Delete failed'),
    }
  );

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold flex items-center mb-2">
          <DocumentTextIcon className="h-7 w-7 mr-3 text-blue-600" />
          My Documents
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Manage your company's compliance documents
        </p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl shadow-sm p-6"
        >
          <DocumentUploader
            mode="bidder"
            documents={docs || []}
            onUpload={(file, type) => uploadMutation.mutate({ file, type })}
            onUpdate={(id, updates) => updateMutation.mutate({ id, updates })}
            onDelete={(id) => deleteMutation.mutate(id)}
          />
        </motion.div>
      </div>
    </div>
  );
};

export default BidderDocuments;