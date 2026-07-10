import React, { useState } from 'react';
import { useQuery } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  DocumentTextIcon,
  MagnifyingGlassIcon,
  ArrowDownTrayIcon,
  EyeIcon
} from '@heroicons/react/24/outline';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const Documents = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading } = useQuery('all-documents', async () => {
    const tendersRes = await axios.get(`${API_URL}/api/tenders`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      params: { limit: 50 }
    });
    
    // Collect all documents from tenders
    const docs = [];
    tendersRes.data.data?.tenders?.forEach(tender => {
      if (tender.documents) {
        tender.documents.forEach(doc => {
          docs.push({ ...doc, tenderTitle: tender.title, tenderId: tender._id });
        });
      }
    });
    return docs;
  });

  if (isLoading) return <LoadingSpinner />;

  const filteredDocs = data?.filter(doc => 
    doc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.tenderTitle?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <DocumentTextIcon className="h-7 w-7 mr-3 text-blue-600" />
            Documents
          </h1>
          <p className="text-sm text-gray-500 mt-1">All procurement documents</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {filteredDocs.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <DocumentTextIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Documents Found</h3>
            <p className="text-gray-500">Upload documents when creating tenders or submitting bids.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredDocs.map((doc, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className="bg-white rounded-lg border border-gray-200 p-4 flex items-center justify-between hover:shadow-sm"
              >
                <div className="flex items-center space-x-3">
                  <DocumentTextIcon className="h-8 w-8 text-blue-500" />
                  <div>
                    <p className="font-medium text-gray-900">{doc.name}</p>
                    <p className="text-xs text-gray-500">{doc.tenderTitle || 'Unknown Tender'}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button className="p-2 hover:bg-gray-100 rounded-lg"><EyeIcon className="h-4 w-4 text-gray-500" /></button>
                  <button className="p-2 hover:bg-gray-100 rounded-lg"><ArrowDownTrayIcon className="h-4 w-4 text-gray-500" /></button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Documents;