import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from 'react-query';
import axios from 'axios';
import {
  XMarkIcon, CheckCircleIcon, DocumentTextIcon,
  DocumentArrowUpIcon, TrashIcon, BuildingOfficeIcon,
  CurrencyDollarIcon, EnvelopeIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

const SubmitBidModal = ({ isOpen, onClose, tender, onSuccess }) => {
  const [lineItems, setLineItems] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState('60_DAYS');
  const [selectedBidderId, setSelectedBidderId] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [bidSubmitted, setBidSubmitted] = useState(false);
  const [submittedBidData, setSubmittedBidData] = useState(null);
  const fileInputRef = useRef(null);

  // ============================================
  // FETCH BIDDERS (for bidder selection)
  // ============================================
  const { data: biddersData } = useQuery(
    'available-bidders',
    async () => {
      const response = await axios.get(`${API_URL}/api/bidders`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      console.log(response.data)
      return response.data || [];
    },
    { enabled: isOpen }
  );

  // ============================================
  // CHECK IF BID ALREADY SUBMITTED
  // ============================================
  const { data: existingBid } = useQuery(
    ['existing-bid', tender?._id],
    async () => {
      const response = await axios.get(`${API_URL}/api/bids/my-bid/${tender?._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      console.log(response)
      return response.data.data;
    },
    { enabled: isOpen && !!tender?._id }
  );

  // ============================================
  // INITIALIZE LINE ITEMS
  // ============================================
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
          country: 'ETH',
          leadTimeDays: 30,
          compliesWithTender: true
        }))
      );
    }
  }, [tender]);

  // ============================================
  // RESET WHEN MODAL CLOSES
  // ============================================
  useEffect(() => {
    if (!isOpen) {
      setSelectedBidderId('');
      setUploadedFiles([]);
      setBidSubmitted(false);
      setSubmittedBidData(null);
    }
  }, [isOpen]);

  // ============================================
  // CHECK IF BID ALREADY EXISTS
  // ============================================
  useEffect(() => {
    if (existingBid && existingBid.status === 'SUBMITTED') {
      setBidSubmitted(true);
      setSubmittedBidData(existingBid);
    }
  }, [existingBid]);

  const bidders = Array.isArray(biddersData) ? biddersData : (biddersData?.data || []);

  // ============================================
  // HANDLERS
  // ============================================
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

  // ============================================
  // SUBMIT BID MUTATION
  // ============================================
  const submitMutation = useMutation({
    mutationFn: async () => {
      // Validate
      if (!selectedBidderId) throw new Error('Please select a bidder');
      
      const hasEmpty = lineItems.some(item => !item.unitPrice || parseFloat(item.unitPrice) <= 0);
      if (hasEmpty) throw new Error('Please enter prices for all items');

      const bidData = {
        tenderId: tender._id,
        bidderId: selectedBidderId,
        lineItems: lineItems.map(item => ({
          tenderItemId: item.tenderItemId,
          itemCode: item.itemCode,
          itemName: item.itemName,
          unitPrice: parseFloat(item.unitPrice),
          quantity: item.quantity,
          leadTimeDays: parseInt(item.leadTimeDays) || 30,
          compliesWithTender: item.compliesWithTender,
          manufacturer: { 
            name: item.manufacturer || 'N/A', 
            country: item.country || 'USA' 
          },
          deliverySchedule: {
            leadTimeDays: parseInt(item.leadTimeDays) || 30,
            deliveryTerms: 'FOB'
          }
        })),
        paymentTerms,
        validityPeriod: { 
          validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), 
          extensionPossible: true 
        }
      };

      console.log('📤 Submitting bid:', { tenderId: tender._id, bidderId: selectedBidderId, items: lineItems.length });

      const response = await axios.post(`${API_URL}/api/bids`, bidData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      console.log('✅ Bid submitted:', data);
      
      // Set submitted state
      setBidSubmitted(true);
      setSubmittedBidData(data.data);
      
      // Show success toast with details
      toast.success('✅ Bid Submitted Successfully!', { duration: 3000 });
      
      // Show detailed confirmation
      setTimeout(() => {
        toast.success(
          `📋 Bid #${data.data?.bidNumber}\n💰 Total: $${data.data?.totalBidValue?.toLocaleString()}\n📧 Confirmation email sent!`,
          { duration: 6000 }
        );
      }, 500);
      
      // Call onSuccess callback
      if (onSuccess) {
        setTimeout(() => onSuccess(data.data), 1000);
      }
    },
    onError: (error) => {
      console.error('❌ Submit error:', error);
      const message = error.response?.data?.message || error.message || 'Failed to submit bid';
      toast.error('❌ ' + message);
    }
  });

  if (!isOpen) return null;

  // ============================================
  // ALREADY SUBMITTED VIEW
  // ============================================
  if (bidSubmitted && submittedBidData) {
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
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-linear-to-r from-green-500 to-emerald-600 px-6 py-5 rounded-t-2xl text-center">
              <div className="inline-flex p-3 bg-white/20 rounded-full mb-3">
                <CheckCircleIcon className="h-8 w-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">Bid Submitted!</h2>
              <p className="text-green-100 text-sm mt-1">Your bid has been received successfully</p>
            </div>

            {/* Bid Details */}
            <div className="p-6">
              <div className="bg-gray-50 rounded-xl p-4 space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-gray-500">Bid Number</span>
                  <span className="font-semibold">{submittedBidData.bidNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Tender</span>
                  <span className="font-medium text-right">{tender?.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Value</span>
                  <span className="font-bold text-green-700 text-lg">${submittedBidData.totalBidValue?.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Items Priced</span>
                  <span>{submittedBidData.lineItems?.length || lineItems.length} items</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">SUBMITTED</span>
                </div>
              </div>

              {/* Score Preview (if available) */}
              {submittedBidData.totalWeightedScore > 0 && (
                <div className="bg-blue-50 rounded-xl p-4 mb-6">
                  <h4 className="font-semibold text-blue-900 mb-2">Initial Scores</h4>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="bg-white rounded p-2">
                      <p className="text-xs text-gray-500">Technical</p>
                      <p className="font-bold text-blue-700">{submittedBidData.technicalScore?.toFixed(0)}%</p>
                    </div>
                    <div className="bg-white rounded p-2">
                      <p className="text-xs text-gray-500">Financial</p>
                      <p className="font-bold text-green-700">{submittedBidData.financialScore?.toFixed(0)}%</p>
                    </div>
                    <div className="bg-white rounded p-2">
                      <p className="text-xs text-gray-500">Delivery</p>
                      <p className="font-bold text-yellow-700">{submittedBidData.deliveryScore?.toFixed(0)}%</p>
                    </div>
                    <div className="bg-white rounded p-2">
                      <p className="text-xs text-gray-500">Compliance</p>
                      <p className="font-bold text-purple-700">{submittedBidData.complianceScore?.toFixed(0)}%</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 text-sm text-yellow-800">
                <EnvelopeIcon className="h-4 w-4 inline mr-1" />
                A confirmation email will be sent to your registered email address.
              </div>

              <button
                onClick={onClose}
                className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  // ============================================
  // BID SUBMISSION FORM
  // ============================================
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
          <div className="bg-linear-to-r from-green-500 to-emerald-600 px-6 py-4 rounded-t-2xl sticky top-0 z-10">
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
            {/* Bidder Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Bidder <span className="text-red-500">*</span>
              </label>
              {bidders.length === 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <BuildingOfficeIcon className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-yellow-800">No registered bidders</p>
                      <p className="text-xs text-yellow-700 mt-1">Please register as a bidder first.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <select
                  value={selectedBidderId}
                  onChange={(e) => setSelectedBidderId(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="">-- Select a Bidder --</option>
                  {bidders.filter(b => b.status === 'ACTIVE').map(bidder => (
                    <option key={bidder._id} value={bidder._id}>
                      {bidder.companyName} ({bidder.registrationNumber})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Tender Info */}
            <div className="bg-blue-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-gray-500">Department:</span> <span className="font-medium">{tender?.department}</span></div>
                <div><span className="text-gray-500">Items:</span> <span className="font-medium">{tender?.items?.length}</span></div>
                <div><span className="text-gray-500">Deadline:</span> <span className="font-medium text-red-600">{new Date(tender?.timeline?.submissionDeadline).toLocaleDateString()}</span></div>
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
                        <p className="text-xs text-gray-500">Code: {tenderItem?.itemCode} | Qty: {item.quantity} {tenderItem?.unit}</p>
                      </div>
                      <span className="text-xs text-gray-500">Budget: ${tenderItem?.estimatedBudget?.toLocaleString()}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Unit Price ($) *</label>
                        <input type="number" step="0.01" min="0" value={item.unitPrice}
                          onChange={(e) => updateLineItem(index, 'unitPrice', e.target.value)}
                          placeholder="0.00" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Manufacturer</label>
                        <input type="text" value={item.manufacturer}
                          onChange={(e) => updateLineItem(index, 'manufacturer', e.target.value)}
                          placeholder="Company name" className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Lead Time (Days)</label>
                        <input type="number" min="1" value={item.leadTimeDays}
                          onChange={(e) => updateLineItem(index, 'leadTimeDays', e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t flex justify-between items-center">
                      <label className="flex items-center text-sm">
                        <input type="checkbox" checked={item.compliesWithTender}
                          onChange={(e) => updateLineItem(index, 'compliesWithTender', e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 mr-2" />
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
                <button onClick={() => fileInputRef.current?.click()} className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700">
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
                      <button onClick={() => removeFile(i)} className="text-red-500"><TrashIcon className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Payment Terms */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms</label>
              <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full md:w-64 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm">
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
                <span className="text-3xl font-bold text-green-600">${calculateTotal().toLocaleString()}</span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end space-x-3">
              <button onClick={onClose} className="px-6 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium text-sm">
                Cancel
              </button>
              <button
                onClick={() => submitMutation.mutate()}
                disabled={submitMutation.isLoading || !selectedBidderId}
                className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium text-sm flex items-center"
              >
                {submitMutation.isLoading ? (
                  <>⏳ Submitting...</>
                ) : (
                  <><CheckCircleIcon className="h-5 w-5 mr-2" />Submit Bid</>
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