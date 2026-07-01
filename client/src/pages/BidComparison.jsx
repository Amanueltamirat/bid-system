// // import React, { useState, useMemo } from 'react';
// // import { useParams, useNavigate } from 'react-router-dom';
// // import { useQuery, useMutation, useQueryClient } from 'react-query';
// // import axios from 'axios';
// // import {
// //   createColumnHelper,
// //   flexRender,
// //   getCoreRowModel,
// //   useReactTable,
// //   getSortedRowModel,
// // } from '@tanstack/react-table';
// // import {
// //   Chart as ChartJS,
// //   CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
// //   RadialLinearScale, PointElement, LineElement, Filler
// // } from 'chart.js';
// // import { Radar, Bar } from 'react-chartjs-2';
// // import { motion } from 'framer-motion';
// // import {
// //   ArrowLeftIcon, DocumentArrowDownIcon, SparklesIcon,
// //   ExclamationTriangleIcon, CheckCircleIcon, TrophyIcon,
// //   CurrencyDollarIcon, TruckIcon, ShieldCheckIcon,
// //   StarIcon, XCircleIcon, UserGroupIcon,
// //   ClipboardDocumentCheckIcon, PlayIcon, LockClosedIcon
// // } from '@heroicons/react/24/outline';
// // import { StarIcon as StarSolid } from '@heroicons/react/24/solid';
// // import toast from 'react-hot-toast';
// // import LoadingSpinner from '../components/LoadingSpinner';
// // import ExportButton from '../components/ExportButton';
// // import { useAuth } from '../contexts/AuthContext';

// // ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, RadialLinearScale, PointElement, LineElement, Filler);

// // const BidComparison = () => {
// //   const { id } = useParams();
// //   const navigate = useNavigate();
// //   const queryClient = useQueryClient();
// //   const { canAwardTender, canVote } = useAuth();

// //   // State
// //   const [selectedBidder, setSelectedBidder] = useState(null);
// //   const [showOnlyCompliant, setShowOnlyCompliant] = useState(false);
// //   const [selectedItems, setSelectedItems] = useState({}); // { itemId: bidderId }
// //   const [showAwardConfirm, setShowAwardConfirm] = useState(false);
// //   const [selectedWinners, setSelectedWinners] = useState([]);

// //   // ============================================
// //   // DATA FETCHING
// //   // ============================================
// //   const { data, isLoading, error } = useQuery(
// //     ['comparison-matrix', id],
// //     async () => {
// //       const response = await axios.get(`http://localhost:5000/api/bids/comparison/${id}`, {
// //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
// //       });
// //         console.log('📦 Comparison data:', response.data.data);
// //       return response.data.data;
// //     },
// //     { enabled: !!id }
// //   );

// //   // Fetch voting status
// //   const { data: votingStatus } = useQuery(
// //     ['voting-status', id],
// //     async () => {
// //       const response = await axios.get(`http://localhost:5000/api/tenders/${id}/voting-status`, {
// //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
// //       });
// //       return response.data.data;
// //     },
// //     { enabled: !!id }
// //   );

// //   // Award mutation
// //   const awardMutation = useMutation({
// //     mutationFn: async (awardData) => {
// //       const response = await axios.post(`http://localhost:5000/api/tenders/${id}/award`, awardData, {
// //         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
// //       });
// //       return response.data;
// //     },
// //     onSuccess: () => {
// //       toast.success('🏆 Tender awarded successfully!');
// //       queryClient.invalidateQueries(['tender', id]);
// //       navigate(`/tenders/${id}/winners`);
// //     },
// //     onError: (err) => toast.error(err.response?.data?.message || 'Failed to award')
// //   });

// //   // ============================================
// //   // COMPUTED DATA
// //   // ============================================
  
// //   // Auto-select best compliant bid per item
// //   const autoSelectedWinners = useMemo(() => {
// //     if (!data?.itemComparison) return {};
// //     const winners = {};
// //     data.itemComparison.forEach(item => {
// //       const compliantBids = item.bids.filter(b => b.compliant && b.unitPrice !== null);
// //       if (compliantBids.length > 0) {
// //         const best = compliantBids.reduce((a, b) => a.unitPrice < b.unitPrice ? a : b);
// //         winners[item.itemId] = best.bidderId;
// //       }
// //     });
// //     return winners;
// //   }, [data]);

// //   // Initialize selected items with auto-selected winners
// //   React.useEffect(() => {
// //     if (Object.keys(autoSelectedWinners).length > 0 && Object.keys(selectedItems).length === 0) {
// //       setSelectedItems(autoSelectedWinners);
// //     }
// //   }, [autoSelectedWinners]);

// //   // Get selected bidder per item
// //   const getSelectedBidderForItem = (itemId) => {
// //     const bidderId = selectedItems[itemId];
// //     if (!bidderId) return null;
// //     return data?.bidders?.find(b => b.id === bidderId);
// //   };

// //   // Check if all items have a selection
// //   const allItemsSelected = data?.itemComparison?.every(item => selectedItems[item.itemId]);

// //   // Check if quorum is reached
// //   const quorumReached = votingStatus?.quorumReached;
// //   const majorityApprove = votingStatus?.majorityDecision === 'APPROVE';

// //   // ============================================
// //   // TABLE COLUMNS
// //   // ============================================
// //   const columnHelper = createColumnHelper();

// //   const columns = useMemo(() => {
// //     if (!data) return [];

// //     const baseColumns = [
// //       // Selection column
// //       columnHelper.accessor('itemId', {
// //         header: 'Select',
// //         cell: info => {
// //           const item = info.row.original;
// //           const currentSelected = selectedItems[item.itemId];
// //           const isAutoSelected = autoSelectedWinners[item.itemId] === currentSelected;
          
// //           return (
// //             <div className="text-center">
// //               {currentSelected ? (
// //                 <div className={`text-xs ${isAutoSelected ? 'text-green-600' : 'text-blue-600'}`}>
// //                   <CheckCircleIcon className="h-5 w-5 mx-auto" />
// //                   <span className="block text-[10px] mt-1">
// //                     {getSelectedBidderForItem(item.itemId)?.name?.substring(0, 12)}
// //                   </span>
// //                 </div>
// //               ) : (
// //                 <span className="text-xs text-gray-400">-</span>
// //               )}
// //             </div>
// //           );
// //         },
// //         size: 80,
// //       }),
// //       // Item description
// //       columnHelper.accessor('itemName', {
// //         header: 'Item Description',
// //         cell: info => (
// //           <div>
// //             <div className="font-medium text-gray-900 text-sm">{info.getValue()}</div>
// //             <div className="text-xs text-gray-500">Qty: {info.row.original.quantity} {info.row.original.unit}</div>
// //             <div className="text-xs text-gray-400">Budget: ${info.row.original.estimatedBudget?.toLocaleString()}</div>
// //           </div>
// //         ),
// //         size: 200,
// //       }),
// //     ];

// //     // Add bidder columns
// //     data.bidders.forEach((bidder, i) => {
// //       const colors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626', '#0891b2'];
// //       const color = colors[i % colors.length];

// //       baseColumns.push(
// //         columnHelper.accessor(row => {
// //           return row.bids.find(b => b.bidderId === bidder.id);
// //         }, {
// //           id: `bid_${bidder.id}`,
// //           header: () => (
// //             <div className="text-center px-1" style={{ minWidth: '160px' }}>
// //               <div className="font-semibold text-xs truncate" style={{ color }}>{bidder.name?.substring(0, 15)}</div>
// //               <div className="text-[10px] text-gray-500">${bidder.totalValue?.toLocaleString()}</div>
// //               <div className="flex items-center justify-center gap-0.5 mt-0.5 flex-wrap">
// //                 <span className="text-[9px] px-1 bg-blue-100 text-blue-700 rounded">T:{bidder.scores.technical?.toFixed(0)}</span>
// //                 <span className="text-[9px] px-1 bg-green-100 text-green-700 rounded">F:{bidder.scores.financial?.toFixed(0)}</span>
// //                 <span className="text-[9px] px-1 bg-yellow-100 text-yellow-700 rounded">D:{bidder.scores.delivery?.toFixed(0)}</span>
// //                 <span className="text-[9px] px-1 bg-purple-100 text-purple-700 rounded">C:{bidder.scores.compliance?.toFixed(0)}</span>
// //               </div>
// //               <div className="mt-1 font-bold text-xs" style={{ color }}>{bidder.scores.weighted?.toFixed(1)}%</div>
// //             </div>
// //           ),
// //           cell: info => {
// //             const bid = info.getValue();
// //             if (!bid) return <div className="text-center text-gray-300 text-sm">-</div>;

// //             const itemId = info.row.original.itemId;
// //             const isSelected = selectedItems[itemId] === bidder.id;
// //             const isBestPrice = info.row.original.bestPrice === bid.unitPrice && bid.compliant;
// //             const isCompliant = bid.compliant;

// //             return (
// //               <motion.div
// //                 whileHover={{ scale: 1.02 }}
// //                 onClick={() => {
// //                   if (isCompliant) {
// //                     setSelectedItems(prev => ({ ...prev, [itemId]: bidder.id }));
// //                   }
// //                 }}
// //                 className={`p-3 rounded-lg text-center cursor-pointer transition-all border-2 ${
// //                   isSelected ? 'border-blue-500 bg-blue-50 shadow-md ring-1 ring-blue-300' :
// //                   isBestPrice ? 'border-green-400 bg-green-50' :
// //                   isCompliant ? 'border-gray-100 bg-white hover:border-gray-300' :
// //                   'border-red-200 bg-red-50 opacity-60 cursor-not-allowed'
// //                 }`}
// //               >
// //                 {isSelected && (
// //                   <div className="text-xs text-blue-700 font-bold mb-1">✅ Selected</div>
// //                 )}
// //                 {isBestPrice && !isSelected && (
// //                   <div className="text-xs text-green-700 font-bold mb-1">🏆 Best Price</div>
// //                 )}
// //                 <div className="font-mono text-base font-bold">${bid.unitPrice?.toFixed(2)}</div>
// //                 <div className="text-[10px] text-gray-500 mt-1">per unit</div>
// //                 <div className="text-[10px] text-gray-600 mt-0.5">{bid.manufacturer?.substring(0, 12)}</div>
// //                 <div className="text-[10px] text-gray-500">{bid.deliveryDays} days</div>
                
// //                 {!isCompliant && (
// //                   <div className="mt-1">
// //                     <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
// //                       <XCircleIcon className="h-3 w-3 mr-0.5" />Non-compliant
// //                     </span>
// //                   </div>
// //                 )}
// //               </motion.div>
// //             );
// //           },
// //           size: 170,
// //         })
// //       );
// //     });

// //     return baseColumns;
// //   }, [data, selectedItems]);

// //   const table = useReactTable({
// //     data: data?.itemComparison || [],
// //     columns,
// //     getCoreRowModel: getCoreRowModel(),
// //     getSortedRowModel: getSortedRowModel(),
// //   });

// //   // ============================================
// //   // HANDLERS
// //   // ============================================
// //   const handleAwardWithSelections = () => {
// //     // Build award data from selections
// //     const winnersMap = {};
// //     Object.entries(selectedItems).forEach(([itemId, bidderId]) => {
// //       if (!winnersMap[bidderId]) {
// //         const bidder = data.bidders.find(b => b.id === bidderId);
// //         winnersMap[bidderId] = {
// //           bidId: bidder?.bidId,
// //           bidderName: bidder?.name,
// //           items: []
// //         };
// //       }
// //       const item = data.itemComparison.find(i => i.itemId === itemId);
// //       const bid = item?.bids.find(b => b.bidderId === bidderId);
// //       if (bid && item) {
// //         winnersMap[bidderId].items.push({
// //           itemId, itemName: item.itemName, itemCode: item.itemCode,
// //           quantity: item.quantity, unit: item.unit,
// //           unitPrice: bid.unitPrice, totalPrice: bid.totalPrice || (bid.unitPrice * item.quantity)
// //         });
// //       }
// //     });

// //     const awardedBids = Object.values(winnersMap).map(w => ({
// //       bidId: w.bidId,
// //       items: w.items
// //     }));

// //     setSelectedWinners(Object.values(winnersMap));
// //     setShowAwardConfirm(true);
// //   };

// //   const confirmAward = () => {
// //     const awardedBids = Object.values(
// //       Object.entries(selectedItems).reduce((acc, [itemId, bidderId]) => {
// //         if (!acc[bidderId]) {
// //           const bidder = data.bidders.find(b => b.id === bidderId);
// //           acc[bidderId] = { bidId: bidder?.bidId };
// //         }
// //         return acc;
// //       }, {})
// //     );

// //     awardMutation.mutate({
// //       awardedBids,
// //       committeeDecision: 'Awarded based on item-by-item selection'
// //     });
// //   };

// //   // ============================================
// //   // RENDER
// //   // ============================================
// //   if (isLoading) return <LoadingSpinner />;
// //   if (error) return <div className="text-center py-12 text-red-500">Error loading data</div>;
// //   if (!data) return null;

// //   return (
// //     <div className="min-h-screen bg-gray-50">
// //       {/* Header */}
// //       <div className="bg-white shadow-sm border-b sticky top-0 z-10">
// //         <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
// //           <div className="flex items-center justify-between">
// //             <div className="flex items-center space-x-4">
// //               <button onClick={() => navigate('/compare-tenders')} className="p-2 hover:bg-gray-100 rounded-lg">
// //                 <ArrowLeftIcon className="h-5 w-5" />
// //               </button>
// //               <div>
// //                 <h1 className="text-2xl font-bold text-gray-900">Bid Comparison & Selection</h1>
// //                 <p className="text-sm text-gray-500">{data.tenderInfo.number} - {data.tenderInfo.title}</p>
// //               </div>
// //             </div>
// //             <div className="flex items-center space-x-3">
// //               <ExportButton onClick={() => {}} />
// //             </div>
// //           </div>
// //         </div>
// //       </div>

// //       <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
// //         {/* Voting Status Banner */}
// //         {votingStatus && (
// //           <div className={`p-4 rounded-xl mb-6 ${quorumReached && majorityApprove ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}`}>
// //             <div className="flex items-center justify-between">
// //               <div className="flex items-center space-x-3">
// //                 <UserGroupIcon className={`h-6 w-6 ${quorumReached ? 'text-green-600' : 'text-yellow-600'}`} />
// //                 <div>
// //                   <p className={`font-semibold ${quorumReached ? 'text-green-800' : 'text-yellow-800'}`}>
// //                     Committee Voting Status
// //                   </p>
// //                   <p className="text-sm">
// //                     {votingStatus.votedMembers}/{votingStatus.totalMembers} votes • 
// //                     {votingStatus.approveVotes} approve • {votingStatus.rejectVotes} reject • 
// //                     {votingStatus.abstainVotes} abstain
// //                   </p>
// //                 </div>
// //               </div>
// //               <div className="text-right">
// //                 {quorumReached ? (
// //                   majorityApprove ? (
// //                     <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">✅ Quorum Reached - Can Award</span>
// //                   ) : (
// //                     <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm font-medium">❌ Majority Rejected</span>
// //                   )
// //                 ) : (
// //                   <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
// //                     ⏳ Awaiting Quorum ({votingStatus.quorumRequired - votingStatus.votedMembers} more needed)
// //                   </span>
// //                 )}
// //               </div>
// //             </div>
// //           </div>
// //         )}

// //         {/* Rankings */}
// //         <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
// //           <h3 className="text-lg font-semibold mb-3">🏆 Bidder Rankings</h3>
// //           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
// //             {data.rankings.slice(0, 4).map((rank, i) => (
// //               <div key={rank.bidderName} className={`p-4 rounded-xl border-2 ${i === 0 ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200'}`}>
// //                 <div className="flex items-center justify-between mb-1">
// //                   <span className="text-xl font-bold text-gray-400">#{rank.rank}</span>
// //                   {i === 0 && <TrophyIcon className="h-5 w-5 text-yellow-500" />}
// //                 </div>
// //                 <div className="font-semibold truncate">{rank.bidderName}</div>
// //                 <div className="text-sm font-bold text-blue-600 mt-1">{rank.weightedScore.toFixed(1)}%</div>
// //                 <div className="text-sm">${rank.totalValue.toLocaleString()}</div>
// //               </div>
// //             ))}
// //           </div>
// //         </div>

// //         {/* Selection Instructions */}
// //         <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
// //           <div className="flex items-start space-x-3">
// //             <ClipboardDocumentCheckIcon className="h-6 w-6 text-blue-600 mt-0.5" />
// //             <div>
// //               <h3 className="font-semibold text-blue-900">How to Select Winners</h3>
// //               <p className="text-sm text-blue-700 mt-1">
// //                 1. ✅ Best compliant prices are auto-highlighted in <span className="font-bold text-green-700">green</span><br/>
// //                 2. 👆 Click on any compliant bid to select it for that item<br/>
// //                 3. 🔵 Selected bids are highlighted in <span className="font-bold text-blue-700">blue</span><br/>
// //                 4. 🗳️ Committee must vote before awarding<br/>
// //                 5. 🏆 Click <strong>"Award Selected Winners"</strong> when ready
// //               </p>
// //             </div>
// //           </div>
// //         </div>

// //         {/* Comparison Table */}
// //         <div className="bg-white rounded-xl shadow-sm overflow-hidden mb-6">
// //           <div className="overflow-x-auto">
// //             <table className="min-w-full divide-y divide-gray-200">
// //               <thead className="bg-gray-50">
// //                 {table.getHeaderGroups().map(headerGroup => (
// //                   <tr key={headerGroup.id}>
// //                     {headerGroup.headers.map(header => (
// //                       <th key={header.id} className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase" style={{ width: header.getSize() }}>
// //                         {flexRender(header.column.columnDef.header, header.getContext())}
// //                       </th>
// //                     ))}
// //                   </tr>
// //                 ))}
// //               </thead>
// //               <tbody className="bg-white divide-y divide-gray-200">
// //                 {table.getRowModel().rows.map(row => (
// //                   <tr key={row.id} className="hover:bg-gray-50">
// //                     {row.getVisibleCells().map(cell => (
// //                       <td key={cell.id} className="px-3 py-2 whitespace-nowrap">
// //                         {flexRender(cell.column.columnDef.cell, cell.getContext())}
// //                       </td>
// //                     ))}
// //                   </tr>
// //                 ))}
// //               </tbody>
// //             </table>
// //           </div>
// //         </div>

// //         {/* Selection Summary & Award Button */}
// //         <div className="bg-white rounded-xl shadow-sm p-6">
// //           <div className="flex items-center justify-between">
// //             <div>
// //               <h3 className="text-lg font-semibold">Selection Summary</h3>
// //               <p className="text-sm text-gray-500">
// //                 {Object.keys(selectedItems).length} of {data.itemComparison?.length} items have winners selected
// //               </p>
// //             </div>
            
// //             {canAwardTender ? (
// //               <button
// //                 onClick={handleAwardWithSelections}
// //                 disabled={!allItemsSelected}
// //                 className={`px-6 py-3 rounded-lg font-semibold flex items-center transition-all ${
// //                   allItemsSelected 
// //                     ? 'bg-green-600 text-white hover:bg-green-700 shadow-lg hover:shadow-xl' 
// //                     : 'bg-gray-200 text-gray-500 cursor-not-allowed'
// //                 }`}
// //               >
// //                 <TrophyIcon className="h-5 w-5 mr-2" />
// //                 {allItemsSelected ? '🏆 Award Selected Winners' : 'Select winners for all items'}
// //               </button>
// //             ) : quorumReached && majorityApprove ? (
// //               <div className="text-sm text-orange-600 bg-orange-50 px-4 py-2 rounded-lg">
// //                 <LockClosedIcon className="h-4 w-4 inline mr-1" />
// //                 Only Department Head can award
// //               </div>
// //             ) : (
// //               <div className="text-sm text-yellow-600 bg-yellow-50 px-4 py-2 rounded-lg">
// //                 <UserGroupIcon className="h-4 w-4 inline mr-1" />
// //                 Awaiting committee vote quorum
// //               </div>
// //             )}
// //           </div>

// //           {/* Selected Items Summary */}
// //           {Object.keys(selectedItems).length > 0 && (
// //             <div className="mt-4 pt-4 border-t">
// //               <h4 className="font-medium mb-2">Selected Winners:</h4>
// //               <div className="space-y-2">
// //                 {Object.entries(
// //                   Object.entries(selectedItems).reduce((acc, [itemId, bidderId]) => {
// //                     if (!acc[bidderId]) acc[bidderId] = [];
// //                     const item = data.itemComparison.find(i => i.itemId === itemId);
// //                     if (item) acc[bidderId].push(item.itemName);
// //                     return acc;
// //                   }, {})
// //                 ).map(([bidderId, items]) => {
// //                   const bidder = data.bidders.find(b => b.id === bidderId);
// //                   return (
// //                     <div key={bidderId} className="flex items-center justify-between text-sm p-2 bg-gray-50 rounded">
// //                       <span className="font-medium">{bidder?.name}</span>
// //                       <span className="text-gray-500">{items.length} item(s): {items.join(', ')}</span>
// //                     </div>
// //                   );
// //                 })}
// //               </div>
// //             </div>
// //           )}
// //         </div>
// //       </div>

// //       {/* Award Confirmation Modal */}
// //       {showAwardConfirm && (
// //         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAwardConfirm(false)}>
// //           <div className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4" onClick={e => e.stopPropagation()}>
// //             <h3 className="text-lg font-semibold mb-2 flex items-center">
// //               <TrophyIcon className="h-6 w-6 text-yellow-500 mr-2" /> Confirm Award
// //             </h3>
// //             <p className="text-sm text-gray-500 mb-4">You are about to award this tender to the following winners:</p>
            
// //             <div className="space-y-2 mb-4 max-h-40 overflow-y-auto">
// //               {selectedWinners.map((winner, i) => (
// //                 <div key={i} className="p-3 bg-gray-50 rounded-lg">
// //                   <p className="font-medium">{winner.bidderName}</p>
// //                   <p className="text-sm text-gray-500">{winner.items?.length} items - ${winner.items?.reduce((s, item) => s + (item.totalPrice || 0), 0).toLocaleString()}</p>
// //                 </div>
// //               ))}
// //             </div>

// //             <div className="flex space-x-3">
// //               <button onClick={() => setShowAwardConfirm(false)} className="flex-1 py-2 border rounded-lg hover:bg-gray-50">Cancel</button>
// //               <button onClick={confirmAward} disabled={awardMutation.isLoading}
// //                 className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
// //                 {awardMutation.isLoading ? 'Processing...' : '✅ Confirm Award'}
// //               </button>
// //             </div>
// //           </div>
// //         </div>
// //       )}
// //     </div>
// //   );
// // };

// // export default BidComparison;

// import React, { useState } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { useQuery, useMutation, useQueryClient } from 'react-query';
// import axios from 'axios';
// import { motion } from 'framer-motion';
// import {
//   ArrowLeftIcon, TrophyIcon, CheckCircleIcon,
//   UserGroupIcon
// } from '@heroicons/react/24/outline';
// import toast from 'react-hot-toast';
// import LoadingSpinner from '../components/LoadingSpinner';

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
//       const res = await axios.get(`http://localhost:5000/api/bids/comparison/${id}`, {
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
//       const res = await axios.get(`http://localhost:5000/api/tenders/${id}/voting-status`, {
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

//       console.log('🏆 Sending award:', awardedBids);

//       const res = await axios.post(
//         `http://localhost:5000/api/tenders/${id}/award`,
//         { awardedBids, committeeDecision: 'Awarded by item selection' },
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
//   // LOADING
//   // ============================================
//   if (isLoading) return <LoadingSpinner />;
//   if (!data) return <div className="text-center py-12 text-gray-500">No comparison data available</div>;

//   return (
//     <div className="min-h-screen bg-gray-50 pb-24">
//       {/* Header */}
//       <div className="bg-white border-b sticky top-0 z-10">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
//           <div className="flex items-center justify-between">
//             <div className="flex items-center space-x-4">
//               <button onClick={() => navigate('/compare-tenders')} className="p-2 hover:bg-gray-100 rounded-lg">
//                 <ArrowLeftIcon className="h-5 w-5" />
//               </button>
//               <div>
//                 <h1 className="text-2xl font-bold text-gray-900">Bid Comparison & Selection</h1>
//                 <p className="text-sm text-gray-500">{data.tenderInfo?.number} - {data.tenderInfo?.title}</p>
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//         {/* Voting Status Banner */}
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

//         {/* Instructions */}
//         <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
//           <p className="text-sm text-blue-800">
//             🟢 <strong>Green border</strong> = Best price (auto-selected) • 
//             🔵 <strong>Blue border</strong> = Your selection • 
//             👆 <strong>Click any card</strong> to change selection
//           </p>
//         </div>

//         {/* Rankings Bar */}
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

//         {/* Item-by-Item Selection */}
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
//                     // Skip bids with no price
//                     if (bid.unitPrice === null || bid.unitPrice === undefined) {
//                       return (
//                         <div key={bid.bidderId} className="p-4 border border-dashed rounded-xl text-center text-gray-400 text-sm">
//                           <p className="font-medium">{bid.bidderName?.substring(0, 15)}</p>
//                           <p>No bid</p>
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
//                           toast.success(`Selected ${bid.bidderName?.substring(0, 20)}`);
//                         }}
//                         className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
//                           isSelected 
//                             ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-300' 
//                             : isBest 
//                               ? 'border-green-400 bg-green-50 hover:border-green-500' 
//                               : 'border-gray-200 bg-white hover:border-gray-400 hover:shadow-sm'
//                         }`}
//                       >
//                         {/* Bidder Name & Status */}
//                         <div className="flex items-center justify-between mb-2">
//                           <span className="font-semibold text-sm truncate">{bid.bidderName?.substring(0, 18)}</span>
//                           {isSelected && <CheckCircleIcon className="h-5 w-5 text-blue-600 flex-shrink-0" />}
//                         </div>

//                         {/* Price */}
//                         <div className="text-2xl font-bold text-gray-900">${price.toFixed(2)}</div>
//                         <div className="text-xs text-gray-500 mt-1">per {item.unit}</div>

//                         {/* Details */}
//                         <div className="mt-2 space-y-1">
//                           {bid.manufacturer && (
//                             <div className="text-xs text-gray-600">🏭 {bid.manufacturer?.substring(0, 20)}</div>
//                           )}
//                           <div className="text-xs text-gray-500">🚚 {bid.deliveryDays || 'N/A'} days</div>
//                           {bid.compliant === false && (
//                             <span className="text-xs text-red-600">⚠️ Non-compliant</span>
//                           )}
//                         </div>

//                         {/* Badges */}
//                         <div className="mt-2">
//                           {isBest && !isSelected && (
//                             <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
//                               🏆 Best Price
//                             </span>
//                           )}
//                           {isSelected && (
//                             <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
//                               ✅ Selected
//                             </span>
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
//           {/* Left - Status */}
//           <div>
//             <h3 className="font-semibold text-lg">
//               Selection Progress:{' '}
//               <span className={allSelected ? 'text-green-600' : 'text-yellow-600'}>
//                 {selectedCount}/{totalItems} items
//               </span>
//             </h3>
//             {!allSelected && (
//               <p className="text-xs text-red-500 mt-1">Select a winner for each item above</p>
//             )}
//             {allSelected && (
//               <p className="text-xs text-green-600 mt-1">✅ All items have winners selected</p>
//             )}
//           </div>

//           {/* Center - Winners Summary */}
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

//           {/* Right - Award Button */}
//           <button
//             onClick={() => {
//               if (allSelected) {
//                 setShowConfirm(true);
//               } else {
//                 toast.error(`Please select winners for all ${totalItems} items`);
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
//             {/* Modal Header */}
//             <div className="text-center mb-6">
//               <div className="inline-flex p-4 bg-yellow-100 rounded-full mb-3">
//                 <TrophyIcon className="h-10 w-10 text-yellow-600" />
//               </div>
//               <h3 className="text-xl font-bold text-gray-900">Confirm Tender Award</h3>
//               <p className="text-sm text-gray-500 mt-1">
//                 You are about to award <strong>{data.tenderInfo?.title}</strong>
//               </p>
//             </div>

//             {/* Winners List */}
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

//             {/* Voting Status */}
//             {votingStatus && (
//               <div className={`p-3 rounded-lg mb-4 text-sm ${quorumReached ? 'bg-green-50 text-green-800' : 'bg-yellow-50 text-yellow-800'}`}>
//                 <UserGroupIcon className="h-4 w-4 inline mr-1" />
//                 {quorumReached 
//                   ? `✅ Quorum reached: ${votingStatus.approveVotes} approve votes` 
//                   : `⚠️ Quorum not reached: ${votingStatus.votedMembers}/${votingStatus.totalMembers} voted`}
//               </div>
//             )}

//             {/* Action Buttons */}
//             <div className="flex space-x-3">
//               <button 
//                 onClick={() => setShowConfirm(false)} 
//                 className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 font-medium transition-colors"
//               >
//                 Cancel
//               </button>
//               <button 
//                 onClick={() => awardMutation.mutate()} 
//                 disabled={awardMutation.isLoading}
//                 className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 font-medium transition-colors flex items-center justify-center"
//               >
//                 {awardMutation.isLoading ? (
//                   <>
//                     <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24">
//                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
//                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
//                     </svg>
//                     Processing...
//                   </>
//                 ) : (
//                   <>
//                     <TrophyIcon className="h-5 w-5 mr-2" />
//                     Confirm Award
//                   </>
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
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, TrophyIcon, CheckCircleIcon,
  UserGroupIcon, ChartBarIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const BidComparison = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedBids, setSelectedBids] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);

  // ============================================
  // FETCH COMPARISON DATA
  // ============================================
  const { data, isLoading } = useQuery(
    ['comparison', id],
    async () => {
      const res = await axios.get(`http://localhost:5000/api/bids/comparison/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data.data;
    },
    { enabled: !!id }
  );

  // ============================================
  // FETCH VOTING STATUS
  // ============================================
  const { data: votingStatus } = useQuery(
    ['voting', id],
    async () => {
      const res = await axios.get(`http://localhost:5000/api/tenders/${id}/voting-status`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data.data;
    },
    { enabled: !!id }
  );

  // ============================================
  // AUTO-SELECT BEST PRICE PER ITEM
  // ============================================
  React.useEffect(() => {
    if (data?.itemComparison && Object.keys(selectedBids).length === 0) {
      const autoSelect = {};
      data.itemComparison.forEach(item => {
        const validBids = item.bids.filter(b => b.unitPrice !== null && b.unitPrice !== undefined);
        if (validBids.length > 0) {
          const best = validBids.reduce((a, b) => {
            return (parseFloat(a.unitPrice) || 0) < (parseFloat(b.unitPrice) || 0) ? a : b;
          });
          autoSelect[item.itemId] = best.bidderId;
        }
      });
      setSelectedBids(autoSelect);
    }
  }, [data]);

  // ============================================
  // AWARD MUTATION
  // ============================================
  const awardMutation = useMutation({
    mutationFn: async () => {
      const uniqueBidderIds = [...new Set(Object.values(selectedBids))];
      const awardedBids = uniqueBidderIds.map(bidderId => {
        const bidder = data.bidders.find(b => b.id === bidderId);
        return { bidId: bidder?.bidId };
      }).filter(b => b.bidId);

      console.log('🏆 Awarding:', awardedBids);

      const res = await axios.post(
        `http://localhost:5000/api/tenders/${id}/award`,
        { awardedBids, committeeDecision: 'Awarded by item-by-item selection' },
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
      console.error('Award error:', err.response?.data);
      toast.error(err.response?.data?.message || 'Failed to award');
    }
  });

  // ============================================
  // COMPUTED VALUES
  // ============================================
  const totalItems = data?.itemComparison?.length || 0;
  const selectedCount = Object.keys(selectedBids).length;
  const allSelected = totalItems > 0 && selectedCount >= totalItems;
  const quorumReached = votingStatus?.quorumReached;

  const getSelectionSummary = () => {
    const summary = {};
    Object.entries(selectedBids).forEach(([itemId, bidderId]) => {
      if (!summary[bidderId]) summary[bidderId] = { count: 0, items: [], totalValue: 0 };
      summary[bidderId].count++;
      const item = data?.itemComparison?.find(i => i.itemId === itemId);
      const bid = item?.bids?.find(b => b.bidderId === bidderId);
      if (bid && item) {
        summary[bidderId].items.push(item.itemName);
        summary[bidderId].totalValue += parseFloat(bid.totalPrice) || (parseFloat(bid.unitPrice) * item.quantity) || 0;
      }
    });
    return summary;
  };

  // ============================================
  // LOADING / ERROR
  // ============================================
  if (isLoading) return <LoadingSpinner />;
  if (!data) return (
    <div className="text-center py-12">
      <ChartBarIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900">No comparison data available</h3>
      <p className="text-gray-500 mt-2">Make sure bids have been submitted and evaluation has started.</p>
      <button onClick={() => navigate(`/tenders/${id}/evaluate`)} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg">
        Go to Evaluation
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => navigate(`/tenders/${id}/evaluate`)} className="p-2 hover:bg-gray-100 rounded-lg">
                <ArrowLeftIcon className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Bid Comparison & Award</h1>
                <p className="text-sm text-gray-500">{data.tenderInfo?.number} - {data.tenderInfo?.title}</p>
              </div>
            </div>
            <button 
              onClick={() => navigate(`/tenders/${id}/evaluate`)}
              className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm flex items-center"
            >
              <ChartBarIcon className="h-4 w-4 mr-2" />Back to Evaluation
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ============================================ */}
        {/* VOTING STATUS BANNER */}
        {/* ============================================ */}
        {votingStatus && (
          <div className={`p-4 rounded-xl mb-6 border ${
            quorumReached ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <UserGroupIcon className={`h-6 w-6 ${quorumReached ? 'text-green-600' : 'text-yellow-600'}`} />
                <div>
                  <p className="font-semibold text-sm">Committee Voting Status</p>
                  <p className="text-xs">
                    {votingStatus.votedMembers}/{votingStatus.totalMembers} voted • 
                    ✅{votingStatus.approveVotes || 0} approve • 
                    ❌{votingStatus.rejectVotes || 0} reject • 
                    ⏸️{votingStatus.abstainVotes || 0} abstain
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                quorumReached ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {quorumReached ? '✅ Quorum Reached' : `⏳ Need ${(votingStatus.quorumRequired || 0) - (votingStatus.votedMembers || 0)} more`}
              </span>
            </div>
          </div>
        )}

        {/* ============================================ */}
        {/* INSTRUCTIONS */}
        {/* ============================================ */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-1">📋 How to Select Winners</h3>
          <p className="text-sm text-blue-800">
            🟢 <strong>Green</strong> = Best price (auto-selected) • 
            🔵 <strong>Blue</strong> = Your selection • 
            👆 <strong>Click any card</strong> to change • 
            🏆 <strong>Award button</strong> at bottom of page
          </p>
        </div>

        {/* ============================================ */}
        {/* RANKINGS BAR */}
        {/* ============================================ */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <h3 className="text-lg font-semibold mb-3">🏆 Bidder Rankings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {data.rankings?.slice(0, 4).map((rank, i) => (
              <div key={rank.bidderName} className={`p-3 rounded-xl border-2 ${i === 0 ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xl font-bold text-gray-400">#{rank.rank}</span>
                  {i === 0 && <TrophyIcon className="h-5 w-5 text-yellow-500" />}
                </div>
                <div className="font-semibold text-sm truncate">{rank.bidderName}</div>
                <div className="text-sm font-bold text-blue-600">{rank.weightedScore?.toFixed(1)}%</div>
                <div className="text-xs">${rank.totalValue?.toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ============================================ */}
        {/* ITEM-BY-ITEM SELECTION */}
        {/* ============================================ */}
        <div className="space-y-4 mb-6">
          {data.itemComparison?.map((item) => {
            const validBids = item.bids.filter(b => b.unitPrice !== null && b.unitPrice !== undefined);
            const bestPrice = validBids.length > 0 
              ? Math.min(...validBids.map(b => parseFloat(b.unitPrice) || 0)) 
              : null;

            return (
              <div key={item.itemId} className="bg-white rounded-xl shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">{item.itemName}</h3>
                    <p className="text-sm text-gray-500">
                      Qty: {item.quantity} {item.unit} • Budget: ${item.estimatedBudget?.toLocaleString()}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                    {validBids.length} bid{validBids.length !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {item.bids.map(bid => {
                    if (bid.unitPrice === null || bid.unitPrice === undefined) {
                      return (
                        <div key={bid.bidderId} className="p-4 border border-dashed rounded-xl text-center text-gray-400 text-sm">
                          <p className="font-medium">{bid.bidderName?.substring(0, 15)}</p>
                          <p>No bid submitted</p>
                        </div>
                      );
                    }

                    const price = parseFloat(bid.unitPrice) || 0;
                    const isBest = price === bestPrice && price > 0;
                    const isSelected = selectedBids[item.itemId] === bid.bidderId;

                    return (
                      <motion.button
                        key={bid.bidderId}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setSelectedBids(prev => ({ ...prev, [item.itemId]: bid.bidderId }));
                          toast.success(`Selected ${bid.bidderName?.substring(0, 20)} for ${item.itemName?.substring(0, 30)}`);
                        }}
                        className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-300' 
                            : isBest 
                              ? 'border-green-400 bg-green-50 hover:border-green-500' 
                              : 'border-gray-200 bg-white hover:border-gray-400 hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-semibold text-sm truncate">{bid.bidderName?.substring(0, 18)}</span>
                          {isSelected && <CheckCircleIcon className="h-5 w-5 text-blue-600 flex-shrink-0" />}
                        </div>
                        <div className="text-2xl font-bold text-gray-900">${price.toFixed(2)}</div>
                        <div className="text-xs text-gray-500 mt-1">per {item.unit}</div>
                        <div className="mt-2 space-y-1">
                          {bid.manufacturer && <div className="text-xs text-gray-600">🏭 {bid.manufacturer?.substring(0, 20)}</div>}
                          <div className="text-xs text-gray-500">🚚 {bid.deliveryDays || 'N/A'} days</div>
                        </div>
                        <div className="mt-2">
                          {isBest && !isSelected && (
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">🏆 Best Price</span>
                          )}
                          {isSelected && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">✅ Selected</span>
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================ */}
      {/* STICKY BOTTOM BAR - AWARD BUTTON */}
      {/* ============================================ */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-2xl p-4 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-lg">
              Selection:{' '}
              <span className={allSelected ? 'text-green-600' : 'text-yellow-600'}>
                {selectedCount}/{totalItems} items
              </span>
            </h3>
            {!allSelected && <p className="text-xs text-red-500 mt-1">Select a winner for each item above</p>}
            {allSelected && <p className="text-xs text-green-600 mt-1">✅ Ready to award!</p>}
          </div>

          <div className="hidden lg:flex items-center space-x-2">
            {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
              const bidder = data.bidders.find(b => b.id === bidderId);
              return (
                <div key={bidderId} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full">
                  <span className="font-medium">{bidder?.name?.substring(0, 12)}</span>
                  <span className="ml-1">({info.count})</span>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => {
              if (allSelected) {
                setShowConfirm(true);
              } else {
                toast.error(`Please select winners for all ${totalItems} items (${selectedCount} selected)`);
              }
            }}
            className={`px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg ${
              allSelected 
                ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl cursor-pointer animate-pulse' 
                : 'bg-gray-300 text-gray-500 cursor-pointer'
            }`}
          >
            🏆 Award Winners ({selectedCount}/{totalItems})
          </button>
        </div>
      </div>

      {/* ============================================ */}
      {/* CONFIRMATION MODAL */}
      {/* ============================================ */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setShowConfirm(false)}>
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4 shadow-2xl" 
            onClick={e => e.stopPropagation()}
          >
            <div className="text-center mb-6">
              <div className="inline-flex p-4 bg-yellow-100 rounded-full mb-3">
                <TrophyIcon className="h-10 w-10 text-yellow-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900">Confirm Tender Award</h3>
              <p className="text-sm text-gray-500 mt-1">
                You are about to award <strong>{data.tenderInfo?.title}</strong>
              </p>
            </div>

            <div className="space-y-3 mb-6 max-h-48 overflow-y-auto">
              <h4 className="font-semibold text-sm text-gray-700">Selected Winners:</h4>
              {Object.entries(getSelectionSummary()).map(([bidderId, info]) => {
                const bidder = data.bidders.find(b => b.id === bidderId);
                return (
                  <div key={bidderId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                    <div>
                      <p className="font-semibold text-gray-900">{bidder?.name}</p>
                      <p className="text-xs text-gray-500">{info.count} item(s) awarded</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-700">${info.totalValue.toLocaleString()}</p>
                      <p className="text-xs text-gray-400">Total Value</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {votingStatus && (
              <div className={`p-3 rounded-lg mb-4 text-sm ${quorumReached ? 'bg-green-50 text-green-800' : 'bg-yellow-50 text-yellow-800'}`}>
                <UserGroupIcon className="h-4 w-4 inline mr-1" />
                {quorumReached 
                  ? `✅ Quorum reached: ${votingStatus.approveVotes} approve votes` 
                  : `⚠️ Quorum not reached: ${votingStatus.votedMembers}/${votingStatus.totalMembers} voted`}
              </div>
            )}

            <div className="flex space-x-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-50 font-medium">
                Cancel
              </button>
              <button onClick={() => awardMutation.mutate()} disabled={awardMutation.isLoading}
                className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 font-medium flex items-center justify-center">
                {awardMutation.isLoading ? (
                  <><svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Processing...</>
                ) : (
                  <><TrophyIcon className="h-5 w-5 mr-2" />Confirm Award</>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default BidComparison;