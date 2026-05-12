import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from 'react-query';
import axios from 'axios';
import {
  XMarkIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  DocumentArrowUpIcon,
  TrashIcon,
  BuildingOfficeIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const SubmitBidModal = ({ isOpen, onClose, tender, onSuccess }) => {
  const [lineItems, setLineItems] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState('60_DAYS');
  const [selectedBidderId, setSelectedBidderId] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const fileInputRef = useRef(null);

  // ✅ Fetch available bidders
  const { data: biddersData } = useQuery(
    'available-bidders',
    async () => {
      const response = await axios.get('http://localhost:5000/api/bidders', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data || [];
    },
    { enabled: isOpen }
  );

  // Initialize line items when tender changes
  useEffect(() => {
    if (tender?.items) {
      setLineItems(
        tender.items.map(item => ({
          tenderItemId: item._id,
          itemCode: item.itemCode,
          itemName: item.itemName,
          unitPrice: '',
          quantity: item.quantity,
          manufacturer: '',
          country: 'USA',
          leadTimeDays: 30,
          compliesWithTender: true
        }))
      );
    }
  }, [tender]);

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSelectedBidderId('');
      setUploadedFiles([]);
    }
  }, [isOpen]);

  const bidders = Array.isArray(biddersData) ? biddersData : (biddersData?.data || []);

  const updateLineItem = (index, field, value) => {
    setLineItems(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
  };

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files);
    setUploadedFiles(prev => [...prev, ...files]);
  };

  const removeFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return lineItems.reduce((sum, item) => {
      return sum + ((parseFloat(item.unitPrice) || 0) * (item.quantity || 0));
    }, 0);
  };

  // Submit bid mutation
  const submitMutation = useMutation(
    async () => {
      // Validate
      if (!selectedBidderId) {
        throw new Error('Please select a bidder');
      }
      
      const hasEmpty = lineItems.some(item => !item.unitPrice || parseFloat(item.unitPrice) <= 0);
      if (hasEmpty) {
        throw new Error('Please enter prices for all items');
      }

      const bidData = {
        tenderId: tender._id,
        bidderId: selectedBidderId,  // ✅ Use selected bidder
        lineItems: lineItems.map(item => ({
          tenderItemId: item.tenderItemId,
          itemCode: item.itemCode,
          itemName: item.itemName,
          unitPrice: parseFloat(item.unitPrice),
          quantity: item.quantity,
          leadTimeDays: parseInt(item.leadTimeDays) || 30,
          // leadTimeDays: parseInt(item.leadTimeDays),
          compliesWithTender: item.compliesWithTender,
          manufacturer: { name: item.manufacturer || 'N/A', country: item.country || 'Ethiopia' },
          deliverySchedule: { 
        leadTimeDays: parseInt(item.leadTimeDays) || 30,
        deliveryTerms: 'FOB'
        },
         qualityMetrics: { 
        shelfLife: {
          manufacturingDate: new Date('2024-01-01'),
          expiryDate: new Date('2027-01-01'),
          remainingMonths: 24,
          remainingPercent: 80,
          compliesWithRequirement: true
        },
        warrantyMonths: 12
      },
      regulatoryInfo: {},
        })),
          
        paymentTerms,
        validityPeriod: { 
          validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 
          extensionPossible: true 
        }
      };

      const response = await axios.post('http://localhost:5000/api/bids', bidData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    {
      onSuccess: (data) => {
        toast.success('Bid submitted successfully!');
        onSuccess?.();
        onClose();
      },
      onError: (error) => {
        const message = error.response?.data?.message || error.message;
        toast.error(message);
      }
    }
  );

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-4 rounded-t-2xl sticky top-0 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <DocumentTextIcon className="h-6 w-6 text-white mr-3" />
                <div>
                  <h2 className="text-xl font-bold text-white">Submit Bid</h2>
                  <p className="text-green-100 text-sm">{tender?.tenderNumber} - {tender?.title}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
                <XMarkIcon className="h-5 w-5 text-white" />
              </button>
            </div>
          </div>

          <div className="p-6">
            {/* ✅ Bidder Selection - IMPORTANT */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Bidder <span className="text-red-500">*</span>
              </label>
              {bidders.length === 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <BuildingOfficeIcon className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">No bidders available</p>
                      <p className="text-xs text-yellow-700 mt-1">
                        Please register bidders first or run the seed data.
                      </p>
                      <button
                        onClick={() => {
                          onClose();
                          window.location.href = '/bidders/register';
                        }}
                        className="mt-2 text-sm text-blue-600 hover:text-blue-700 underline"
                      >
                        Register a Bidder →
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <select
                  value={selectedBidderId}
                  onChange={(e) => setSelectedBidderId(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Select a Bidder --</option>
                  {bidders
                    .filter(b => b.status === 'ACTIVE')
                    .map(bidder => (
                      <option key={bidder._id} value={bidder._id}>
                        {bidder.companyName} ({bidder.registrationNumber})
                      </option>
                    ))
                  }
                </select>
              )}
            </div>

            {/* Tender Info */}
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Department:</span>{' '}
                  <span className="font-medium">{tender?.department}</span>
                </div>
                <div>
                  <span className="text-gray-500">Items:</span>{' '}
                  <span className="font-medium">{tender?.items?.length}</span>
                </div>
                <div>
                  <span className="text-gray-500">Budget:</span>{' '}
                  <span className="font-medium">${tender?.totalEstimatedValue?.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Line Items */}
            <h3 className="font-semibold text-gray-900 mb-4">Line Items Pricing</h3>
            <div className="space-y-4 mb-6">
              {lineItems.map((item, index) => {
                const tenderItem = tender?.items?.[index];
                const itemTotal = (parseFloat(item.unitPrice) || 0) * (item.quantity || 0);
                
                return (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h4 className="font-medium text-gray-900">{tenderItem?.itemName}</h4>
                        <p className="text-xs text-gray-500">
                          Code: {tenderItem?.itemCode} | Qty: {item.quantity} {tenderItem?.unit}
                        </p>
                      </div>
                      <span className="text-xs text-gray-500">
                        Budget: ${tenderItem?.estimatedBudget?.toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Unit Price ($) <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => updateLineItem(index, 'unitPrice', e.target.value)}
                          placeholder="0.00"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Manufacturer
                        </label>
                        <input
                          type="text"
                          value={item.manufacturer}
                          onChange={(e) => updateLineItem(index, 'manufacturer', e.target.value)}
                          placeholder="Company name"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t flex justify-between items-center">
                      <label className="flex items-center text-sm">
                        <input
                          type="checkbox"
                          checked={item.compliesWithTender}
                          onChange={(e) => updateLineItem(index, 'compliesWithTender', e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 mr-2"
                        />
                        Complies with specifications
                      </label>
                      <span className="font-semibold">Item Total: ${itemTotal.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* File Upload */}
            <div className="mb-6">
              <h3 className="font-semibold text-gray-900 mb-3">Compliance Documents (Optional)</h3>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                <DocumentArrowUpIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">Upload supporting documents</p>
                <button 
                  onClick={() => fileInputRef.current?.click()} 
                  className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                >
                  Select Files
                </button>
                <input ref={fileInputRef} type="file" multiple onChange={handleFileSelect} className="hidden" />
                <p className="text-xs text-gray-500 mt-2">PDF, DOC, XLS, JPG, PNG (Max 10MB each)</p>
              </div>
              {uploadedFiles.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {uploadedFiles.map((file, i) => (
                    <li key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg text-sm">
                      <span>{file.name} ({(file.size / 1024).toFixed(1)} KB)</span>
                      <button onClick={() => removeFile(i)} className="text-red-500">
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Payment Terms */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms</label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full md:w-64 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="100%_ADVANCE">100% Advance</option>
                <option value="30_DAYS">Net 30 Days</option>
                <option value="60_DAYS">Net 60 Days</option>
                <option value="90_DAYS">Net 90 Days</option>
                <option value="CONSIGNMENT">Consignment</option>
              </select>
            </div>

            {/* Total */}
            <div className="bg-green-50 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Total Bid Value</h3>
                  <p className="text-sm text-gray-600">{uploadedFiles.length} document(s) attached</p>
                </div>
                <span className="text-3xl font-bold text-green-600">
                  ${calculateTotal().toLocaleString()}
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end space-x-3">
              <button onClick={onClose} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancel
              </button>
              <button
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isLoading || !selectedBidderId}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center"
              >
                {submitMutation.isLoading ? (
                  'Submitting...'
                ) : (
                  <>
                    <CheckCircleIcon className="h-5 w-5 mr-2" />
                    Submit Bid
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SubmitBidModal;