import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import { useForm, useFieldArray } from 'react-hook-form';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  DocumentTextIcon,
  CurrencyDollarIcon,
  TruckIcon,
  CheckCircleIcon,
  PlusIcon,
  TrashIcon,
  DocumentArrowUpIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const SubmitBid = () => {
  const { id } = useParams(); // Tender ID
  const navigate = useNavigate();
  const [uploadedDocs, setUploadedDocs] = useState([]);

  // Fetch tender details
  const { data: tender, isLoading } = useQuery(
    ['tender-for-bid', id],
    async () => {
      const response = await axios.get(`${API_URL}/api/tenders/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    },
    { enabled: !!id }
  );

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm({
    defaultValues: {
      lineItems: tender?.items?.map(item => ({
        tenderItemId: item._id,
        itemCode: item.itemCode,
        itemName: item.itemName,
        unitPrice: '',
        quantity: item.quantity,
        manufacturer: '',
        country: '',
        leadTimeDays: 30,
        compliesWithTender: true
      })) || []
    }
  });

  const { fields } = useFieldArray({ control, name: 'lineItems' });

  // Submit bid mutation
  const submitBidMutation = useMutation(
    async (data) => {
      const bidData = {
        tenderId: id,
        bidderId: '69ea0bb0bf8d6753b83af465', // Replace with actual bidder ID from auth
        lineItems: data.lineItems.map(item => ({
          tenderItemId: item.tenderItemId,
          itemCode: item.itemCode,
          itemName: item.itemName,
          unitPrice: parseFloat(item.unitPrice),
          quantity: item.quantity,
          leadTimeDays: parseInt(item.leadTimeDays),
          compliesWithTender: item.compliesWithTender,
          manufacturer: {
            name: item.manufacturer,
            country: item.country
          }
        })),
        paymentTerms: data.paymentTerms || '60_DAYS',
        validityPeriod: {
          validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          extensionPossible: true
        }
      };

      const response = await axios.post(`${API_URL}/api/bids`, bidData, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        }
      });
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Bid submitted successfully!');
        navigate(`/tenders/${id}`);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to submit bid');
      }
    }
  );

  const onSubmit = (data) => {
    // Validate all prices are filled
    const hasEmptyPrices = data.lineItems.some(item => !item.unitPrice || item.unitPrice <= 0);
    if (hasEmptyPrices) {
      toast.error('Please fill in all unit prices');
      return;
    }
    submitBidMutation.mutate(data);
  };

  const calculateTotal = () => {
    const items = watch('lineItems') || [];
    return items.reduce((sum, item) => {
      const price = parseFloat(item.unitPrice) || 0;
      return sum + (price * item.quantity);
    }, 0);
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Submit Bid</h1>
                <p className="text-sm text-gray-500">
                  {tender?.tenderNumber} - {tender?.title}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Tender Summary */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Tender Summary</h2>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-500">Department</p>
                <p className="font-medium">{tender?.department}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Items</p>
                <p className="font-medium">{tender?.items?.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Budget</p>
                <p className="font-medium">${tender?.totalEstimatedValue?.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Deadline</p>
                <p className="font-medium text-red-600">
                  {new Date(tender?.timeline?.submissionDeadline).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Line Items Pricing</h2>
            
            <div className="space-y-4">
              {fields.map((field, index) => {
                const tenderItem = tender?.items?.[index];
                return (
                  <div key={field.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-medium">{tenderItem?.itemName}</h3>
                        <p className="text-sm text-gray-500">
                          Code: {tenderItem?.itemCode} | Qty: {tenderItem?.quantity} {tenderItem?.unit}
                        </p>
                      </div>
                      <span className="text-sm text-gray-500">
                        Budget: ${tenderItem?.estimatedBudget?.toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Unit Price ($) <span className="text-red-500">*</span>
                        </label>
                        <input
                          {...register(`lineItems.${index}.unitPrice`, { required: true, min: 0 })}
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Manufacturer
                        </label>
                        <input
                          {...register(`lineItems.${index}.manufacturer`)}
                          type="text"
                          placeholder="Company name"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Country of Origin
                        </label>
                        <input
                          {...register(`lineItems.${index}.country`)}
                          type="text"
                          placeholder="e.g., USA"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Lead Time (Days)
                        </label>
                        <input
                          {...register(`lineItems.${index}.leadTimeDays`)}
                          type="number"
                          min="1"
                          className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="mt-3 flex items-center">
                      <input
                        type="checkbox"
                        {...register(`lineItems.${index}.compliesWithTender`)}
                        defaultChecked={true}
                        className="rounded border-gray-300 text-blue-600 mr-2"
                      />
                      <span className="text-sm text-gray-600">
                        Complies with tender specifications
                      </span>
                    </div>

                    {/* Calculated total */}
                    <div className="mt-3 pt-3 border-t text-right">
                      <span className="text-sm text-gray-500">Total: </span>
                      <span className="font-semibold">
                        ${((parseFloat(watch(`lineItems.${index}.unitPrice`)) || 0) * (tenderItem?.quantity || 0)).toLocaleString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Terms */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Payment Terms</h2>
            <select
              {...register('paymentTerms')}
              className="w-full md:w-64 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="100%_ADVANCE">100% Advance</option>
              <option value="30_DAYS">Net 30 Days</option>
              <option value="60_DAYS">Net 60 Days</option>
              <option value="90_DAYS">Net 90 Days</option>
              <option value="CONSIGNMENT">Consignment</option>
            </select>
          </div>

          {/* Total Summary */}
          <div className="bg-blue-50 rounded-xl p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Total Bid Value</h3>
                <p className="text-sm text-gray-600">Sum of all line items</p>
              </div>
              <span className="text-3xl font-bold text-blue-600">
                ${calculateTotal().toLocaleString()}
              </span>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitBidMutation.isLoading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center"
            >
              {submitBidMutation.isLoading ? (
                <>Submitting...</>
              ) : (
                <>
                  <CheckCircleIcon className="h-5 w-5 mr-2" />
                  Submit Bid
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubmitBid;