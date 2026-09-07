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
          <div className="overflow-auto ">
            <table className="border-collapse text-[11px] leading-tight">
              <thead className="bg-gray-100 sticky top-0 z-20">
                <tr>
                  <th className="sticky left-0 bg-gray-100 z-30 px-2 py-1.5 text-left font-medium text-gray-600 min-w-37.5">
                    Item
                  </th>
                  {bidders.map((bidder) => (
                    <th key={bidder.id} className="px-1 py-1.5 text-center min-w-27.5">
                      <div className="font-semibold text-gray-800 truncate" title={bidder.name}>
                        {bidder.name.length > 15 ? bidder.name.substring(0, 15) + '...' : bidder.name}
                      </div>
                      {/* <div className="text-gray-500 text-[10px]">${bidder.totalValue?.toLocaleString()}</div>
                      <div className="text-blue-600 font-bold text-[10px]">
                        {bidder.scores?.weighted?.toFixed(1)}%
                      </div> */}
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
                      <td className="sticky left-0 bg-white px-2 py-1 border-b border-r border-gray-600 font-medium">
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
                          <td key={bidder.id} className="px-0.5 py-0.5 text-center border-b border-r border-gray-600 ">
                            <button
                              onClick={() => {
                                setSelectedBids((prev) => ({ ...prev, [item.itemId]: bidder.id }));
                                toast.success(`Selected ${bidder.name?.substring(0, 20)}`);
                              }}
                              className={` w-full px-1 py-0.5 rounded border transition-colors ${
                                isSelected
                                  ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-300'
                                  : isBest
                                  ? 'bg-green-50 border-green-400'
                                  : 'bg-white border-none hover:border-gray-300'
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
                if (!quorumReached) {
                  toast.error('Committee voting quorum has not been reached yet.');
                  return;
                }
                if (votingStatus?.majorityDecision !== 'APPROVE') {
                  toast.error('Committee has not approved this tender. Award is not allowed.');
                  return;
                }
                if (!allSelected) {
                  toast.error(`Please select winners for all ${totalItems} items`);
                  return;
                }
                setShowConfirm(true);
              }}
              disabled={!allSelected || !quorumReached || votingStatus?.majorityDecision !== 'APPROVE'}
              className={`px-8 py-3 rounded-xl font-bold text-lg transition-all shadow-lg ${
                allSelected && quorumReached && votingStatus?.majorityDecision === 'APPROVE'
                  ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl cursor-pointer animate-pulse'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
              title={
                !allSelected
                  ? 'Select winners for all items'
                  : !quorumReached
                  ? 'Waiting for committee quorum'
                  : votingStatus?.majorityDecision !== 'APPROVE'
                  ? 'Committee must approve before awarding'
                  : 'Award now'
              }
            >
              Award Winners ({selectedCount}/{totalItems})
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