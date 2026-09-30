import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import {
  ArrowLeftIcon,
  TrophyIcon,
  UserGroupIcon,
  ChartBarIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';

/* ────────────────────────────────────────────────────────── */
/*  Memoized Row Component                                    */
/*  - Only re-renders when its own props change               */
/*  - Handles 300+ items without lag                          */
/* ────────────────────────────────────────────────────────── */
const ComparisonRow = React.memo(function ComparisonRow({
  item,
  bidders,
  selectedBidderId,
  bestPrice,
  onSelect,
  index,
}) {
  return (
    <tr
      className={`group hover:bg-blue-100 transition-colors duration-75 ${
        index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
      }`}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '0 44px' }}
    >
      {/* ─── Sticky Item Column ─── */}
      <td
        className={`sticky left-0 z-10 border-r-2 border-b border-gray-300 px-3 py-2 ${
          index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
        } group-hover:bg-blue-100`}
        style={{ minWidth: 260, maxWidth: 260 }}
      >
        <div
          className="font-semibold text-gray-900 text-xs leading-tight truncate"
          title={item.itemName}
        >
          {item.itemName}
        </div>
        <div className="text-[10px] text-gray-500 mt-0.5">
          Qty: {item.quantity} {item.unit}
          {item.estimatedBudget ? ` · Budget: $${item.estimatedBudget.toLocaleString()}` : ''}
        </div>
      </td>

      {/* ─── Bidder Columns ─── */}
      {bidders.map((bidder) => {
        const bid = item.bids.find((b) => b.bidderId === bidder.id);

        if (!bid || bid.unitPrice === null || bid.unitPrice === undefined) {
          return (
            <td
              key={bidder.id}
              className="border-r border-b border-gray-200 px-1 py-2 text-center
               group-hover:bg-blue-50"
              style={{ minWidth: 120 }}
            >
              <span className="text-gray-300 text-xs">—</span>
            </td>
          );
        }

        const price = parseFloat(bid.unitPrice) || 0;
        const isBest = price === bestPrice && price > 0;
        const isSelected = selectedBidderId === bidder.id;

        return (
          <td
            key={bidder.id}
            className="border-r border-b border-gray-200 p-0 text-center group-hover:bg-blue-50"
            style={{ minWidth: 120 }}
          >
            <button
              onClick={() => onSelect(item.itemId, bidder.id, item.itemName, bidder.name)}
              title={`${bid.manufacturer || 'N/A'} · ${bid.deliveryDays || 0} days${
                isBest ? ' · 🏆 Best Price' : ''
              }`}
              className={`w-full h-full px-1 py-2 transition-all text-xs ${
                isSelected
                  ? 'bg-blue-400 text-white font-bold'
                  : isBest
                  ? 'bg-green-100 text-green-900 hover:bg-green-200 font-semibold'
                  : 'text-gray-800 hover:bg-blue-200'
              }`}
            >
              <div className="font-mono font-bold leading-none">${price.toFixed(2)}</div>
              {isBest && !isSelected && (
                <div className="text-[9px] text-green-800 font-bold mt-0.5">🏆 BEST</div>
              )}
              {isSelected && (
                <div className="text-[9px] mt-0.5 opacity-90">✓ PICKED</div>
              )}
            </button>
          </td>
        );
      })}
    </tr>
  );
});

/* ────────────────────────────────────────────────────────── */
/*  Main Page                                                 */
/* ────────────────────────────────────────────────────────── */
const BidComparison = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedBids, setSelectedBids] = useState({});
  const [showConfirm, setShowConfirm] = useState(false);

  /* refs for dual scrollbar sync */
  const topScrollRef = useRef(null);
  const bottomScrollRef = useRef(null);

  /* ── Fetch Comparison Data ── */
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

  /* ── Fetch Voting Status ── */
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

  /* ── Auto-select best price per item ── */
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

  /* ── Award Mutation ── */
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
      setTimeout(() => navigate(`/tenders/${id}/winners`), 1200);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to award');
    },
  });

  /* ── Computed ── */
  const bidders = data?.bidders || [];
  const items = data?.itemComparison || [];
  const totalItems = items.length;
  const selectedCount = Object.keys(selectedBids).length;
  const allSelected = totalItems > 0 && selectedCount >= totalItems;
  const quorumReached = votingStatus?.quorumReached;
  const canAward = allSelected && quorumReached && votingStatus?.majorityDecision === 'APPROVE';

  /* ── Compute table width for top scrollbar ── */
  const tableWidth = useMemo(() => 260 + bidders.length * 120, [bidders.length]);

  /* ── Sync top ↔ bottom scrollbars ── */
  useEffect(() => {
    const top = topScrollRef.current;
    const bottom = bottomScrollRef.current;
    if (!top || !bottom) return;

    const syncTopToBottom = () => {
      bottom.scrollLeft = top.scrollLeft;
    };
    const syncBottomToTop = () => {
      top.scrollLeft = bottom.scrollLeft;
    };

    top.addEventListener('scroll', syncTopToBottom);
    bottom.addEventListener('scroll', syncBottomToTop);
    return () => {
      top.removeEventListener('scroll', syncTopToBottom);
      bottom.removeEventListener('scroll', syncBottomToTop);
    };
  }, [items.length, bidders.length]);

  /* ── Selection handler (memoized) ── */
  const handleSelect = useCallback((itemId, bidderId, itemName, bidderName) => {
    setSelectedBids((prev) => ({ ...prev, [itemId]: bidderId }));
    toast.success(`✓ ${bidderName?.slice(0, 22)} → ${itemName?.slice(0, 30)}`, {
      duration: 1200,
    });
  }, []);

  /* ── Precompute best price per item (avoids recalculating per render) ── */
  const bestPriceMap = useMemo(() => {
    const map = {};
    items.forEach((item) => {
      const valid = item.bids.filter(
        (b) => b.unitPrice !== null && b.unitPrice !== undefined
      );
      if (valid.length > 0) {
        map[item.itemId] = Math.min(
          ...valid.map((b) => parseFloat(b.unitPrice) || 0)
        );
      }
    });
    return map;
  }, [items]);

  /* ── Selection Summary ── */
  const selectionSummary = useMemo(() => {
    const summary = {};
    Object.entries(selectedBids).forEach(([itemId, bidderId]) => {
      if (!summary[bidderId]) summary[bidderId] = { count: 0, items: [], totalValue: 0 };
      summary[bidderId].count++;
      const item = items.find((i) => i.itemId === itemId);
      const bid = item?.bids.find((b) => b.bidderId === bidderId);
      if (bid && item) {
        summary[bidderId].items.push(item.itemName);
        summary[bidderId].totalValue +=
          parseFloat(bid.totalPrice) ||
          parseFloat(bid.unitPrice) * item.quantity ||
          0;
      }
    });
    return summary;
  }, [selectedBids, items]);

  if (isLoading) return <LoadingSpinner />;
  if (!data) return <div className="text-center py-12">No comparison data</div>;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* ─── HEADER ─── */}
      <div className="bg-white border-b sticky top-0 z-30">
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
                <h1 className="text-xl font-bold text-gray-900">
                  Bid Comparison Matrix
                </h1>
                <p className="text-xs text-gray-500">
                  {data.tenderInfo?.number} — {data.tenderInfo?.title}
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
        {/* ─── Voting status banner ─── */}
        {votingStatus && (
          <div
            className={`p-3 rounded-lg mb-4 text-xs border ${
              quorumReached
                ? 'bg-green-50 border-green-200'
                : 'bg-yellow-50 border-yellow-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span>
                <UserGroupIcon className="h-4 w-4 inline mr-1" />
                Committee Votes: {votingStatus.votedMembers}/
                {votingStatus.totalMembers} · ✅ {votingStatus.approveVotes || 0} · ❌{' '}
                {votingStatus.rejectVotes || 0} · ⏸️ {votingStatus.abstainVotes || 0}
              </span>
              <span
                className={`font-medium ${
                  quorumReached ? 'text-green-700' : 'text-yellow-700'
                }`}
              >
                {quorumReached ? '✅ Quorum Reached' : '⏳ Awaiting Quorum'}
              </span>
            </div>
          </div>
        )}

        {/* ─── Instructions ─── */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-2 mb-4 text-[11px] text-blue-800">
           <strong>Green</strong> = best price (auto-selected) · {' '}
          <strong>Blue</strong> = your pick · 🏆 = best value · Click any price cell
          to select that bidder for that item
        </div>

      
        <div className="bg-white rounded-lg shadow-sm border border-gray-300 overflow-hidden">
        
          <div
            ref={topScrollRef}
            className="overflow-x-auto overflow-y-hidden border-b border-gray-200 bg-gray-50"
            style={{ height: 14 }}
          >
            <div style={{ width: tableWidth, height: 1 }} />
          </div>

          
          <div
            ref={bottomScrollRef}
            className="overflow-auto"
            style={{ maxHeight: 'calc(100vh - 340px)' }}
          >
            <table className="border-collapse text-[11px] leading-tight w-max">
              <thead className="sticky top-0 z-20">
                <tr>
                  <th
                    className="sticky left-0 z-30 bg-gray-200 border-r-2 border-b-2 border-gray-400 px-3 py-2 text-left font-bold text-gray-800 uppercase text-[10px] tracking-wide"
                    style={{ minWidth: 260, maxWidth: 260 }}
                  >
                    Item Description
                  </th>
                  {bidders.map((bidder) => (
                    <th
                      key={bidder.id}
                      className="bg-gray-200 border-r border-b-2 border-gray-400 px-2 py-2 text-center"
                      style={{ minWidth: 120 }}
                    >
                      <div
                        className="font-bold text-gray-800 text-[11px] truncate"
                        title={bidder.name}
                      >
                        {bidder.name.length > 16
                          ? bidder.name.substring(0, 16) + '…'
                          : bidder.name}
                      </div>
                      <div className="text-[10px] text-gray-600 font-normal mt-0.5">
                        ${bidder.totalValue?.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-blue-700 font-semibold">
                        {bidder.scores?.weighted?.toFixed(1)}%
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <ComparisonRow
                    key={item.itemId}
                    item={item}
                    bidders={bidders}
                    selectedBidderId={selectedBids[item.itemId]}
                    bestPrice={bestPriceMap[item.itemId]}
                    onSelect={handleSelect}
                    index={idx}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ─── Item count footer ─── */}
        <div className="text-center text-[11px] text-gray-500 mt-2">
          {items.length} item{items.length !== 1 ? 's' : ''} × {bidders.length} bidder
          {bidders.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* ─── STICKY BOTTOM BAR ─── */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-2xl p-3 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div>
            <span className="text-sm font-semibold">
              {selectedCount}/{totalItems} selected
            </span>
            {!allSelected && (
              <span className="text-xs text-red-500 ml-2">Select all items</span>
            )}
          </div>

          <div className="hidden lg:flex gap-2 flex-wrap">
            {Object.entries(selectionSummary).map(([bidderId, info]) => {
              const bidder = bidders.find((b) => b.id === bidderId);
              return (
                <span
                  key={bidderId}
                  className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200"
                >
                  {bidder?.name?.substring(0, 12)} ({info.count})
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
                toast.error('Committee has not approved this tender.');
                return;
              }
              if (!allSelected) {
                toast.error(`Please select winners for all ${totalItems} items`);
                return;
              }
              setShowConfirm(true);
            }}
            disabled={!canAward}
            className={`px-8 py-3 rounded-xl font-bold text-sm transition-all shadow-lg ${
              canAward
                ? 'bg-green-600 text-white hover:bg-green-700 hover:shadow-xl cursor-pointer'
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
            🏆 Award Winners ({selectedCount}/{totalItems})
          </button>
        </div>
      </div>

      {/* ─── CONFIRMATION MODAL ─── */}
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="bg-white rounded-xl p-5 max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center mb-4">
              <TrophyIcon className="h-8 w-8 text-yellow-500 mx-auto" />
              <h3 className="font-bold text-lg">Confirm Award</h3>
              <p className="text-sm text-gray-500">{data.tenderInfo?.title}</p>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 mb-4">
              {Object.entries(selectionSummary).map(([bidderId, info]) => {
                const bidder = bidders.find((b) => b.id === bidderId);
                return (
                  <div
                    key={bidderId}
                    className="flex justify-between text-sm p-2 bg-gray-50 rounded"
                  >
                    <span className="font-medium">{bidder?.name}</span>
                    <span>
                      {info.count} items — ${info.totalValue.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 border rounded hover:bg-gray-50"
              >
                Cancel
              </button>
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