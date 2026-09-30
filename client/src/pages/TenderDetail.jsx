import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, PencilIcon, DocumentTextIcon, CalendarIcon,
  CurrencyDollarIcon, BuildingOfficeIcon, CheckCircleIcon,
  ClockIcon, XCircleIcon, UserGroupIcon, DocumentArrowDownIcon,
  PlayIcon, StopIcon, SparklesIcon, ChartBarIcon, TrophyIcon,
} from '@heroicons/react/24/outline';
import { Tab } from '@headlessui/react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

import LoadingSpinner from '../components/LoadingSpinner';
import DocumentViewer from '../components/DocumentViewer';
import CommitteeVotes from '../components/CommitteeVotes';
import CommitteeManager from '../components/CommitteeManager';
import AuditTrail from '../components/AuditTrail';
import AIAnalysisCard from '../components/AIAnalysisCard';
import ConfirmDialog from '../components/ConfirmDialog';
import SubmitBidModal from '../components/SubmitBidModal';
import ActionMenu from '../components/ActionMenu';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const TenderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showAwardDialog, setShowAwardDialog] = useState(false);
  const [showSubmitBid, setShowSubmitBid] = useState(false);
  const [selectedTab, setSelectedTab] = useState(0);
  const [awardedBidId, setAwardedBidId] = useState(null);

  const {
    canEditTender, canPublishTender, canSubmitBid,
    canStartEvaluation, canViewEvaluation, canAwardTender,
  } = useAuth();

  const { data: tender, isLoading, refetch } = useQuery(['tender', id], async () => {
    const res = await axios.get(`${API_URL}/api/tenders/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data.data;
  }, { enabled: !!id });

  const { data: bids } = useQuery(['bids', id], async () => {
    const res = await axios.get(`${API_URL}/api/bids/tender/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data.data;
  }, { enabled: !!id && tender?.status !== 'DRAFT' });

  const startEvaluationMutation = useMutation(async () => {
    const res = await axios.post(`${API_URL}/api/tenders/${id}/start-evaluation`, {}, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data;
  }, {
    onSuccess: (data) => { toast.success(`Evaluation started! ${data.data?.bidsEvaluated || 0} bids scored.`); refetch(); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const publishMutation = useMutation(async () => {
    const res = await axios.post(`${API_URL}/api/tenders/${id}/publish`, {}, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data;
  }, {
    onSuccess: () => { toast.success('Tender published!'); refetch(); setShowPublishDialog(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const cancelMutation = useMutation(async (reason) => {
    const res = await axios.post(`${API_URL}/api/tenders/${id}/cancel`, { reason }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data;
  }, {
    onSuccess: () => { toast.success('Tender cancelled'); refetch(); setShowCancelDialog(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const awardMutation = useMutation(async () => {
    const res = await axios.post(`${API_URL}/api/tenders/${id}/award`, {
      awardedBids: [{ bidId: awardedBidId }],
      committeeDecision: 'Awarded by department head',
    }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
    return res.data;
  }, {
    onSuccess: () => { toast.success('🏆 Tender awarded!'); refetch(); setShowAwardDialog(false); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const getStatusBadge = (status) => {
    const badges = {
      DRAFT: { color: 'gray', icon: DocumentTextIcon, label: 'Draft' },
      PUBLISHED: { color: 'blue', icon: PlayIcon, label: 'Published' },
      CLOSED: { color: 'orange', icon: ClockIcon, label: 'Closed' },
      UNDER_EVALUATION: { color: 'yellow', icon: ClockIcon, label: 'Under Evaluation' },
      AWARDED: { color: 'green', icon: CheckCircleIcon, label: 'Awarded' },
      COMPLETED: { color: 'purple', icon: CheckCircleIcon, label: 'Completed' },
      CANCELLED: { color: 'red', icon: XCircleIcon, label: 'Cancelled' },
    };
    return badges[status] || badges.DRAFT;
  };

  const handleExport = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/tenders/${id}/export`, {
        responseType: 'blob',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `tender-${tender?.tenderNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      toast.success('Exported!');
    } catch { toast.error('Export failed'); }
  };

  const generateAIAnalysis = async () => {
    try {
      await axios.post(`${API_URL}/api/ai/analyze-tender/${id}`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      toast.success('AI analysis generated');
      refetch();
    } catch { toast.error('AI analysis failed'); }
  };

  if (isLoading) return <LoadingSpinner />;
  if (!tender) return <div className="text-center py-12 text-gray-500">Tender not found</div>;

  const statusBadge = getStatusBadge(tender.status);
  const StatusIcon = statusBadge.icon;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ─── HEADER ─── */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate('/tenders')} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center space-x-3">
                  <h1 className="text-2xl font-bold text-gray-900">{tender.title}</h1>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-${statusBadge.color}-100 text-${statusBadge.color}-800`}>
                    <StatusIcon className="h-3 w-3 mr-1" />
                    {statusBadge.label}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  {tender.tenderNumber} • Created by {tender.createdBy?.fullName} on {format(new Date(tender.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            </div>

            {/* ─── CONSOLIDATED ACTION BUTTONS ─── */}
            <div className="flex items-center space-x-2">
              {/* DRAFT */}
              {tender.status === 'DRAFT' && (
                <>
                  {canPublishTender && (
                    <button onClick={() => setShowPublishDialog(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center">
                      <PlayIcon className="h-4 w-4 mr-2" />Publish
                    </button>
                  )}
                  <ActionMenu items={[
                    canEditTender && { label: 'Edit Tender', icon: PencilIcon, onClick: () => navigate(`/tenders/${id}/edit`) },
                    { divider: true },
                    { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                    { label: 'Generate AI Analysis', icon: SparklesIcon, onClick: generateAIAnalysis },
                  ].filter(Boolean)} />
                </>
              )}

              {/* PUBLISHED */}
              {tender.status === 'PUBLISHED' && (
                <>
                  {canStartEvaluation ? (
                    <button onClick={() => startEvaluationMutation.mutate()} className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center">
                      <CheckCircleIcon className="h-4 w-4 mr-2" />Start Evaluation
                    </button>
                  ) : canSubmitBid ? (
                    <button onClick={() => setShowSubmitBid(true)} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center">
                      <DocumentTextIcon className="h-4 w-4 mr-2" />Submit Bid
                    </button>
                  ) : null}
                  <ActionMenu items={[
                    canSubmitBid && canStartEvaluation && { label: 'Submit Bid', icon: DocumentTextIcon, onClick: () => setShowSubmitBid(true) },
                    (canPublishTender || canEditTender) && { label: 'Cancel Tender', icon: StopIcon, danger: true, onClick: () => setShowCancelDialog(true) },
                    { divider: true },
                    { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                    { label: 'Generate AI Analysis', icon: SparklesIcon, onClick: generateAIAnalysis },
                  ].filter(Boolean)} />
                </>
              )}

              {/* CLOSED */}
              {tender.status === 'CLOSED' && (
                <>
                  <div className="px-4 py-2 bg-orange-100 text-orange-800 rounded-lg flex items-center">
                    <ClockIcon className="h-4 w-4 mr-2" />Bidding Closed
                  </div>
                  <ActionMenu items={[
                    canStartEvaluation && { label: 'Start Evaluation', icon: CheckCircleIcon, onClick: () => startEvaluationMutation.mutate() },
                    { divider: true },
                    { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                  ].filter(Boolean)} />
                </>
              )}

              {/* UNDER EVALUATION */}
              {tender.status === 'UNDER_EVALUATION' && (
                <>
                  {canAwardTender ? (
                    <button onClick={() => setShowAwardDialog(true)} className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 flex items-center">
                      <TrophyIcon className="h-4 w-4 mr-2" />Award Tender
                    </button>
                  ) : canViewEvaluation ? (
                    <button onClick={() => navigate(`/tenders/${id}/comparison`)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center">
                      <ChartBarIcon className="h-4 w-4 mr-2" />Compare Bids
                    </button>
                  ) : null}
                  <ActionMenu items={[
                    canAwardTender && canViewEvaluation && { label: 'Compare Bids', icon: ChartBarIcon, onClick: () => navigate(`/tenders/${id}/comparison`) },
                    { divider: true },
                    { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                    { label: 'Generate AI Analysis', icon: SparklesIcon, onClick: generateAIAnalysis },
                  ].filter(Boolean)} />
                </>
              )}

              {/* AWARDED / COMPLETED */}
              {(tender.status === 'AWARDED' || tender.status === 'COMPLETED') && (
                <>
                  <button onClick={() => navigate(`/tenders/${id}/winners`)} className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 flex items-center">
                    <TrophyIcon className="h-4 w-4 mr-2" />View Winners
                  </button>
                  <ActionMenu items={[
                    { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                  ]} />
                </>
              )}

              {/* CANCELLED */}
              {tender.status === 'CANCELLED' && (
                <ActionMenu items={[
                  { label: 'Export Tender', icon: DocumentArrowDownIcon, onClick: handleExport },
                ]} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ─── QUICK STATS ─── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Items', value: tender.items?.length || 0, icon: DocumentTextIcon, color: 'text-blue-500' },
            { label: 'Estimated Value', value: `$${tender.totalEstimatedValue?.toLocaleString() || 0}`, icon: CurrencyDollarIcon, color: 'text-green-500' },
            { label: 'Bids Received', value: bids?.length || 0, icon: BuildingOfficeIcon, color: 'text-purple-500' },
            { label: 'Days Remaining', value: tender.timeline?.submissionDeadline ? Math.max(0, Math.ceil((new Date(tender.timeline.submissionDeadline) - new Date()) / (1000 * 60 * 60 * 24))) : '-', icon: CalendarIcon, color: 'text-orange-500' },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between">
              <div><p className="text-sm text-gray-500">{stat.label}</p><p className="text-2xl font-bold">{stat.value}</p></div>
              <stat.icon className={`h-8 w-8 ${stat.color}`} />
            </div>
          ))}
        </div>

        {/* ─── TABS ─── */}
        <Tab.Group selectedIndex={selectedTab} onChange={setSelectedTab}>
          <Tab.List className="flex space-x-1 rounded-xl bg-white p-1 shadow-sm mb-6">
            {['Overview', 'Items', 'Bids', 'Documents', 'Committee', 'Audit Trail'].map(tab => (
              <Tab key={tab} className={({ selected }) =>
                `w-full rounded-lg py-2.5 text-sm font-medium ${selected ? 'bg-blue-600 text-white shadow' : 'text-gray-700 hover:bg-gray-100'}`
              }>{tab}</Tab>
            ))}
          </Tab.List>

          <Tab.Panels>
            {/* OVERVIEW */}
            <Tab.Panel>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Description</h3>
                    <p className="text-gray-700 whitespace-pre-wrap">{tender.description || 'No description provided.'}</p>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Timeline</h3>
                    <div className="space-y-3">
                      {Object.entries(tender.timeline || {}).map(([key, value]) => value && (
                        <div key={key} className="flex justify-between py-2 border-b last:border-0">
                          <span className="text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                          <span className="font-medium">{format(new Date(value), 'MMMM d, yyyy')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Evaluation Criteria</h3>
                    <div className="space-y-3">
                      {Object.entries(tender.evaluationCriteria || {}).map(([key, value]) => (
                        <div key={key}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                            <span className="font-medium">{value}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${value}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Department</h3>
                    <div className="flex items-center">
                      <BuildingOfficeIcon className="h-10 w-10 text-gray-400 mr-3" />
                      <div>
                        <p className="font-medium">{tender.department}</p>
                        <p className="text-sm text-gray-500">{tender.category} Tender</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl shadow-sm p-6">
                    <h3 className="text-lg font-semibold mb-4">Committee</h3>
                    <div className="space-y-2">
                      {tender.committeeMembers?.map((m, i) => (
                        <div key={i} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-blue-700">{m.user?.fullName?.charAt(0)}</span>
                            </div>
                            <div className="ml-3">
                              <p className="text-sm font-medium">{m.user?.fullName}</p>
                              <p className="text-xs text-gray-500">{m.role}</p>
                            </div>
                          </div>
                          {m.hasVoted && (
                            <span className={`text-xs px-2 py-1 rounded ${
                              m.vote === 'APPROVE' ? 'bg-green-100 text-green-800' :
                              m.vote === 'REJECT' ? 'bg-red-100 text-red-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>{m.vote}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  {tender.aiAnalysis && <AIAnalysisCard analysis={tender.aiAnalysis} />}
                </div>
              </div>
            </Tab.Panel>

            {/* ITEMS */}
            <Tab.Panel>
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Item Code', 'Description', 'Category', 'Quantity', 'Unit', 'Est. Budget', 'FDA Class'].map(h => (
                          <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {tender.items?.map((item, i) => (
                        <motion.tr key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className="hover:bg-gray-50">
                          <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.itemCode}</td>
                          <td className="px-6 py-4">
                            <p className="font-medium text-sm">{item.itemName}</p>
                            <p className="text-xs text-gray-500">{item.specifications?.technical?.substring(0, 80)}...</p>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">{item.category?.replace(/_/g, ' ')}</td>
                          <td className="px-6 py-4 text-sm">{item.quantity}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{item.unit}</td>
                          <td className="px-6 py-4 text-sm">${item.estimatedBudget?.toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-gray-500">{item.regulatoryRequirements?.fdaClass?.replace(/_/g, ' ')}</td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Tab.Panel>

            {/* BIDS */}
            <Tab.Panel>
              {bids && bids.length > 0 ? (
                <div className="space-y-3">
                  {bids.map(bid => (
                    <div key={bid._id} className="bg-white border rounded-lg p-5 hover:shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold text-lg">{bid.bidder?.companyName || 'Unknown'}</h4>
                          <p className="text-sm text-gray-500">Bid #{bid.bidNumber}</p>
                          <div className="flex items-center space-x-4 mt-2">
                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">T:{bid.technicalScore?.toFixed(0)||0}</span>
                            <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">F:{bid.financialScore?.toFixed(0)||0}</span>
                            <span className="text-xs px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded">D:{bid.deliveryScore?.toFixed(0)||0}</span>
                            <span className="text-xs px-2 py-0.5 bg-purple-100 text-purple-700 rounded">C:{bid.complianceScore?.toFixed(0)||0}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold">${bid.totalBidValue?.toLocaleString()}</p>
                          <p className="text-sm font-semibold text-blue-600">{bid.totalWeightedScore?.toFixed(1)}%</p>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            bid.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-800' :
                            bid.status === 'AWARDED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>{bid.status}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                  <DocumentTextIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Bids Yet</h3>
                  <p className="text-gray-500 mb-4">No bids have been submitted for this tender.</p>
                  {tender?.status === 'PUBLISHED' && canSubmitBid && (
                    <button onClick={() => setShowSubmitBid(true)} className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">Submit a Bid</button>
                  )}
                </div>
              )}
            </Tab.Panel>

            {/* DOCUMENTS */}
            <Tab.Panel>
              <DocumentViewer documents={tender.documents} tenderId={id} onUpload={refetch} />
            </Tab.Panel>

            {/* COMMITTEE */}
            <Tab.Panel>
              <CommitteeManager tenderId={id} tenderStatus={tender?.status} />
              {(tender?.status === 'UNDER_EVALUATION' || tender?.status === 'AWARDED') && (
                <div className="mt-6">
                  <CommitteeVotes tender={tender} bids={bids} onVote={refetch} onAward={(data) => awardMutation.mutate(data)} />
                </div>
              )}
            </Tab.Panel>

            {/* AUDIT TRAIL */}
            <Tab.Panel>
              <AuditTrail auditLog={tender.auditTrail} />
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>

      {/* MODALS */}
      <SubmitBidModal isOpen={showSubmitBid} onClose={() => setShowSubmitBid(false)} tender={tender} onSuccess={() => refetch()} />
      <ConfirmDialog isOpen={showPublishDialog} onClose={() => setShowPublishDialog(false)} onConfirm={() => publishMutation.mutate()} title="Publish Tender" message="Are you sure?" confirmText="Publish" confirmColor="blue" isLoading={publishMutation.isLoading} />
      <ConfirmDialog isOpen={showCancelDialog} onClose={() => setShowCancelDialog(false)} onConfirm={(reason) => cancelMutation.mutate(reason)} title="Cancel Tender" message="Please provide a reason:" confirmText="Cancel Tender" confirmColor="red" isLoading={cancelMutation.isLoading} showReasonInput />

      {showAwardDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAwardDialog(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">🏆 Award Tender</h3>
            <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
              {bids?.sort((a, b) => (b.totalWeightedScore || 0) - (a.totalWeightedScore || 0)).map(bid => (
                <label key={bid._id} className={`flex items-center p-3 border-2 rounded-lg cursor-pointer ${awardedBidId === bid._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
                  <input type="radio" name="award" value={bid._id} checked={awardedBidId === bid._id} onChange={e => setAwardedBidId(e.target.value)} className="mr-3" />
                  <div>
                    <p className="font-medium">{bid.bidder?.companyName}</p>
                    <p className="text-sm text-gray-500">Score: {bid.totalWeightedScore?.toFixed(1)}% • ${bid.totalBidValue?.toLocaleString()}</p>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex space-x-3">
              <button onClick={() => setShowAwardDialog(false)} className="flex-1 py-2 border rounded-lg">Cancel</button>
              <button onClick={() => awardMutation.mutate()} disabled={!awardedBidId} className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">Confirm Award</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TenderDetail;