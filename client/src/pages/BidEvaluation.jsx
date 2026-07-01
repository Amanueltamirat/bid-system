// import React, { useState } from 'react';
// import { useParams, useNavigate } from 'react-router-dom';
// import { useQuery, useMutation, useQueryClient } from 'react-query';
// import axios from 'axios';
// import { motion } from 'framer-motion';
// import {
//   ArrowLeftIcon, CheckCircleIcon, DocumentTextIcon,
//   CurrencyDollarIcon, TruckIcon, ShieldCheckIcon,
//   ChartBarIcon, UserGroupIcon, TrophyIcon,
//   ChevronDownIcon, ChevronRightIcon
// } from '@heroicons/react/24/outline';
// import toast from 'react-hot-toast';
// import LoadingSpinner from '../components/LoadingSpinner';

// const BidEvaluation = () => {
//   const { id } = useParams();
//   const navigate = useNavigate();
//   const queryClient = useQueryClient();

//   const [selectedBidId, setSelectedBidId] = useState(null);
//   const [scores, setScores] = useState({});
//   const [comments, setComments] = useState({});
//   const [showAwardDialog, setShowAwardDialog] = useState(false);
//   const [awardedBidId, setAwardedBidId] = useState(null);
//   const [evaluationSubmitted, setEvaluationSubmitted] = useState(false);

//   // Fetch tender
//   const { data: tender } = useQuery(['tender', id], async () => {
//     const res = await axios.get(`http://localhost:5000/api/tenders/${id}`, {
//       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
//     });
//     return res.data.data;
//   }, { enabled: !!id });

//   // Fetch bids
//   const { data: bids, isLoading, refetch: refetchBids } = useQuery(['bids-eval', id], async () => {
//     const res = await axios.get(`http://localhost:5000/api/bids/tender/${id}/evaluation`, {
//       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
//     });
//     return res.data.data || [];
//   }, { enabled: !!id });

//   // Fetch voting status
//   const { data: votingStatus } = useQuery(['voting-status', id], async () => {
//     const res = await axios.get(`http://localhost:5000/api/tenders/${id}/voting-status`, {
//       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
//     });
//     return res.data.data;
//   }, { enabled: !!id });

//   // Save evaluation mutation
//   const saveMutation = useMutation(async ({ bidId, scores, comment }) => {
//     const res = await axios.post(`http://localhost:5000/api/bids/${bidId}/evaluate`, {
//       scores,
//       comments: { general: comment },
//       evaluationType: 'full'
//     }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
//     return res.data;
//   }, {
//     onSuccess: () => {
//       toast.success('✅ Evaluation saved!');
//       refetchBids();
//     },
//     onError: (err) => toast.error('❌ ' + (err.response?.data?.message || 'Failed'))
//   });

//   // Submit final evaluation
// const submitMutation = useMutation({
//   mutationFn: async () => {
//     const response = await fetch(`http://localhost:5000/api/tenders/${id}/submit-evaluation`, {
//       method: 'POST',
//       headers: {
//         'Authorization': `Bearer ${localStorage.getItem('token')}`,
//         'Content-Type': 'application/json'
//       },
//       body: JSON.stringify({
//         bids: bids?.map(b => ({ bidId: b._id, recommendation: 'SHORTLIST' })) || [],
//         committeeNotes: comments.committee || ''
//       })
//     });
//     return response.json();
//   },
//   onSuccess: (data) => {
//     console.log('✅ Success:', data);
    
//     // ✅ Show alert (if toast isn't working)
//     alert('✅ Final evaluation submitted successfully!');
    
//     // ✅ Show toast
//     toast.success('✅ Final evaluation submitted!');
    
//     // ✅ Disable the button by changing state
//     setEvaluationSubmitted(true);
    
//     // ✅ Refresh data
//     refetchBids();
//     queryClient.invalidateQueries(['tender', id]);
//   },
//   onError: (error) => {
//     console.error('❌ Error:', error);
//     alert('❌ Failed: ' + error.message);
//     toast.error('❌ Failed: ' + error.message);
//   }
// });

//   // Award mutation
//   const awardMutation = useMutation({
//   mutationFn: async () => {
//     console.log('🏆 Awarding to bid:', awardedBidId);
    
//     const response = await axios.post(
//       `http://localhost:5000/api/tenders/${id}/award`,
//       {
//         awardedBids: [{ bidId: awardedBidId }],  // ✅ Send as array of objects
//         committeeDecision: 'Awarded based on evaluation scores'
//       },
//       { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
//     );
    
//     console.log('✅ Award response:', response.data);
//     return response.data;
//   },
//   onSuccess: (data) => {
//     toast.success('🏆 Tender awarded successfully!');
//     setShowAwardDialog(false);
//     queryClient.invalidateQueries(['tender', id]);
//     navigate(`/tenders/${id}`);
//   },
//   onError: (error) => {
//     console.error('❌ Award error:', error.response?.data);
//     const message = error.response?.data?.message || 'Failed to award tender';
//     toast.error('❌ ' + message);
//     alert('❌ Award failed: ' + message);
//   }
// });

//   const selectedBid = bids?.find(b => b._id === selectedBidId);
//   const evaluatedCount = bids?.filter(b => b.totalWeightedScore > 0).length || 0;
//   const totalCount = bids?.length || 0;
//   const allEvaluated = totalCount > 0 && evaluatedCount === totalCount;
  
//   console.log('📊 Eval Status:', { evaluatedCount, totalCount, allEvaluated })

//   const canAward = votingStatus?.quorumReached && votingStatus?.majorityDecision === 'APPROVE';

//   const handleSave = () => {
//     if (!selectedBidId) return;
//     saveMutation.mutate({
//       bidId: selectedBidId,
//       scores: scores[selectedBidId] || {},
//       comment: comments[selectedBidId] || ''
//     });
//   };

//   if (isLoading) return <LoadingSpinner />;

//   return (
//     <div className="min-h-screen bg-gray-50 p-6">
//       {/* Header */}
//       <div className="flex items-center justify-between mb-6">
//         <div className="flex items-center space-x-4">
//           <button onClick={() => navigate(`/tenders/${id}`)} className="p-2 hover:bg-gray-100 rounded-lg">
//             <ArrowLeftIcon className="h-5 w-5" />
//           </button>
//           <div>
//             <h1 className="text-2xl font-bold text-gray-900">Bid Evaluation</h1>
//             <p className="text-sm text-gray-500">{tender?.tenderNumber} - {tender?.title}</p>
//           </div>
//         </div>
//         <button onClick={() => navigate(`/tenders/${id}/comparison`)} className="px-4 py-2 border rounded-lg hover:bg-gray-50 text-sm flex items-center">
//           <ChartBarIcon className="h-4 w-4 mr-2" />Comparison
//         </button>
//       </div>

//       {/* Progress */}
//       <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
//         <div className="flex justify-between text-sm mb-2">
//           <span>Evaluation Progress</span>
//           <span>{evaluatedCount}/{totalCount} bids</span>
//         </div>
//         <div className="w-full bg-gray-200 rounded-full h-3">
//           <div className="bg-blue-600 h-3 rounded-full" style={{ width: `${totalCount > 0 ? (evaluatedCount/totalCount)*100 : 0}%` }} />
//         </div>
//       </div>

//       {evaluationSubmitted && (
//   <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
//     <div className="flex items-center">
//       <CheckCircleIcon className="h-6 w-6 text-green-500 mr-2" />
//       <div>
//         <p className="font-medium text-green-800">Final Evaluation Submitted!</p>
//         <p className="text-sm text-green-600">Committee voting can now begin.</p>
//       </div>
//     </div>
//   </div>
// )}


//       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//         {/* LEFT - Bids List */}
//         <div className="space-y-4">
//           <div className="bg-white rounded-xl shadow-sm p-4">
//             <h3 className="font-semibold mb-3">Bids ({totalCount})</h3>
//             <div className="space-y-2">
//               {bids?.map(bid => {
//                 const ws = bid.totalWeightedScore || 0;
//                 return (
//                   <div key={bid._id} onClick={() => setSelectedBidId(bid._id)}
//                     className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
//                       selectedBidId === bid._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
//                     }`}>
//                     <div className="flex justify-between items-center">
//                       <span className="font-medium text-sm truncate">{bid.bidder?.companyName || 'Unknown'}</span>
//                       <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
//                         ws >= 85 ? 'bg-green-100 text-green-800' : ws >= 70 ? 'bg-blue-100 text-blue-800' :
//                         ws > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500'
//                       }`}>{ws > 0 ? `${ws.toFixed(1)}%` : 'Pending'}</span>
//                     </div>
//                     <p className="text-xs text-gray-500 mt-1">#{bid.bidNumber} • ${bid.totalBidValue?.toLocaleString()}</p>
//                     {/* Mini score bars */}
//                     <div className="grid grid-cols-4 gap-1 mt-2">
//                       {['technicalScore','financialScore','deliveryScore','complianceScore'].map((key, i) => {
//                         const colors = ['bg-blue-500','bg-green-500','bg-yellow-500','bg-purple-500'];
//                         const labels = ['T','F','D','C'];
//                         return (
//                           <div key={key} className="text-center">
//                             <div className="w-full bg-gray-100 rounded-full h-1">
//                               <div className={`${colors[i]} h-1 rounded-full`} style={{ width: `${bid[key] || 0}%` }} />
//                             </div>
//                             <span className="text-[9px] text-gray-500">{labels[i]}:{bid[key]?.toFixed(0)||0}</span>
//                           </div>
//                         );
//                       })}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>

//           {/* Actions */}
//           <div className="bg-white rounded-xl shadow-sm p-4 space-y-2">
//             <p className="text-xs text-gray-500 mb-1">Evaluated: {evaluatedCount}/{totalCount} | Quorum: {votingStatus?.quorumReached ? '✅' : '❌'}</p>
            
            
//             <button 
//                 onClick={() => submitMutation.mutate()}
//                 disabled={!allEvaluated || submitMutation.isLoading || evaluationSubmitted}
//                 className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
//                   evaluationSubmitted 
//                     ? 'bg-green-100 text-green-700 cursor-not-allowed'
//                     : allEvaluated 
//                       ? 'bg-green-600 text-white hover:bg-green-700' 
//                       : 'bg-gray-200 text-gray-500 cursor-not-allowed'
//                 }`}
//               >
//                 <CheckCircleIcon className="h-4 w-4 inline mr-1" />
//                 {evaluationSubmitted ? '✅ Evaluation Submitted' : 
//                 submitMutation.isLoading ? 'Submitting...' : 'Submit Final Evaluation'}
//               </button>

//             <button onClick={() => setShowAwardDialog(true)}
//               disabled={!canAward}
//               className={`w-full py-2 rounded-lg text-sm font-medium transition-colors ${
//                 canAward ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-500 cursor-not-allowed'
//               }`}>
//               <TrophyIcon className="h-4 w-4 inline mr-1" />
//               Award Tender
//             </button>
//           </div>
//         </div>

//         {/* RIGHT - Scoring Form */}
//         <div className="lg:col-span-2">
//           {selectedBid ? (
//             <div className="bg-white rounded-xl shadow-sm p-6">
//               <div className="flex justify-between items-center mb-4 pb-4 border-b">
//                 <div>
//                   <h2 className="text-xl font-semibold">{selectedBid.bidder?.companyName}</h2>
//                   <p className="text-sm text-gray-500">#{selectedBid.bidNumber} • ${selectedBid.totalBidValue?.toLocaleString()}</p>
//                 </div>
//                 <div className="text-right">
//                   <p className="text-xs text-gray-500">Weighted Score</p>
//                   <p className="text-3xl font-bold text-blue-600">{selectedBid.totalWeightedScore?.toFixed(1) || '0.0'}%</p>
//                 </div>
//               </div>

//               {/* Score cards */}
//               <div className="grid grid-cols-4 gap-3 mb-6">
//                 {[
//                   { label: 'Technical', key: 'technicalScore', color: 'blue', emoji: '🔧' },
//                   { label: 'Financial', key: 'financialScore', color: 'green', emoji: '💰' },
//                   { label: 'Delivery', key: 'deliveryScore', color: 'yellow', emoji: '🚚' },
//                   { label: 'Compliance', key: 'complianceScore', color: 'purple', emoji: '✅' },
//                 ].map(s => (
//                   <div key={s.key} className={`text-center p-3 bg-${s.color}-50 rounded-lg border border-${s.color}-200`}>
//                     <p className="text-xs text-gray-500">{s.label}</p>
//                     <p className="text-2xl font-bold">{selectedBid[s.key]?.toFixed(0) || 0}</p>
//                   </div>
//                 ))}
//               </div>

//               {/* Sliders */}
//               <h3 className="font-semibold mb-4">Update Scores</h3>
//               {['technicalScore','financialScore','deliveryScore','complianceScore'].map(key => {
//                 const labels = { technicalScore: 'Technical Score 🔧', financialScore: 'Financial Score 💰', deliveryScore: 'Delivery Score 🚚', complianceScore: 'Compliance Score ✅' };
//                 const currentVal = scores[selectedBidId]?.[key] ?? selectedBid?.[key] ?? 0;
//                 const colors = { technicalScore: 'blue', financialScore: 'green', deliveryScore: 'yellow', complianceScore: 'purple' };
//                 return (
//                   <div key={key} className="mb-4">
//                     <div className="flex justify-between mb-1">
//                       <label className="text-sm font-medium">{labels[key]}</label>
//                       <span className="font-bold">{currentVal}</span>
//                     </div>
//                     <input type="range" min="0" max="100" value={currentVal}
//                       onChange={(e) => setScores(prev => ({ ...prev, [selectedBidId]: { ...prev[selectedBidId], [key]: parseInt(e.target.value) } }))}
//                       className={`w-full h-2 bg-gray-200 rounded-lg cursor-pointer accent-${colors[key]}-600`} />
//                   </div>
//                 );
//               })}

//               {/* Comment */}
//               <div className="mb-4">
//                 <label className="block text-sm font-medium mb-1">Comments</label>
//                 <textarea value={comments[selectedBidId] || ''}
//                   onChange={(e) => setComments(prev => ({ ...prev, [selectedBidId]: e.target.value }))}
//                   className="w-full px-3 py-2 border rounded-lg text-sm" rows="2" placeholder="Evaluation notes..." />
//               </div>

//               <button onClick={handleSave} disabled={saveMutation.isLoading}
//                 className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium">
//                 {saveMutation.isLoading ? '💾 Saving...' : '💾 Save Evaluation'}
//               </button>
//             </div>
//           ) : (
//             <div className="bg-white rounded-xl shadow-sm p-12 text-center">
//               <DocumentTextIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
//               <h3 className="text-lg font-medium">Select a Bid</h3>
//               <p className="text-gray-500">Choose a bid from the left panel</p>
//             </div>
//           )}
//         </div>
//       </div>

//       {/* Award Modal */}
//       {showAwardDialog && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setShowAwardDialog(false)}>
//           <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
//             <h3 className="text-lg font-semibold mb-4">🏆 Award Tender</h3>
//             <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
//               {bids?.sort((a,b) => (b.totalWeightedScore||0) - (a.totalWeightedScore||0)).map(bid => (
//                 <label key={bid._id} className={`flex items-center p-3 border-2 rounded-lg cursor-pointer ${awardedBidId === bid._id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
//                   <input type="radio" name="award" value={bid._id} checked={awardedBidId === bid._id}
//                     onChange={e => setAwardedBidId(e.target.value)} className="mr-3" />
//                   <div>
//                     <p className="font-medium">{bid.bidder?.companyName}</p>
//                     <p className="text-sm text-gray-500">Score: {bid.totalWeightedScore?.toFixed(1)}% • ${bid.totalBidValue?.toLocaleString()}</p>
//                   </div>
//                 </label>
//               ))}
//             </div>
//             <div className="flex space-x-3">
//               <button onClick={() => setShowAwardDialog(false)} className="flex-1 py-2 border rounded-lg">Cancel</button>
//               <button onClick={() => awardMutation.mutate()} disabled={!awardedBidId || awardMutation.isLoading}
//                 className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
//                 {awardMutation.isLoading ? 'Processing...' : 'Confirm Award'}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };

// export default BidEvaluation;
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeftIcon, CheckCircleIcon, DocumentTextIcon,
  CurrencyDollarIcon, TruckIcon, ShieldCheckIcon,
  ChartBarIcon, UserGroupIcon,
  ChevronDownIcon, ChevronRightIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

const BidEvaluation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedBidId, setSelectedBidId] = useState(null);
  const [scores, setScores] = useState({});
  const [comments, setComments] = useState({});
  const [evaluationSubmitted, setEvaluationSubmitted] = useState(false);

  // Fetch tender
  const { data: tender } = useQuery(['tender', id], async () => {
    const res = await axios.get(`http://localhost:5000/api/tenders/${id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return res.data.data;
  }, { enabled: !!id });

  // Fetch bids with evaluation data
  const { data: bids, isLoading, refetch: refetchBids } = useQuery(['bids-eval', id], async () => {
    const res = await axios.get(`http://localhost:5000/api/bids/tender/${id}/evaluation`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return res.data.data || [];
  }, { enabled: !!id });

  // Fetch voting status
  const { data: votingStatus } = useQuery(['voting-status', id], async () => {
    const res = await axios.get(`http://localhost:5000/api/tenders/${id}/voting-status`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return res.data.data;
  }, { enabled: !!id });

  // Save evaluation mutation
  const saveMutation = useMutation({
    mutationFn: async ({ bidId, scores, comment }) => {
      const res = await axios.post(`http://localhost:5000/api/bids/${bidId}/evaluate`, {
        scores,
        comments: { general: comment },
        evaluationType: 'full'
      }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      return res.data;
    },
    onSuccess: () => {
      toast.success('✅ Evaluation saved!');
      refetchBids();
    },
    onError: (err) => toast.error('❌ ' + (err.response?.data?.message || 'Failed'))
  });

  // Submit final evaluation mutation
  const submitMutation = useMutation({
    mutationFn: async () => {
      const response = await axios.post(`http://localhost:5000/api/tenders/${id}/submit-evaluation`, {
        bids: bids?.map(b => ({ bidId: b._id, recommendation: 'SHORTLIST' })) || [],
        committeeNotes: comments.committee || ''
      }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success('✅ Final evaluation submitted!');
      setEvaluationSubmitted(true);
      refetchBids();
      queryClient.invalidateQueries(['tender', id]);
    },
    onError: (error) => {
      toast.error('❌ ' + (error.response?.data?.message || 'Failed'));
    }
  });

  const selectedBid = bids?.find(b => b._id === selectedBidId);
  const evaluatedCount = bids?.filter(b => b.totalWeightedScore > 0).length || 0;
  const totalCount = bids?.length || 0;
  const allEvaluated = totalCount > 0 && evaluatedCount === totalCount;

  const handleSave = () => {
    if (!selectedBidId) return;
    saveMutation.mutate({
      bidId: selectedBidId,
      scores: scores[selectedBidId] || {},
      comment: comments[selectedBidId] || ''
    });
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate(`/tenders/${id}`)} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Bid Evaluation</h1>
            <p className="text-sm text-gray-500">{tender?.tenderNumber} - {tender?.title}</p>
          </div>
        </div>
        {/* ✅ Navigation to Comparison */}
        <button 
          onClick={() => navigate(`/tenders/${id}/comparison`)} 
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm flex items-center"
        >
          <ChartBarIcon className="h-4 w-4 mr-2" />Go to Comparison & Award →
        </button>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span>Evaluation Progress</span>
          <span className="font-semibold">{evaluatedCount}/{totalCount} bids evaluated</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div 
            className={`h-3 rounded-full transition-all duration-500 ${allEvaluated ? 'bg-green-500' : 'bg-blue-600'}`}
            style={{ width: `${totalCount > 0 ? (evaluatedCount/totalCount)*100 : 0}%` }} 
          />
        </div>
        {allEvaluated && (
          <p className="text-xs text-green-600 mt-2">✅ All bids have been evaluated! You can now submit the final evaluation.</p>
        )}
      </div>

      {/* Submitted Banner */}
      {evaluationSubmitted && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <CheckCircleIcon className="h-6 w-6 text-green-500 mr-2" />
            <div>
              <p className="font-medium text-green-800">Final Evaluation Submitted!</p>
              <p className="text-sm text-green-600">
                Go to <button onClick={() => navigate(`/tenders/${id}/comparison`)} className="text-blue-600 hover:underline font-medium">Bid Comparison</button> to select winners and award the tender.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT - Bids List */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm p-4">
            <h3 className="font-semibold mb-3">Bids ({totalCount})</h3>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {bids?.map(bid => {
                const ws = bid.totalWeightedScore || 0;
                return (
                  <div 
                    key={bid._id} 
                    onClick={() => setSelectedBidId(bid._id)}
                    className={`p-3 border-2 rounded-lg cursor-pointer transition-all ${
                      selectedBidId === bid._id ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-sm truncate">{bid.bidder?.companyName || 'Unknown'}</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        ws >= 85 ? 'bg-green-100 text-green-800' : 
                        ws >= 70 ? 'bg-blue-100 text-blue-800' :
                        ws > 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {ws > 0 ? `${ws.toFixed(1)}%` : 'Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">#{bid.bidNumber} • ${bid.totalBidValue?.toLocaleString()}</p>
                    
                    {/* Mini score bars */}
                    <div className="grid grid-cols-4 gap-1 mt-2">
                      {[
                        { key: 'technicalScore', label: 'T', color: 'bg-blue-500' },
                        { key: 'financialScore', label: 'F', color: 'bg-green-500' },
                        { key: 'deliveryScore', label: 'D', color: 'bg-yellow-500' },
                        { key: 'complianceScore', label: 'C', color: 'bg-purple-500' },
                      ].map((s, i) => (
                        <div key={s.key} className="text-center">
                          <div className="w-full bg-gray-100 rounded-full h-1">
                            <div className={`${s.color} h-1 rounded-full`} style={{ width: `${bid[s.key] || 0}%` }} />
                          </div>
                          <span className="text-[9px] text-gray-500">{s.label}:{bid[s.key]?.toFixed(0)||0}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              {(!bids || bids.length === 0) && (
                <p className="text-center text-gray-500 py-8">No bids submitted yet</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="bg-white rounded-xl shadow-sm p-4 space-y-2">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Evaluated: {evaluatedCount}/{totalCount}</span>
              <span>Votes: {votingStatus?.votedMembers || 0}/{votingStatus?.totalMembers || 0}</span>
            </div>
            
            {/* Submit Final Evaluation */}
            <button 
              onClick={() => submitMutation.mutate()}
              disabled={!allEvaluated || submitMutation.isLoading || evaluationSubmitted}
              className={`w-full py-2.5 rounded-lg text-sm font-medium transition-colors ${
                evaluationSubmitted 
                  ? 'bg-green-100 text-green-700 cursor-not-allowed'
                  : allEvaluated 
                    ? 'bg-green-600 text-white hover:bg-green-700' 
                    : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              <CheckCircleIcon className="h-4 w-4 inline mr-1" />
              {evaluationSubmitted ? '✅ Evaluation Submitted' : 
               submitMutation.isLoading ? 'Submitting...' : 'Submit Final Evaluation'}
            </button>

            {/* ✅ Go to Comparison Button - Replaces Award */}
            <button 
              onClick={() => navigate(`/tenders/${id}/comparison`)}
              className="w-full py-2.5 rounded-lg text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <ChartBarIcon className="h-4 w-4 inline mr-1" />
              Go to Bid Comparison & Award →
            </button>
          </div>
        </div>

        {/* RIGHT - Scoring Form */}
        <div className="lg:col-span-2">
          {selectedBid ? (
            <motion.div 
              key={selectedBid._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm p-6"
            >
              <div className="flex justify-between items-center mb-6 pb-4 border-b">
                <div>
                  <h2 className="text-xl font-semibold">{selectedBid.bidder?.companyName}</h2>
                  <p className="text-sm text-gray-500">#{selectedBid.bidNumber} • ${selectedBid.totalBidValue?.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Weighted Score</p>
                  <p className="text-3xl font-bold text-blue-600">{selectedBid.totalWeightedScore?.toFixed(1) || '0.0'}%</p>
                </div>
              </div>

              {/* Score Cards */}
              <div className="grid grid-cols-4 gap-3 mb-6">
                {[
                  { label: 'Technical', key: 'technicalScore', color: 'blue', emoji: '🔧' },
                  { label: 'Financial', key: 'financialScore', color: 'green', emoji: '💰' },
                  { label: 'Delivery', key: 'deliveryScore', color: 'yellow', emoji: '🚚' },
                  { label: 'Compliance', key: 'complianceScore', color: 'purple', emoji: '✅' },
                ].map(s => (
                  <div key={s.key} className={`text-center p-3 bg-${s.color}-50 rounded-lg border border-${s.color}-200`}>
                    <p className="text-xs text-gray-500 mb-1">{s.label}</p>
                    <p className="text-2xl font-bold">{selectedBid[s.key]?.toFixed(0) || 0}</p>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                      <div className={`bg-${s.color}-500 h-1.5 rounded-full`} style={{ width: `${selectedBid[s.key] || 0}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Sliders */}
              <h3 className="font-semibold mb-4">Update Scores</h3>
              <div className="space-y-4 mb-6">
                {[
                  { key: 'technicalScore', label: '🔧 Technical Score', color: 'blue' },
                  { key: 'financialScore', label: '💰 Financial Score', color: 'green' },
                  { key: 'deliveryScore', label: '🚚 Delivery Score', color: 'yellow' },
                  { key: 'complianceScore', label: '✅ Compliance Score', color: 'purple' },
                ].map(item => {
                  const currentVal = scores[selectedBidId]?.[item.key] ?? selectedBid?.[item.key] ?? 0;
                  return (
                    <div key={item.key}>
                      <div className="flex justify-between mb-1">
                        <label className="text-sm font-medium">{item.label}</label>
                        <span className="font-bold text-lg">{currentVal}</span>
                      </div>
                      <input 
                        type="range" min="0" max="100" value={currentVal}
                        onChange={(e) => setScores(prev => ({ 
                          ...prev, 
                          [selectedBidId]: { ...prev[selectedBidId], [item.key]: parseInt(e.target.value) } 
                        }))}
                        className={`w-full h-2 bg-gray-200 rounded-lg cursor-pointer accent-${item.color}-600`} 
                      />
                      <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                        <span>0</span><span>25</span><span>50</span><span>75</span><span>100</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Comments */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Evaluation Comments</label>
                <textarea 
                  value={comments[selectedBidId] || ''}
                  onChange={(e) => setComments(prev => ({ ...prev, [selectedBidId]: e.target.value }))}
                  className="w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" 
                  rows="3" 
                  placeholder="Add your evaluation notes, observations, or recommendations..." 
                />
              </div>

              {/* Save Button */}
              <button 
                onClick={handleSave} 
                disabled={saveMutation.isLoading}
                className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
              >
                {saveMutation.isLoading ? (
                  <span className="flex items-center justify-center">💾 Saving...</span>
                ) : (
                  <span className="flex items-center justify-center">💾 Save Evaluation</span>
                )}
              </button>

              {/* AI Analysis */}
              {selectedBid.aiAnalysis && (
                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2">🤖 AI Analysis</h4>
                  <p className="text-sm text-blue-800">{selectedBid.aiAnalysis.summary}</p>
                  {selectedBid.aiAnalysis.strengths?.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-medium text-green-700">Strengths:</p>
                      <ul className="text-xs text-green-600 list-disc list-inside">
                        {selectedBid.aiAnalysis.strengths.map((s, i) => <li key={i}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm p-12 text-center">
              <DocumentTextIcon className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Bid</h3>
              <p className="text-gray-500">Choose a bid from the left panel to view details and score it</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BidEvaluation;