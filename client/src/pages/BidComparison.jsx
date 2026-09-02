// import React, { useState } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { useQuery, useMutation, useQueryClient } from 'react-query';
// import axios from 'axios';
// import { motion } from 'framer-motion';
// import {
//   ArrowLeftIcon, TrophyIcon, CheckCircleIcon,
//   UserGroupIcon, ChartBarIcon
// } from '@heroicons/react/24/outline';
// import toast from 'react-hot-toast';
// import LoadingSpinner from '../components/LoadingSpinner';
// import { API_URL } from '../contexts/AuthContext';

// const BidComparison = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const queryClient = useQueryClient();

//   const [selectedBids, setSelectedBids] = useState({});
//   const [showConfirm, setShowConfirm] = useState(false);

//   // ============================================
//   // FETCH COMPARISON DATA
//   // ============================================
//   const { data, isLoading } = useQuery(
//     ['comparison', id],
//     async () => {
//       const res = await axios.get(`${API_URL}/api/bids/comparison/${id}`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
//       });
//       return res.data.data;
//     },
//     { enabled: !!id }
//   );

//   // ============================================
//   // FETCH VOTING STATUS
//   // ============================================
//   const { data: votingStatus } = useQuery(
//     ['voting', id],
//     async () => {
//       const res = await axios.get(`${API_URL}/api/tenders/${id}/voting-status`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
//       });
//       return res.data.data;
//     },
//     { enabled: !!id }
//   );

//   // ============================================
//   // AUTO-SELECT BEST PRICE PER ITEM
//   // ============================================
//   React.useEffect(() => {
//     if (data?.itemComparison && Object.keys(selectedBids).length === 0) {
//       const autoSelect = {};
//       data.itemComparison.forEach(item => {
//         const validBids = item.bids.filter(b => b.unitPrice !== null && b.unitPrice !== undefined);
//         if (validBids.length > 0) {
//           const best = validBids.reduce((a, b) => {
//             return (parseFloat(a.unitPrice) || 0) < (parseFloat(b.unitPrice) || 0) ? a : b;
//           });
//           autoSelect[item.itemId] = best.bidderId;
//         }
//       });
//       setSelectedBids(autoSelect);
//     }
//   }, [data]);

//   // ============================================
//   // AWARD MUTATION
//   // ============================================
//   const awardMutation = useMutation({
//     mutationFn: async () => {
//       const uniqueBidderIds = [...new Set(Object.values(selectedBids))];
//       const awardedBids = uniqueBidderIds.map(bidderId => {
//         const bidder = data.bidders.find(b => b.id === bidderId);
//         return { bidId: bidder?.bidId };
//       }).filter(b => b.bidId);

//       console.log('🏆 Awarding:', awardedBids);

//       const res = await axios.post(
//         `${API_URL}/api/tenders/${id}/award`,
//         { awardedBids, committeeDecision: 'Awarded by item-by-item selection' },
//         { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
//       );
//       return res.data;
//     },
//     onSuccess: () => {
//       toast.success('🏆 Tender awarded successfully!');
//       queryClient.invalidateQueries(['tender', id]);
//       setTimeout(() => navigate(`/tenders/${id}/winners`), 1500);
//     },
//     onError: (err) => {
//       console.error('Award error:', err.response?.data);
//       toast.error(err.response?.data?.message || 'Failed to award');
//     }
//   });

//   // ============================================
//   // COMPUTED VALUES
//   // ============================================
//   const totalItems = data?.itemComparison?.length || 0;
//   const selectedCount = Object.keys(selectedBids).length;
//   const allSelected = totalItems > 0 && selectedCount >= totalItems;
//   const quorumReached = votingStatus?.quorumReached;

//   const getSelectionSummary = () => {
//     const summary = {};
//     Object.entries(selectedBids).forEach(([itemId, bidderId]) => {
//       if (!summary[bidderId]) summary[bidderId] = { count: 0, items: [], totalValue: 0 };
//       summary[bidderId].count++;
//       const item = data?.itemComparison?.find(i => i.itemId === itemId);
//       const bid = item?.bids?.find(b => b.bidderId === bidderId);
//       if (bid && item) {
//         summary[bidderId].items.push(item.itemName);
//         summary[bidderId].totalValue += parseFloat(bid.totalPrice) || (parseFloat(bid.unitPrice) * item.quantity) || 0;
//       }
//     });
//     return summary;
//   };

//   // ============================================
//   // LOADING / ERROR
//   // ============================================
//   if (isLoading) return <LoadingSpinner />;
//   if (!data) return (
//     <div className="text-center py-12">
//       <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
//       <h3 className="text-lg font-medium text-gray-900">No comparison data available</h3>
//       <p className="text-gray-500 mt-2">Make sure bids have been submitted and evaluation has started.</p>
//       <button onClick={() => navigate(`/tenders/${id}/evaluate`)} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg">
//         Go to Evaluation
//       </button>
//     </div>
//   );

//   return (
//     <div className="min-h-screen bg-gray-50 pb-24">
//       {/* ============================================ */}
//       {/* HEADER */}
//       {/* ============================================ */}
//       <div className="bg-white border-b sticky top-0 z-10">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center space-x-4">
//               <button onClick={() => navigate(`/tenders/${id}/evaluate`)} className="p-2 hover:bg-gray-100 rounded-lg">
//                 <ArrowLeftIcon className="h-5 w-5" />
//               </button>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">Bid Comparison & Award</h1>
//                 <p className="text-sm text-gray-500">{data.tenderInfo?.number} - {data.tenderInfo?.title}</p>
//               </div>
//             </div>
//             <button 
//               onClick={() => navigate(`/tenders/${id}/evaluate`)}
//               className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm flex items-center"
//             >
//               <ChartBarIcon className="h-4 w-4 mr-2" />Back to Evaluation
//             </button>
//           </div>
//         </div>
//       </div>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//         {/* ============================================ */}
//         {/* VOTING STATUS BANNER */}
//         {/* ============================================ */}
//         {votingStatus && (
//           <div className={`p-4 rounded-xl mb-6 border ${
//             quorumReached ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
//           }`}>
//             <div className="flex items-center justify-between">
//               <div className="flex items-center space-x-3">
//                 <UserGroupIcon className={`h-6 w-6 ${quorumReached ? 'text-green-600' : 'text-yellow-600'}`} />
//                 <div>
//                   <p className="font-semibold text-sm">Committee Voting Status</p>
//                   <p className="text-xs">
//                     {votingStatus.votedMembers}/{votingStatus.totalMembers} voted • 
//                     ✅{votingStatus.approveVotes || 0} approve • 
//                     ❌{votingStatus.rejectVotes || 0} reject • 
//                     ⏸️{votingStatus.abstainVotes || 0} abstain
//                   </p>
//                 </div>
//               </div>
//               <span className={`px-3 py-1 rounded-full text-xs font-medium ${
//                 quorumReached ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
//               }`}>
//                 {quorumReached ? '✅ Quorum Reached' : `⏳ Need ${(votingStatus.quorumRequired || 0) - (votingStatus.votedMembers || 0)} more`}
//               </span>
//             </div>
//           </div>
//         )}

//         {/* ============================================ */}
//         {/* INSTRUCTIONS */}
//         {/* ============================================ */}
//         <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
//           <h3 className="font-semibold text-blue-900 mb-1">📋 How to Select Winners</h3>
//           <p className="text-sm text-blue-800">
//             🟢 <strong>Green</strong> = Best price (auto-selected) • 
//             🔵 <strong>Blue</strong> = Your selection • 
//             👆 <strong>Click any card</strong> to change • 
//             🏆 <strong>Award button</strong> at bottom of page
//           </p>
//         </div>

//         {/* ============================================ */}
//         {/* RANKINGS BAR */}
//         {/* ============================================ */}
//         <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
//           <h3 className="text-lg font-semibold mb-3">🏆 Bidder Rankings</h3>
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
//             {data.rankings?.slice(0, 4).map((rank, i) => (
//               <div key={rank.bidderName} className={`p-3 rounded-xl border-2 ${i === 0 ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200'}`}>
//                 <div className="flex items-center justify-between mb-1">
//                   <span className="text-xl font-bold text-gray-400">#{rank.rank}</span>
//                   {i === 0 && <TrophyIcon className="h-5 w-5 text-yellow-500" />}
//                 </div>
//                 <div className="font-semibold text-sm truncate">{rank.bidderName}</div>
//                 <div className="text-sm font-bold text-blue-600">{rank.weightedScore?.toFixed(1)}%</div>
//                 <div className="text-xs">${rank.totalValue?.toLocaleString()}</div>
//               </div>
//             ))}
//           </div>
//         </div>

//         {/* ============================================ */}
//         {/* ITEM-BY-ITEM SELECTION */}
//         {/* ============================================ */}
//         <div className="space-y-4 mb-6">
//           {data.itemComparison?.map((item) => {
//             const validBids = item.bids.filter(b => b.unitPrice !== null && b.unitPrice !== undefined);
//             const bestPrice = validBids.length > 0 
//               ? Math.min(...validBids.map(b => parseFloat(b.unitPrice) || 0)) 
//               : null;

//             return (
//               <div key={item.itemId} className="bg-white rounded-xl shadow-sm p-5">
//                 <div className="flex items-center justify-between mb-3">
//                   <div>
//                     <h3 className="font-semibold text-lg text-gray-900">{item.itemName}</h3>
//                     <p className="text-sm text-gray-500">
//                       Qty: {item.quantity} {item.unit} • Budget: ${item.estimatedBudget?.toLocaleString()}
//                     </p>
//                   </div>
//                   <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
//                     {validBids.length} bid{validBids.length !== 1 ? 's' : ''}
//                   </span>
//                 </div>

//                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
//                   {item.bids.map(bid => {
//                     if (bid.unitPrice === null || bid.unitPrice === undefined) {
//                       return (
//                         <div key={bid.bidderId} className="p-4 border border-dashed rounded-xl text-center text-gray-400 text-sm">
//                           <p className="font-medium">{bid.bidderName?.substring(0, 15)}</p>
//                           <p>No bid submitted</p>
//                         </div>
//                       );
//                     }

//                     const price = parseFloat(bid.unitPrice) || 0;
//                     const isBest = price === bestPrice && price > 0;
//                     const isSelected = selectedBids[item.itemId] === bid.bidderId;

//                     return (
//                       <motion.button
//                         key={bid.bidderId}
//                         whileHover={{ scale: 1.02 }}
//                         whileTap={{ scale: 0.98 }}
//                         onClick={() => {
//                           setSelectedBids(prev => ({ ...prev, [item.itemId]: bid.bidderId }));
//                           toast.success(`Selected ${bid.bidderName?.substring(0, 20)} for ${item.itemName?.substring(0, 30)}`);
//                         }}
//                         className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
//                           isSelected 
//                             ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-300' 
//                             : isBest 
//                               ? 'border-green-400 bg-green-50 hover:border-green-500' 
//                               : 'border-gray-200 bg-white hover:border-gray-400 hover:shadow-sm'
//                         }`}
//                       >
//                         <div className="flex items-center justify-between mb-2">
//                           <span className="font-semibold text-sm truncate">{bid.bidderName?.substring(0, 18)}</span>
//                           {isSelected && <CheckCircleIcon className="h-5 w-5 text-blue-600 flex-shrink-0" />}
//                         </div>
//                         <div className="text-2xl font-bold text-gray-900">${price.toFixed(2)}</div>
//                         <div className="text-xs text-gray-500 mt-1">per {item.unit}</div>
//                         <div className="mt-2 space-y-1">
//                           {bid.manufacturer && <div className="text-xs text-gray-600">🏭 {bid.manufacturer?.substring(0, 20)}</div>}
//                           <div className="text-xs text-gray-500">🚚 {bid.deliveryDays || 'N/A'} days</div>
//                         </div>
//                         <div className="mt-2">
//                           {isBest && !isSelected && (
//                             <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">🏆 Best Price</span>
//                           )}
//                           {isSelected && (
//                             <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">✅ Selected</span>
//                           )}
//                         </div>
//                       </motion.button>
//                     );
//                   })}
//                 </div>
//               </div>
//             );
//           })}
//         </div>
//       </div>

//       {/* ============================================ */}
//       {/* STICKY BOTTOM BAR - AWARD BUTTON */}
//       {/* ============================================ */}
//       <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-2xl p-4 z-40">
//         <div className="max-w-7xl mx-auto flex items-center justify-between">
//           <div>
//             <h3 className="font-semibold text-lg">
//               Selection:{' '}
//               <span className={allSelected ? 'text-green-600' : 'text-yellow-600'}>
//                 {selectedCount}/{totalItems} items
//               </span>
//             </h3>
//             {!allSelected && <p className="text-xs text-red-500 mt-1">Select a winner for each item above</p>}
//             {allSelected && <p className="text-xs text-green-600 mt-1">✅ Ready to award!</p>}
//           </div>

//           <div className="hidden lg:flex items-center space-x-2">
//             {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
//               const bidder = data.bidders.find(b => b.id === bidderId);
//               return (
//                 <div key={bidderId} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full">
//                   <span className="font-medium">{bidder?.name?.substring(0, 12)}</span>
//                   <span className="ml-1">({info.count})</span>
//                 </div>
//               );
//             })}
//           </div>

//           <button
//             onClick={() => {
//               if (allSelected) {
//                 setShowConfirm(true);
//               } else {
//                 toast.error(`Please select winners for all ${totalItems} items (${selectedCount} selected)`);
//               }
//             }}
//             className={`px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg ${
//               allSelected 
//                 ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl cursor-pointer animate-pulse' 
//                 : 'bg-gray-300 text-gray-500 cursor-pointer'
//             }`}
//           >
//             🏆 Award Winners ({selectedCount}/{totalItems})
//           </button>
//         </div>
//       </div>

//       {/* ============================================ */}
//       {/* CONFIRMATION MODAL */}
//       {/* ============================================ */}
//       {showConfirm && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowConfirm(false)}>
//           <motion.div 
//             initial={{ scale: 0.9, opacity: 0 }}
//             animate={{ scale: 1, opacity: 1 }}
//             className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4 shadow-2xl" 
//             onClick={e => e.stopPropagation()}
//           >
//             <div className="text-center mb-6">
//               <div className="inline-flex p-4 bg-yellow-100 rounded-full mb-3">
//                 <TrophyIcon className="h-10 w-10 text-yellow-600" />
//               </div>
//               <h3 className="text-xl font-bold text-gray-900">Confirm Tender Award</h3>
//               <p className="text-sm text-gray-500 mt-1">
//                 You are about to award <strong>{data.tenderInfo?.title}</strong>
//               </p>
//             </div>

//             <div className="space-y-3 mb-6 max-h-48 overflow-y-auto">
//               <h4 className="font-semibold text-sm text-gray-700">Selected Winners:</h4>
//               {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
//                 const bidder = data.bidders.find(b => b.id === bidderId);
//                 return (
//                   <div key={bidderId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
//                     <div>
//                       <p className="font-semibold text-gray-900">{bidder?.name}</p>
//                       <p className="text-xs text-gray-500">{info.count} item(s) awarded</p>
//                     </div>
//                     <div className="text-right">
//                       <p className="font-bold text-green-700">${info.totalValue.toLocaleString()}</p>
//                       <p className="text-xs text-gray-400">Total Value</p>
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>

//             {votingStatus && (
//               <div className={`p-3 rounded-lg mb-4 text-sm ${quorumReached ? 'bg-green-50 text-green-800' : 'bg-yellow-50 text-yellow-800'}`}>
//                 <UserGroupIcon className="h-4 w-4 inline mr-1" />
//                 {quorumReached 
//                   ? `✅ Quorum reached: ${votingStatus.approveVotes} approve votes` 
//                   : `⚠️ Quorum not reached: ${votingStatus.votedMembers}/${votingStatus.totalMembers} voted`}
//               </div>
//             )}

//             <div className="flex space-x-3">
//               <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 font-medium">
//                 Cancel
//               </button>
//               <button onClick={() => awardMutation.mutate()} disabled={awardMutation.isLoading}
//                 className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 font-medium flex items-center justify-center">
//                 {awardMutation.isLoading ? (
//                   <><svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Processing...</>
//                 ) : (
//                   <><TrophyIcon className="h-5 w-5 mr-2" />Confirm Award</>
//                 )}
//               </button>
//             </div>
//           </motion.div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default BidComparison;

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon,
  TrophyIcon,
  CheckCircleIcon,
  UserGroupIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

const BidComparison = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedBids, setSelectedBids] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);
  // Compact mode is always on by default (can be toggled if needed)
  const [compactMode] = useState(true);

  // ============ FETCH COMPARISON DATA ============
  const { data, isLoading } = useQuery(
    ['comparison', id],
    async () => {
      const res = await axios.get(`${API_URL}/api/bids/comparison/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data;
    },
    { enabled: !!id }
  );

  // ============ FETCH VOTING STATUS ============
  const { data: votingStatus } = useQuery(
    ['voting', id],
    async () => {
      const res = await axios.get(`${API_URL}/api/tenders/${id}/voting-status`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data;
    },
    { enabled: !!id }
  );

  // ============ AUTO-SELECT BEST PRICE ============
  useEffect(() => {
    if (data?.itemComparison && Object.keys(selectedBids).length === 0) {
      const autoSelect = {};
      data.itemComparison.forEach((item) => {
        const validBids = item.bids.filter(
          (b) => b.unitPrice !== null && b.unitPrice !== undefined
        );
        if (validBids.length > 0) {
          const best = validBids.reduce((a, b) =>
            (parseFloat(a.unitPrice) || 0) < (parseFloat(b.unitPrice) || 0) ? a : b
          );
          autoSelect[item.itemId] = best.bidderId;
        }
      });
      setSelectedBids(autoSelect);
    }
  }, [data]);

  // ============ AWARD MUTATION ============
  const awardMutation = useMutation({
    mutationFn: async () => {
      const uniqueBidderIds = [...new Set(Object.values(selectedBids))];
      const awardedBids = uniqueBidderIds
        .map((bidderId) => {
          const bidder = data.bidders.find((b) => b.id === bidderId);
          return { bidId: bidder?.bidId };
        })
        .filter((b) => b.bidId);

      const res = await axios.post(
        `${API_URL}/api/tenders/${id}/award`,
        { awardedBids, committeeDecision: 'Awarded by item selection' },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      return res.data;
    },
    onSuccess: () => {
      toast.success('🏆 Tender awarded successfully!');
      queryClient.invalidateQueries(['tender', id]);
      setTimeout(() => navigate(`/tenders/${id}/winners`), 1500);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to award');
    },
  });

  // ============ COMPUTED ============
  const totalItems = data?.itemComparison?.length || 0;
  const selectedCount = Object.keys(selectedBids).length;
  const allSelected = totalItems > 0 && selectedCount >= totalItems;
  const quorumReached = votingStatus?.quorumReached;

  const getSelectionSummary = () => {
    const summary = {};
    Object.entries(selectedBids).forEach(([itemId, bidderId]) => {
      if (!summary[bidderId]) summary[bidderId] = { count: 0, items: [], totalValue: 0 };
      summary[bidderId].count++;
      const item = data?.itemComparison?.find((i) => i.itemId === itemId);
      const bid = item?.bids?.find((b) => b.bidderId === bidderId);
      if (bid && item) {
        summary[bidderId].items.push(item.itemName);
        summary[bidderId].totalValue +=
          parseFloat(bid.totalPrice) || parseFloat(bid.unitPrice) * item.quantity || 0;
      }
    });
    return summary;
  };

  if (isLoading) return <LoadingSpinner />;
  if (!data) return <div className="text-center py-12">No comparison data</div>;

  const bidders = data.bidders || [];
  const items = data.itemComparison || [];
  const getBid = (item, bidderId) => item.bids.find((b) => b.bidderId === bidderId);

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-full mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => navigate(`/tenders/${id}/evaluate`)}
                className="p-1.5 hover:bg-gray-100 rounded"
              >
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Bid Comparison Matrix</h1>
                <p className="text-xs text-gray-500">
                  {data.tenderInfo?.number} - {data.tenderInfo?.title}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate(`/tenders/${id}/evaluate`)}
              className="px-3 py-1.5 border rounded-lg text-xs hover:bg-gray-50 flex items-center"
            >
              <ChartBarIcon className="h-4 w-4 mr-1" /> Back
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-full mx-auto px-4 py-4">
        {/* Voting status (compact) */}
        {votingStatus && (
          <div className={`p-3 rounded-lg mb-4 text-xs ${quorumReached ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
            <div className="flex items-center justify-between">
              <span>
                <UserGroupIcon className="h-4 w-4 inline mr-1" />
                Votes: {votingStatus.votedMembers}/{votingStatus.totalMembers} • ✅{votingStatus.approveVotes} ❌{votingStatus.rejectVotes} ⏸️{votingStatus.abstainVotes}
              </span>
              <span className={`font-medium ${quorumReached ? 'text-green-700' : 'text-yellow-700'}`}>
                {quorumReached ? '✅ Quorum' : '⏳ Awaiting'}
              </span>
            </div>
          </div>
        )}

        {/* Instructions (compact) */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-4 text-[11px]">
          🟢 green = best price (auto) • 🔵 blue = your selection • Click a price to select
        </div>

        {/* ============ EXCEL-LIKE PIVOT TABLE (COMPACT) ============ */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {/* Table wrapper with horizontal and vertical scroll */}
          <div className="overflow-auto max-h-[70vh]">
            <table className="border-collapse text-[11px] leading-tight">
              <thead className="bg-gray-100 sticky top-0 z-20">
                <tr>
                  <th className="sticky left-0 bg-gray-100 z-30 px-2 py-1.5 text-left font-medium text-gray-600 min-w-37.5">
                    Item
                  </th>
                  {bidders.map((bidder) => (
                    <th key={bidder.id} className="px-1 py-1.5 text-center min-w-27.5 max-w-30">
                      <div className="font-semibold text-gray-800 truncate" title={bidder.name}>
                        {bidder.name.length > 15 ? bidder.name.substring(0, 15) + '...' : bidder.name}
                      </div>
                      <div className="text-gray-500 text-[10px]">${bidder.totalValue?.toLocaleString()}</div>
                      <div className="text-blue-600 font-bold text-[10px]">
                        {bidder.scores?.weighted?.toFixed(1)}%
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const validBids = item.bids.filter((b) => b.unitPrice !== null && b.unitPrice !== undefined);
                  const bestPrice = validBids.length > 0
                    ? Math.min(...validBids.map((b) => parseFloat(b.unitPrice) || 0))
                    : null;

                  return (
                    <tr key={item.itemId} className="hover:bg-gray-50">
                      <td className="sticky left-0 bg-white px-2 py-1 border-b border-gray-100 font-medium">
                        <div className="truncate" title={item.itemName}>
                          {item.itemName}
                        </div>
                        <div className="text-[10px] text-gray-500">
                          Qty: {item.quantity} {item.unit}
                        </div>
                      </td>
                      {bidders.map((bidder) => {
                        const bid = getBid(item, bidder.id);
                        if (!bid || bid.unitPrice === null || bid.unitPrice === undefined) {
                          return (
                            <td key={bidder.id} className="px-1 py-1 text-center text-gray-300 border-b border-gray-100">
                              -
                            </td>
                          );
                        }
                        const price = parseFloat(bid.unitPrice) || 0;
                        const isBest = price === bestPrice && price > 0;
                        const isSelected = selectedBids[item.itemId] === bidder.id;

                        return (
                          <td key={bidder.id} className="px-0.5 py-0.5 text-center border-b border-gray-100">
                            <button
                              onClick={() => {
                                setSelectedBids((prev) => ({ ...prev, [item.itemId]: bidder.id }));
                                toast.success(`Selected ${bidder.name?.substring(0, 20)}`);
                              }}
                              className={`w-full px-1 py-0.5 rounded border transition-colors ${
                                isSelected
                                  ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-300'
                                  : isBest
                                  ? 'bg-green-50 border-green-400'
                                  : 'bg-white border-gray-200 hover:border-gray-300'
                              }`}
                              title={`${bid.manufacturer || ''} - ${price}`}
                            >
                              <div className="font-bold">${price.toFixed(2)}</div>
                              {isBest && !isSelected && (
                                <div className="text-[10px] text-green-700">Best</div>
                              )}
                              {isSelected && (
                                <div className="text-[10px] text-blue-700">Selected</div>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sticky bottom bar (compact) */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-2xl p-3 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div>
            <span className="text-sm font-semibold">
              {selectedCount}/{totalItems} selected
            </span>
            {!allSelected && <span className="text-xs text-red-500 ml-2">Select all items</span>}
          </div>
          <div className="hidden lg:flex gap-2 flex-wrap">
            {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
              const bidder = bidders.find((b) => b.id === bidderId);
              return (
                <span key={bidderId} className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                  {bidder?.name?.substring(0, 10)} ({info.count})
                </span>
              );
            })}
          </div>
          <button
            onClick={() => {
              if (allSelected) setShowConfirm(true);
              else toast.error(`Select all ${totalItems} items`);
            }}
            className={`px-4 py-2 rounded-lg font-bold text-sm ${
              allSelected ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-300 text-gray-500'
            }`}
          >
            🏆 Award ({selectedCount}/{totalItems})
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowConfirm(false)}>
          <div className="bg-white rounded-xl p-5 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="text-center mb-4">
              <TrophyIcon className="h-8 w-8 text-yellow-500 mx-auto" />
              <h3 className="font-bold text-lg">Confirm Award</h3>
              <p className="text-sm text-gray-500">{data.tenderInfo?.title}</p>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-2 mb-4">
              {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
                const bidder = bidders.find((b) => b.id === bidderId);
                return (
                  <div key={bidderId} className="flex justify-between text-sm p-2 bg-gray-50 rounded">
                    <span className="font-medium">{bidder?.name}</span>
                    <span>{info.count} items – ${info.totalValue.toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-2 border rounded">Cancel</button>
              <button
                onClick={() => awardMutation.mutate()}
                disabled={awardMutation.isLoading}
                className="flex-1 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                {awardMutation.isLoading ? 'Processing...' : 'Confirm Award'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BidComparison;