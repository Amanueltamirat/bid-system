import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQuery } from 'react-query';
import axios from 'axios';
import {
  XMarkIcon, CheckCircleIcon, DocumentTextIcon,
  DocumentArrowUpIcon, TrashIcon, BuildingOfficeIcon,
  EnvelopeIcon, LockClosedIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { API_URL } from '../contexts/AuthContext';

const SubmitBidModal = ({ isOpen, onClose, tender, onSuccess }) => {
  const [lineItems, setLineItems] = useState([]);
  const [paymentTerms, setPaymentTerms] = useState('60_DAYS');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [bidSubmitted, setBidSubmitted] = useState(false);
  const [submittedBidData, setSubmittedBidData] = useState(null);
  const fileInputRef = useRef(null);

  // ============================================
  // FETCH CURRENT USER'S BIDDER PROFILE
  // ============================================
  const { 
    data: myBidderProfile, 
    isLoading: bidderLoading,
    isError: bidderError,
    error: bidderFetchError
  } = useQuery(
    'my-bidder-profile',
    async () => {
      const response = await axios.get(`${API_URL}/api/bidders/my-profile`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    },
    { 
      enabled: isOpen,
      retry: 1
    }
  );

  // ============================================
  // CHECK EXISTING BID
  // ============================================
  const { data: existingBid, isLoading: bidCheckLoading } = useQuery(
    ['existing-bid-check', tender?._id],
    async () => {
      const response = await axios.get(`${API_URL}/api/bids/my-bid/${tender?._id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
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
          compliesWithTender: true
        }))
      );
    }
  }, [tender]);

  // ============================================
  // CHECK IF BID ALREADY EXISTS
  // ============================================
  useEffect(() => {
    if (existingBid && existingBid.status === 'SUBMITTED') {
      setBidSubmitted(true);
      setSubmittedBidData(existingBid);
    }
  }, [existingBid]);

  const updateLineItem = (index, field, value) => {
    setLineItems(prev => prev.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    ));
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
      // Validate prices
      const hasEmpty = lineItems.some(item => !item.unitPrice || parseFloat(item.unitPrice) <= 0);
      if (hasEmpty) throw new Error('Please enter prices for all items');

      // Use the logged-in user's bidder profile
      if (!myBidderProfile?._id) {
        throw new Error('No bidder profile found. Please contact admin.');
      }

      const bidData = {
        tenderId: tender._id,
        bidderId: myBidderProfile._id, // ✅ Auto-use logged-in bidder
        lineItems: lineItems.map(item => ({
          tenderItemId: item.tenderItemId,
          itemCode: item.itemCode || '',
          itemName: item.itemName || '',
          quantity: parseInt(item.quantity) || 0,
          unitPrice: parseFloat(item.unitPrice) || 0,
          taxRate: 0,
          compliesWithTender: true,
          // manufacturer: { name: item.manufacturer || 'N/A', country: 'USA' },
          manufacturer: item.manufacturer || 'N/A',
          deliverySchedule: { leadTimeDays: 30, deliveryTerms: 'FOB' }
        })),
        paymentTerms,
        validityPeriod: { validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), extensionPossible: true }
      };

      console.log('📤 Submitting bid as:', myBidderProfile.companyName);

      const response = await axios.post(`${API_URL}/api/bids`, bidData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      setBidSubmitted(true);
      setSubmittedBidData(data.data);
      toast.success('✅ Bid Submitted Successfully!');
      if (onSuccess) setTimeout(() => onSuccess(data.data), 1000);
    },
    onError: (error) => {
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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
        <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-5 rounded-t-2xl text-center">
            <div className="inline-flex p-3 bg-white/20 rounded-full mb-3">
              <CheckCircleIcon className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-xl font-bold text-white">Bid Already Submitted!</h2>
          </div>
          <div className="p-6">
            <div className="bg-gray-50 rounded-xl p-4 space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-500">Bid Number</span>
                <span className="font-semibold">{submittedBidData.bidNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Value</span>
                <span className="font-bold text-green-700">${submittedBidData.totalBidValue?.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Status</span>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-sm">{submittedBidData.status}</span>
              </div>
            </div>
            <button onClick={onClose} className="w-full py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium">
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // NO BIDDER PROFILE VIEW
  // ============================================
  if (bidderError) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full" onClick={e => e.stopPropagation()}>
          <div className="p-6 text-center">
            <BuildingOfficeIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Bidder Profile Found</h3>
            <p className="text-gray-500 mb-4">
              {bidderFetchError?.response?.data?.message || 'Your account is not linked to a bidder profile. Please contact admin.'}
            </p>
            <button onClick={onClose} className="px-6 py-2 bg-blue-600 text-white rounded-lg">Close</button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================
  // BID SUBMISSION FORM
  // ============================================
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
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
          {/* ✅ Bidder Info - LOCKED (not selectable) */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Submitting As
            </label>
            <div className="flex items-center p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <BuildingOfficeIcon className="h-6 w-6 text-blue-500 mr-3" />
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{myBidderProfile?.companyName}</p>
                <p className="text-sm text-gray-500">{myBidderProfile?.registrationNumber} • {myBidderProfile?.status}</p>
              </div>
              <LockClosedIcon className="h-5 w-5 text-gray-400" />
            </div>
            <p className="text-xs text-gray-400 mt-1">🔒 Bidder is automatically assigned from your account</p>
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
                      <p className="text-xs text-gray-500">Qty: {item.quantity} {tenderItem?.unit}</p>
                    </div>
                    <span className="text-xs text-gray-500">Budget: ${tenderItem?.estimatedBudget?.toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Unit Price ($) *</label>
                      <input type="number" step="0.01" min="0" value={item.unitPrice}
                        onChange={(e) => updateLineItem(index, 'unitPrice', e.target.value)}
                        placeholder="0.00" className="w-full px-3 py-2 border rounded-lg text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">Manufacturer</label>
                      <input type="text" value={item.manufacturer}
                        onChange={(e) => updateLineItem(index, 'manufacturer', e.target.value)}
                        placeholder="Company name" className="w-full px-3 py-2 border rounded-lg text-sm" />
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t flex justify-between">
                    <span className="text-sm text-gray-500">Item Total</span>
                    <span className="font-semibold">${itemTotal.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Payment Terms */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Payment Terms</label>
            <select value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)}
              className="w-full md:w-64 px-4 py-2 border rounded-lg text-sm">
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
                <h3 className="text-lg font-semibold">Total Bid Value</h3>
              </div>
              <span className="text-3xl font-bold text-green-600">${calculateTotal().toLocaleString()}</span>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end space-x-3">
            <button onClick={onClose} className="px-6 py-2.5 border rounded-lg hover:bg-gray-50">Cancel</button>
            <button onClick={() => submitMutation.mutate()} disabled={submitMutation.isLoading}
              className="px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center">
              {submitMutation.isLoading ? '⏳ Submitting...' : <><CheckCircleIcon className="h-5 w-5 mr-2" />Submit Bid</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SubmitBidModal


