import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import axios from 'axios';
import {
  ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon,
  MagnifyingGlassIcon, DocumentTextIcon,
  BuildingOfficeIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL, useAuth } from '../contexts/AuthContext';


const SelectTenderItems = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const department = user?.department;

  const [search, setSearch] = useState('');
  const [selectedItems, setSelectedItems] = useState({}); // { itemId: { item, quantity, budget } }
  const [useAllItems, setUseAllItems] = useState(false);
  // Fetch master items filtered by department
//  const { data: items, isLoading, isError } = useQuery(
//   ['master-items', { department, search, useAllItems }],
//   async () => {
//     const params = new URLSearchParams();
//     if (!useAllItems && department) {
//       params.append('department', department);
//     }
//     if (search) params.append('search', search);

//     const res = await axios.get(`${API_URL}/api/master-items?${params}`, {
//       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
//     });
//     return res.data.data || [];
//   },
//   {
//     enabled: !!department || useAllItems,
//     onSuccess: (data) => {
//       // If filtered by department returned zero, automatically switch to showing all
//       if (data.length === 0 && department && !useAllItems) {
//         setUseAllItems(true);
//       }
//     },
//   }
// );
const { data: items, isLoading } = useQuery(
  ['master-items-with-stock', { department, search }],
  async () => {
    const params = new URLSearchParams();
    if (department) params.append('department', department);
    if (search) params.append('search', search);
    const res = await axios.get(`${API_URL}/api/master-items/with-stock?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data.data || [];
  }
);

  const toggleItem = (item) => {
    setSelectedItems((prev) => {
      const newSelected = { ...prev };
      if (newSelected[item._id]) {
        delete newSelected[item._id];
      } else {
        newSelected[item._id] = {
          item,
          quantity: 1,
          budget: 0,
        };
      }
      return newSelected;
    });
  };

  const updateQuantity = (itemId, value) => {
    setSelectedItems((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], quantity: parseInt(value) || 0 },
    }));
  };

  const updateBudget = (itemId, value) => {
    setSelectedItems((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], budget: parseFloat(value) || 0 },
    }));
  };

  const proceedToCreate = () => {
    const itemsArray = Object.values(selectedItems);
    if (itemsArray.length === 0) {
      toast.error('Please select at least one item');
      return;
    }
    // Pass selected items to CreateTender via route state
    navigate('/tenders/create', { state: { preSelectedItems: itemsArray } });
  };

  if (isLoading) return <LoadingSpinner />;
  if (!department) {
    return (
      <div className="p-8 text-center">
        <p className="text-gray-500">Your account is not assigned to a department.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        {useAllItems && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4 text-sm text-yellow-800">
            ⚠️ No items found for your department (<strong>{department}</strong>). Showing all available items.
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold flex items-center">
            <DocumentTextIcon className="h-7 w-7 mr-3 text-blue-600" />
            Select Tender Items
          </h1>
          <p className="text-sm text-gray-500">
            Department: <strong>{department}</strong> — Choose items for your tender
          </p>
        </div>
        <button onClick={() => navigate('/tenders')} className="text-sm text-gray-600 hover:underline">
          Cancel
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
        <div className="relative">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
        </div>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {/* {items.map((item) => {
          const isSelected = !!selectedItems[item._id];
          return (
            <div
              key={item._id}
              onClick={() => toggleItem(item)}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                isSelected ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{item.itemName}</h3>
                  <p className="text-xs text-gray-500">{item.category?.replace(/_/g, ' ')} • {item.unit}</p>
                </div>
                {isSelected && <CheckCircleIcon className="h-5 w-5 text-blue-600" />}
              </div>
              {item.description && <p className="text-sm text-gray-600 mt-2 line-clamp-2">{item.description}</p>}
            </div>
          );
        })} */}
        {items.map(item => {
  const disabled = item.eligibleForTender === false;
  const stock = item.stock;

  return (
    <div
      key={item._id}
      onClick={() => !disabled && toggleItem(item)}
      className={`p-4 rounded-xl border-2 transition-all ${
        disabled
          ? 'bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed'
          : selectedItems[item._id]
          ? 'border-blue-500 bg-blue-50 shadow-md cursor-pointer'
          : 'border-gray-200 bg-white hover:border-gray-400 cursor-pointer'
      }`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h3 className="font-semibold">{item.itemName}</h3>
          <p className="text-xs text-gray-500 mt-1">
            {item.category?.replace(/_/g, ' ')} • {item.unit}
          </p>

          {stock && (
            <div className="mt-2 text-xs">
              <span className={`px-2 py-0.5 rounded-full ${
                stock.needsReorder ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
              }`}>
                Stock: {stock.currentStock} / Reorder: {stock.reorderLevel}
              </span>
              {stock.needsReorder && (
                <span className="ml-2 text-green-700 font-medium">✅ Eligible</span>
              )}
              {!stock.needsReorder && (
                <span className="ml-2 text-red-700 font-medium">
                  ⚠ Above reorder level — not eligible
                </span>
              )}
            </div>
          )}
        </div>
        {selectedItems[item._id] && <CheckCircleIcon className="h-5 w-5 text-blue-600" />}
      </div>
    </div>
  );
})}
      </div>

      {/* Selected Items Summary */}
      {Object.keys(selectedItems).length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Selected Items ({Object.keys(selectedItems).length})</h2>
          <div className="space-y-4">
            {Object.values(selectedItems).map(({ item, quantity, budget }) => (
              <div key={item._id} className="grid grid-cols-3 gap-4 items-center border-b pb-3">
                <div>
                  <p className="font-medium">{item.itemName}</p>
                  <p className="text-xs text-gray-500">{item.unit}</p>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => updateQuantity(item._id, e.target.value)}
                    className="w-full px-3 py-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Estimated Budget ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={budget}
                    onChange={(e) => updateBudget(item._id, e.target.value)}
                    className="w-full px-3 py-1.5 border rounded"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
        <div className="max-w-7xl mx-auto flex justify-between">
          <button onClick={() => navigate(-1)} className="px-4 py-2 border rounded-lg">
            <ArrowLeftIcon className="h-4 w-4 inline mr-1" /> Back
          </button>
          <button
            onClick={proceedToCreate}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
          >
            Continue to Create Tender <ArrowRightIcon className="h-4 w-4 inline ml-1" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SelectTenderItems;