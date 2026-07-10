import React, { useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftIcon, TrophyIcon, BuildingOfficeIcon,
  CurrencyDollarIcon, DocumentTextIcon, TruckIcon,
  ChevronDownIcon, ChevronRightIcon, CheckCircleIcon,
  PrinterIcon, EnvelopeIcon, XMarkIcon,
  CalendarIcon, UserIcon, PhoneIcon, GlobeAltIcon,
  ClipboardDocumentCheckIcon, StarIcon, SparklesIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../contexts/AuthContext';

const Winners = () => {
  const { id } = useParams();

  const { canViewReports } = useAuth()
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const printRef = useRef();

  // State
  const [expandedWinner, setExpandedWinner] = useState(null);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedWinner, setSelectedWinner] = useState(null);
  const [awardNote, setAwardNote] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [winnerNotes, setWinnerNotes] = useState({});

  // ============================================
  // DATA FETCHING
  // ============================================
  const { data, isLoading, refetch } = useQuery(['winners', id], async () => {
    const res = await axios.get(`${process.env.BASE_URL}/api/tenders/${id}/winners`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    console.log(res.data)
    return res.data.data;
  }, { enabled: !!id });

  // ============================================
  // MUTATIONS
  // ============================================

  // Save award notes
  const saveNoteMutation = useMutation({
    mutationFn: async ({ winnerId, note }) => {
      const res = await axios.post(`${process.env.BASE_URL}/api/tenders/${id}/award-notes`, {
        winnerId,
        note
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Note saved!');
      setShowNoteModal(false);
      setAwardNote('');
    },
    onError: (err) => toast.error('Failed to save note')
  });

  // Send winner notification
  const sendEmailMutation = useMutation({
    mutationFn: async ({ winnerId, subject, body }) => {
      const res = await axios.post(`${process.env.BASE_URL}/api/tenders/${id}/notify-winner`, {
        winnerId, subject, body
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Notification sent!');
      setShowEmailModal(false);
    },
    onError: (err) => toast.error('Failed to send notification')
  });

  // ============================================
  // HANDLERS
  // ============================================

  const handlePrint = () => {
    window.print();
  };

  const handleExportWinner = (winner) => {
    const content = `
AWARD LETTER
=============
Tender: ${data?.tenderNumber} - ${data?.title}
Winner: ${winner.bidderName}
Bid Number: ${winner.bidNumber}
Total Award: $${winner.awardValue?.toLocaleString()}

AWARDED ITEMS:
${winner.items?.map(item => 
  `- ${item.itemName} (${item.itemCode}): ${item.quantity} ${item.unit} @ $${item.unitPrice?.toLocaleString()} = $${item.totalPrice?.toLocaleString()}`
).join('\n')}

Award Date: ${new Date(data?.awardDate).toLocaleDateString()}
Notes: ${winnerNotes[winner.bidderName] || 'N/A'}
    `;

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Award_${winner.bidderName?.replace(/\s/g, '_')}.txt`;
    link.click();
    toast.success('Award letter downloaded!');
  };

  const openEmailModal = (winner) => {
    setSelectedWinner(winner);
    setEmailSubject(`Award Notification - ${data?.tenderNumber}`);
    setEmailBody(`
Dear ${winner.bidderName},

Congratulations! You have been awarded the following items from tender ${data?.tenderNumber} - ${data?.title}:

${winner.items?.map(item => `- ${item.itemName}: ${item.quantity} ${item.unit} @ $${item.unitPrice?.toLocaleString()}`).join('\n')}

Total Award Value: $${winner.awardValue?.toLocaleString()}

Please contact us for contract signing and delivery arrangements.

Best regards,
Procurement Team
    `.trim());
    setShowEmailModal(true);
  };

  const openNoteModal = (winner) => {
    setSelectedWinner(winner);
    setAwardNote(winnerNotes[winner.bidderName] || '');
    setShowNoteModal(true);
  };

  // ============================================
  // LOADING
  // ============================================
  if (isLoading) return <LoadingSpinner />;
  if (!data) return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <TrophyIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-700">No Winners Data</h2>
        <p className="text-gray-500 mt-2">This tender hasn't been awarded yet.</p>
        <button onClick={() => navigate(`/tenders/${id}`)} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg">Back to Tender</button>
      </div>
    </div>
  );

  const winners = data.winners || [];

  const itemWinners = data.itemWinners || [];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ========== HEADER ========== */}
      <div className="bg-linear-to-r from-amber-500 via-yellow-500 to-amber-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <button onClick={() => navigate(`/tenders/${id}`)} className="text-white/80 hover:text-white mb-4 flex items-center text-sm">
            <ArrowLeftIcon className="h-4 w-4 mr-1" /> Back to Tender
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold flex items-center">
                <TrophyIcon className="h-8 w-8 mr-3" /> Award Winners
              </h1>
              <p className="text-yellow-100 mt-1">{data.tenderNumber} - {data.title}</p>
              <p className="text-yellow-100/70 text-sm mt-1">Department: {data.department}</p>
            </div>
            <div className="text-right">
              <p className="text-yellow-100 text-sm">Total Award Value</p>
              <p className="text-4xl font-bold">${data.totalAwardValue?.toLocaleString()}</p>
              <p className="text-yellow-100 text-xs mt-1">
                {data.awardMethod === 'AUTO_AWARD' ? '🤖 Auto-Awarded' : '👤 Manually Awarded'} • {new Date(data.awardDate).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* ========== SUMMARY CARDS ========== */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Winners', value: winners.length, icon: TrophyIcon, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Items Awarded', value: itemWinners.length, icon: ClipboardDocumentCheckIcon, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Total Savings', value: `$${((data.totalAwardValue || 0) * 0.15).toLocaleString()}`, icon: SparklesIcon, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Award Method', value: data.awardMethod === 'AUTO_AWARD' ? 'Auto' : 'Manual', icon: CheckCircleIcon, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((card, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className={`${card.bg} rounded-xl shadow-sm p-5`}>
              <div className="flex items-center justify-between mb-2">
                <card.icon className={`h-6 w-6 ${card.color}`} />
              </div>
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            </motion.div>
          ))}
        </div>

        {/* ========== WINNERS LIST ========== */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Winners</h2>
          <button onClick={handlePrint} className="px-4 py-2 border rounded-lg hover:bg-white text-sm flex items-center">
            <PrinterIcon className="h-4 w-4 mr-2" /> Print All
          </button>
        </div>

        <div className="space-y-4 mb-8">
          {winners.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <TrophyIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No winners to display</p>
            </div>
          ) : (
            winners.map((winner, index) => {
              const isExpanded = expandedWinner === index;
              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
                >
                  {/* Winner Header */}
                  <div className="p-5 cursor-pointer hover:bg-gray-50" onClick={() => setExpandedWinner(isExpanded ? null : index)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-amber-100 rounded-lg">
                          <TrophyIcon className="h-6 w-6 text-amber-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg text-gray-900">{winner.bidderName}</h3>
                          <p className="text-sm text-gray-500">
                            Bid #{winner.bidNumber} • {winner.itemCount} items awarded • ${winner.awardValue?.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium flex items-center">
                          <CheckCircleIcon className="h-4 w-4 mr-1" /> Winner
                        </span>
                        {isExpanded ? <ChevronDownIcon className="h-5 w-5 text-gray-400" /> : <ChevronRightIcon className="h-5 w-5 text-gray-400" />}
                      </div>
                    </div>

                    {/* Winner Notes Badge */}
                    {winnerNotes[winner.bidderName] && (
                      <div className="mt-2 ml-16 text-xs text-gray-500 italic">
                        📝 Note: {winnerNotes[winner.bidderName].substring(0, 100)}...
                      </div>
                    )}
                  </div>

                  {/* Expanded Details */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="border-t bg-gray-50">
                        <div className="p-5">
                          {/* Awarded Items Table */}
                          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                            <ClipboardDocumentCheckIcon className="h-5 w-5 mr-2 text-blue-600" />
                            Awarded Items ({winner.items?.length})
                          </h4>
                          <div className="overflow-x-auto mb-4">
                            <table className="min-w-full divide-y divide-gray-200 bg-white rounded-lg">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Item Name</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Qty</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Manufacturer</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Delivery</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {winner.items?.map((item, i) => (
                                  <tr key={i} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.itemCode}</td>
                                    <td className="px-4 py-3 text-sm text-gray-700">{item.itemName}</td>
                                    <td className="px-4 py-3 text-sm">{item.quantity} {item.unit}</td>
                                    <td className="px-4 py-3 text-sm">${item.unitPrice?.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-sm font-semibold text-green-700">${item.totalPrice?.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-sm text-gray-500">{item.manufacturer || 'N/A'}</td>
                                    <td className="px-4 py-3 text-sm">{item.deliveryDays || 30} days</td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot className="bg-gray-50">
                                <tr className="font-bold text-gray-900">
                                  <td colSpan={4} className="px-4 py-3 text-right">Total Award:</td>
                                  <td className="px-4 py-3 text-green-700 text-lg">${winner.awardValue?.toLocaleString()}</td>
                                  <td colSpan={2}></td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>

                          {/* Action Buttons */}
                          {canViewReports && <div className="flex flex-wrap gap-2">
                            <button onClick={() => openNoteModal(winner)} className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-100 text-sm flex items-center">
                              <ClipboardDocumentCheckIcon className="h-4 w-4 mr-2" /> Add Notes
                            </button>
                            <button onClick={() => openEmailModal(winner)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center">
                              <EnvelopeIcon className="h-4 w-4 mr-2" /> Send Notification
                            </button>
                            <button onClick={() => handleExportWinner(winner)} className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-100 text-sm flex items-center">
                              <DocumentArrowDownIcon className="h-4 w-4 mr-2" /> Download Award Letter
                            </button>
                            <button onClick={handlePrint} className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-100 text-sm flex items-center">
                              <PrinterIcon className="h-4 w-4 mr-2" /> Print
                            </button>
                          </div>}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })
          )}
        </div>

        {/* ========== ITEM-BY-ITEM WINNERS ========== */}
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Item-by-Item Winners</h2>
        <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-8">
          {itemWinners.length === 0 ? (
            <div className="p-12 text-center text-gray-500">No item winners data</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Winner</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Price</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {itemWinners.map((item, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{item.itemCode}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{item.itemName}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                        <TrophyIcon className="h-3 w-3 mr-1" /> {item.winner}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">${item.unitPrice?.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-green-700">${item.totalPrice?.toLocaleString()}</td>
                    <td className="px-6 py-4"><span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">Awarded</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* ========== AWARD SUMMARY ========== */}
        {data.awardDetails && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4">Award Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><span className="text-gray-500">Award Date:</span> <span className="font-medium">{new Date(data.awardDate).toLocaleDateString()}</span></div>
              <div><span className="text-gray-500">Method:</span> <span className="font-medium">{data.awardMethod === 'AUTO_AWARD' ? 'Automatic' : 'Manual'}</span></div>
              <div><span className="text-gray-500">Total Winners:</span> <span className="font-medium">{winners.length}</span></div>
              <div><span className="text-gray-500">Total Items:</span> <span className="font-medium">{itemWinners.length}</span></div>
            </div>
          </div>
        )}
      </div>

      {/* ========== NOTE MODAL ========== */}
      <AnimatePresence>
        {showNoteModal && selectedWinner && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowNoteModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <ClipboardDocumentCheckIcon className="h-5 w-5 mr-2 text-blue-600" /> Award Notes - {selectedWinner.bidderName}
                </h3>
                <button onClick={() => setShowNoteModal(false)} className="p-1 hover:bg-gray-100 rounded"><XMarkIcon className="h-5 w-5" /></button>
              </div>
              <textarea value={awardNote} onChange={e => setAwardNote(e.target.value)} className="w-full px-4 py-3 border rounded-lg text-sm mb-4" rows="5" placeholder="Add notes, special instructions, or terms for this winner..." />
              <div className="flex space-x-3">
                <button onClick={() => setShowNoteModal(false)} className="flex-1 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={() => {
                  setWinnerNotes(prev => ({ ...prev, [selectedWinner.bidderName]: awardNote }));
                  saveNoteMutation.mutate({ winnerId: selectedWinner.bidId, note: awardNote });
                }} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Note</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========== EMAIL MODAL ========== */}
      <AnimatePresence>
        {showEmailModal && selectedWinner && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowEmailModal(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <EnvelopeIcon className="h-5 w-5 mr-2 text-blue-600" /> Send Notification - {selectedWinner.bidderName}
                </h3>
                <button onClick={() => setShowEmailModal(false)} className="p-1 hover:bg-gray-100 rounded"><XMarkIcon className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                  <input type="text" value={emailSubject} onChange={e => setEmailSubject(e.target.value)} className="w-full px-4 py-2 border rounded-lg text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                  <textarea value={emailBody} onChange={e => setEmailBody(e.target.value)} className="w-full px-4 py-3 border rounded-lg text-sm" rows="8" />
                </div>
              </div>
              <div className="flex space-x-3 mt-4">
                <button onClick={() => setShowEmailModal(false)} className="flex-1 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
                <button onClick={() => sendEmailMutation.mutate({ winnerId: selectedWinner.bidId, subject: emailSubject, body: emailBody })} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Send Notification</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Winners;