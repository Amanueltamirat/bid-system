import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Tab } from '@headlessui/react';
import {
  ArrowLeftIcon,
  BuildingOfficeIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  GlobeAltIcon,
  MapPinIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  PencilIcon,
  ShieldCheckIcon,
  ExclamationCircleIcon,
  CurrencyDollarIcon,
  CalendarIcon,
  StarIcon,
  ExclamationTriangleIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { API_URL } from '../contexts/AuthContext';
import AdminDocumentManager from '../components/AdminDocumentManager';

const BidderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // ✅ ALL HOOKS MUST BE AT THE TOP - before any conditional returns
  const [showBlacklistDialog, setShowBlacklistDialog] = useState(false);
  const [blacklistReason, setBlacklistReason] = useState('');
  const [selectedTab, setSelectedTab] = useState(0);

  // Fetch bidder details
  const { 
    data: bidder, 
    isLoading, 
    isError,
    error,
    refetch 
  } = useQuery(
    ['bidder', id],
    async () => {
      const response = await axios.get(`${API_URL}/api/bidders/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data.data;
    },
    { enabled: !!id, retry: 1 }
  );

  // Verify bidder mutation
  const verifyMutation = useMutation(
    async () => {
      const response = await axios.post(`${API_URL}/api/bidders/${id}/verify`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      console.log(response.data)
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Bidder verified and activated!');
        refetch();
        queryClient.invalidateQueries('bidders');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to verify bidder');
      }
    }
  );

  // Blacklist bidder mutation
  const blacklistMutation = useMutation(
    async (reason) => {
      const response = await axios.post(`${API_URL}/api/bidders/${id}/blacklist`, { reason }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Bidder blacklisted');
        setShowBlacklistDialog(false);
        refetch();
        queryClient.invalidateQueries('bidders');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to blacklist bidder');
      }
    }
  );

  // Helper functions (not hooks)
  const getStatusBadge = (status) => {
    const badges = {
      ACTIVE: { color: 'green', icon: CheckCircleIcon, label: 'Active', bg: 'bg-green-100', text: 'text-green-800' },
      PENDING_VERIFICATION: { color: 'yellow', icon: ClockIcon, label: 'Pending Verification', bg: 'bg-yellow-100', text: 'text-yellow-800' },
      BLACKLISTED: { color: 'red', icon: ExclamationCircleIcon, label: 'Blacklisted', bg: 'bg-red-100', text: 'text-red-800' },
      INACTIVE: { color: 'gray', icon: XCircleIcon, label: 'Inactive', bg: 'bg-gray-100', text: 'text-gray-800' },
    };
    return badges[status] || badges.INACTIVE;
  };

  // ✅ NOW you can have conditional returns
  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (isError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl shadow-sm max-w-md">
          <XCircleIcon className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Failed to Load Bidder</h2>
          <p className="text-gray-500 mb-4">{error?.response?.data?.message || error?.message || 'Could not fetch bidder'}</p>
          <div className="flex justify-center space-x-3">
            <button onClick={() => refetch()} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Try Again</button>
            <button onClick={() => navigate('/bidders')} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Back</button>
          </div>
        </div>
      </div>
    );
  }

  if (!bidder) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 bg-white rounded-xl shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Bidder Not Found</h2>
          <p className="text-gray-500 mb-4">The bidder you're looking for doesn't exist or may have been deleted.</p>
          <button onClick={() => navigate('/bidders')} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Back to Bidders</button>
        </div>
      </div>
    );
  }

  // ✅ Everything below here only runs if bidder exists
  const statusBadge = getStatusBadge(bidder.status);
  const StatusIcon = statusBadge.icon;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/bidders')} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-2xl font-bold text-gray-900">{bidder.companyName}</h1>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${statusBadge.bg} ${statusBadge.text}`}>
                    <StatusIcon className="h-4 w-4 mr-1" />{statusBadge.label}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {bidder.registrationNumber} • Registered {format(new Date(bidder.registrationDate || bidder.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Link to={`/bidders/${id}/edit`} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center">
                <PencilIcon className="h-4 w-4 mr-2" />Edit
              </Link>
              {bidder.status === 'PENDING_VERIFICATION' && (
                <button onClick={() => verifyMutation.mutate()} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center">
                  <ShieldCheckIcon className="h-4 w-4 mr-2" />Verify & Activate
                </button>
              )}
              {bidder.status !== 'BLACKLISTED' && (
                <button onClick={() => setShowBlacklistDialog(true)} className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 flex items-center">
                  <ExclamationCircleIcon className="h-4 w-4 mr-2" />Blacklist
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-500">Bidder Type</p><p className="text-xl font-bold">{bidder.type?.replace(/_/g, ' ')}</p></div>
              <BuildingOfficeIcon className="h-8 w-8 text-blue-500" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-500">Years in Business</p><p className="text-xl font-bold">{bidder.performanceHistory?.yearsInBusiness || 'N/A'}</p></div>
              <CalendarIcon className="h-8 w-8 text-green-500" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-500">Annual Turnover</p><p className="text-xl font-bold">${(bidder.financialInfo?.annualTurnover || 0).toLocaleString()}</p></div>
              <CurrencyDollarIcon className="h-8 w-8 text-purple-500" />
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div><p className="text-sm text-gray-500">Credit Rating</p><p className="text-xl font-bold">{bidder.financialInfo?.creditRating || 'N/A'}</p></div>
              <StarIcon className="h-8 w-8 text-yellow-500" />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tab.Group selectedIndex={selectedTab} onChange={setSelectedTab}>
          <Tab.List className="flex space-x-1 rounded-xl bg-white p-1 shadow-sm mb-6">
            {['Overview', 'Contact', 'Certifications','Documents', 'Performance', 'Audit'].map((tab) => (
              <Tab key={tab} className={({ selected }) =>
                `w-full rounded-lg py-2.5 text-sm font-medium ${selected ? 'bg-blue-600 text-white shadow' : 'text-gray-700 hover:bg-gray-100'}`
              }>{tab}</Tab>
            ))}
          </Tab.List>

          <Tab.Panels>
            <Tab.Panel>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Company Information</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div><p className="text-sm text-gray-500">Company Name</p><p className="font-medium">{bidder.companyName}</p></div>
                      <div><p className="text-sm text-gray-500">Registration Number</p><p className="font-medium">{bidder.registrationNumber}</p></div>
                      <div><p className="text-sm text-gray-500">Tax ID</p><p className="font-medium">{bidder.taxId || 'N/A'}</p></div>
                      <div><p className="text-sm text-gray-500">Type</p><p className="font-medium">{bidder.type?.replace(/_/g, ' ')}</p></div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Categories</h3>
                    <div className="flex flex-wrap gap-2">
                      {bidder.categories?.map((cat, i) => (
                        <span key={i} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">{cat.replace(/_/g, ' ')}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">Contact</h3>
                  <div className="space-y-3">
                    <div className="flex items-center"><UserIcon className="h-5 w-5 text-gray-400 mr-2" /><span>{bidder.primaryContact?.name}</span></div>
                    <div className="flex items-center"><EnvelopeIcon className="h-5 w-5 text-gray-400 mr-2" /><span className="text-blue-600">{bidder.primaryContact?.email}</span></div>
                    <div className="flex items-center"><PhoneIcon className="h-5 w-5 text-gray-400 mr-2" /><span>{bidder.primaryContact?.phone || 'N/A'}</span></div>
                  </div>
                </div>
              </div>
            </Tab.Panel>

            <Tab.Panel>
              <div className="grid grid-cols-2 gap-6">
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">Primary Contact</h3>
                  <div className="space-y-3">
                    <div><p className="text-sm text-gray-500">Name</p><p className="font-medium">{bidder.primaryContact?.name}</p></div>
                    <div><p className="text-sm text-gray-500">Position</p><p className="font-medium">{bidder.primaryContact?.position || 'N/A'}</p></div>
                    <div><p className="text-sm text-gray-500">Email</p><p className="font-medium text-blue-600">{bidder.primaryContact?.email}</p></div>
                    <div><p className="text-sm text-gray-500">Phone</p><p className="font-medium">{bidder.primaryContact?.phone || 'N/A'}</p></div>
                  </div>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h3 className="text-lg font-semibold mb-4">Address</h3>
                  <div className="space-y-3">
                    <div><p className="text-sm text-gray-500">Street</p><p className="font-medium">{bidder.contactInfo?.address?.street || 'N/A'}</p></div>
                    <div><p className="text-sm text-gray-500">City/State</p><p className="font-medium">{bidder.contactInfo?.address?.city}, {bidder.contactInfo?.address?.state}</p></div>
                    <div><p className="text-sm text-gray-500">Country</p><p className="font-medium">{bidder.contactInfo?.address?.country}</p></div>
                  </div>
                </div>
              </div>
            </Tab.Panel>

            <Tab.Panel>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Certifications</h3>
                {bidder.certifications?.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4">
                    {bidder.certifications.map((cert, i) => (
                      <div key={i} className="border rounded-lg p-4">
                        <h4 className="font-medium">{cert.type?.replace(/_/g, ' ')}</h4>
                        <p className="text-sm text-gray-500">Number: {cert.number}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No certifications</p>
                )}
              </div>
            </Tab.Panel>

              <Tab.Panel>
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">Uploaded Documents</h3>
                      <p className="text-sm text-gray-500">
                        Verify documents submitted by this bidder
                      </p>
                    </div>
                  </div>

                  <AdminDocumentManager bidderId={id} />
                </div>
              </Tab.Panel>

            <Tab.Panel>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Performance</h3>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">{bidder.rating?.averageScore?.toFixed(1) || '0'}</p>
                    <p className="text-xs text-gray-500">Avg Rating</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-green-600">{bidder.rating?.onTimeDelivery || 0}%</p>
                    <p className="text-xs text-gray-500">On-Time Delivery</p>
                  </div>
                  <div className="text-center p-4 bg-gray-50 rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">{bidder.rating?.qualityScore || 0}%</p>
                    <p className="text-xs text-gray-500">Quality Score</p>
                  </div>
                </div>
              </div>
            </Tab.Panel>

            <Tab.Panel>
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-semibold mb-4">Audit Trail</h3>
                {bidder.auditTrail?.length > 0 ? (
                  <div className="space-y-2">
                    {bidder.auditTrail.map((entry, i) => (
                      <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
                        <ClockIcon className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-sm font-medium">{entry.action}</p>
                          <p className="text-xs text-gray-500">{format(new Date(entry.timestamp), 'MMM d, yyyy h:mm a')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No audit entries</p>
                )}
              </div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>

      {/* Blacklist Dialog */}
      <ConfirmDialog
        isOpen={showBlacklistDialog}
        onClose={() => setShowBlacklistDialog(false)}
        onConfirm={() => blacklistMutation.mutate(blacklistReason)}
        title="Blacklist Bidder"
        message="Please provide a reason:"
        confirmText="Blacklist"
        confirmColor="red"
        isLoading={blacklistMutation.isLoading}
        showReasonInput
      />
    </div>
  );
};

export default BidderDetail;