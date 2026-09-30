import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  PlusIcon, TrashIcon, PencilIcon, MagnifyingGlassIcon,
  BuildingOfficeIcon, DocumentTextIcon, TagIcon,
  XCircleIcon, CheckCircleIcon,
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL, useAuth } from '../contexts/AuthContext';
import { useHorizontalScroll } from '../hooks/useHorizontalScroll';
import ActionMenu from '../components/ActionMenu';


const MasterItems = () => {
  const { isAdmin, isProcurementOfficer } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({
    itemCode:'',
    itemName: '',
    description: '',
    category: 'GENERAL',
    unit: 'Piece',
    departments: [],
    isActive: true,
  });
  const [deptInput, setDeptInput] = useState('');

  const tableScrollRef = useHorizontalScroll();

  // const { data: items, isLoading } = useQuery(
  //   ['master-items', { search, department: deptFilter }],
  //   async () => {
  //     const params = new URLSearchParams();
  //     if (search) params.append('search', search);
  //     if (deptFilter) params.append('department', deptFilter);
  //     const res = await axios.get(`${API_URL}/api/master-items?${params}`, {
  //       headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  //     });
  //     console.log(res.data)
  //     return res.data.data || [];
  //   }
  // );
const { data: items, isLoading } = useQuery(
  ['master-items', { search, department: deptFilter }],
  async () => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (deptFilter) params.append('department', deptFilter);
    const res = await axios.get(`${API_URL}/api/master-items/with-stock?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data.data || [];
  }
);
  const { data: departments } = useQuery('departments', async () => {
    const res = await axios.get(`${API_URL}/api/master-items/departments`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    return res.data.data || [];
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const res = await axios.post(`${API_URL}/api/master-items`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Master item created');
      queryClient.invalidateQueries('master-items');
      resetForm();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await axios.put(`${API_URL}/api/master-items/${id}`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('Master item updated');
      queryClient.invalidateQueries('master-items');
      resetForm();
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await axios.delete(`${API_URL}/api/master-items/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
    },
    onSuccess: () => {
      toast.success('Master item deleted');
      queryClient.invalidateQueries('master-items');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  const resetForm = () => {
    setFormData({ 
       itemCode:'',
       itemName: '',
       description: '', 
       category: 'GENERAL', 
       unit: 'Piece', 
       departments: [], 
       isActive: true });
    setEditingItem(null);
    setShowForm(false);
    setDeptInput('');
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setFormData({
      itemCode:item.itemCode,
      itemName: item.itemName,
      description: item.description || '',
      category: item.category,
      unit: item.unit,
      departments: item.departments || [],
      isActive: item.isActive,
    });
    setShowForm(true);
  };

  const handleAddDepartment = () => {
    if (deptInput.trim() && !formData.departments.includes(deptInput.trim())) {
      setFormData({ ...formData, departments: [...formData.departments, deptInput.trim()] });
    }
    setDeptInput('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.itemName.trim()) {
      toast.error('Item name is required');
      return;
    }
    if (editingItem) {
      updateMutation.mutate({ id: editingItem._id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const canManage = isAdmin || isProcurementOfficer;

  if (isLoading) return <LoadingSpinner />;

console.log(items)

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <DocumentTextIcon className="h-7 w-7 mr-3 text-blue-600" />
            Master Item List
          </h1>
          <p className="text-sm text-gray-500">{items?.length} items</p>
        </div>
        {canManage && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
          >
            <PlusIcon className="h-4 w-4 mr-2" /> Add New Item
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex items-center space-x-4">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border rounded-lg"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Departments</option>
          {departments?.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Form */}
      {showForm && canManage && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">{editingItem ? 'Edit Item' : 'Create New Item'}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Item Code <span className="text-gray-400">(match ERP SKU)</span>
                </label>
                <input
                  type="text"
                  value={formData.itemCode}
                  onChange={(e) => setFormData({ ...formData, itemCode: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., ERP-PHA-001"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Item Name *</label>
                <input
                  type="text"
                  value={formData.itemName}
                  onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="GENERAL">General</option>
                  <option value="MEDICAL_DEVICE">Medical Device</option>
                  <option value="PHARMACEUTICAL">Pharmaceutical</option>
                  <option value="SURGICAL_SUPPLY">Surgical Supply</option>
                  <option value="IMPLANT">Implant</option>
                  <option value="DIAGNOSTIC">Diagnostic</option>
                  <option value="CONSUMABLE">Consumable</option>
                  <option value="EQUIPMENT">Equipment</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Unit</label>
                <input
                  type="text"
                  value={formData.unit}
                  onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                  placeholder="e.g., Piece, Box, Vial"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Active</label>
                <select
                  value={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'true' })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows="2"
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
            {/* Departments */}
            <div>
              <label className="block text-sm font-medium mb-1">Departments</label>
              <div className="flex space-x-2 mb-2">
                <input
                  type="text"
                  value={deptInput}
                  onChange={(e) => setDeptInput(e.target.value)}
                  placeholder="Add department"
                  className="flex-1 px-3 py-2 border rounded-lg"
                />
                <button type="button" onClick={handleAddDepartment} className="px-3 py-2 bg-gray-200 rounded-lg">Add</button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.departments.map((d, i) => (
                  <span key={i} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm flex items-center">
                    {d}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, departments: formData.departments.filter((_, j) => j !== i) })}
                      className="ml-2 text-red-500"
                    >
                      <XCircleIcon className="h-4 w-4" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button type="button" onClick={resetForm} className="px-4 py-2 border rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Items Table */}
      {/* <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase">Item Name</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase">Category</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase">Unit</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase">Departments</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase">Status</th>
              {canManage && <th className="px-4 py-3 text-left text-xs font-medium uppercase">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {items?.map((item) => (
              <tr key={item._id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <div className="font-medium">{item.itemName}</div>
                  {item.description && <div className="text-xs text-gray-500">{item.description}</div>}
                </td>
                <td className="px-4 py-3 text-sm">{item.category?.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3 text-sm">{item.unit}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {item.departments?.map((d) => (
                      <span key={d} className="px-2 py-0.5 bg-gray-100 rounded-full text-xs">{d}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={item.isActive ? 'text-green-600' : 'text-red-500'}>
                    {item.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                {canManage && (
                  <td className="px-4 py-3">
                    <div className="flex space-x-2">
                      <button onClick={() => openEdit(item)} className="p-1 hover:bg-blue-50 rounded">
                        <PencilIcon className="h-4 w-4 text-blue-600" />
                      </button>
                      <button onClick={() => { if (confirm('Delete this item?')) deleteMutation.mutate(item._id); }} className="p-1 hover:bg-red-50 rounded">
                        <TrashIcon className="h-4 w-4 text-red-600" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div> */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div 
        ref={tableScrollRef}  
           className="overflow-x-auto overflow-y-auto max-h-[70vh]" 
           style={{ scrollBehavior: 'smooth' }}>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Unit</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Departments</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Current Stock</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Reorder Level</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Stock Status</th>
                {/* <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th> */}
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item Code</th>
                {canManage && (
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {items.map((item) => {
                const stock = item.stock;
                const needsReorder = stock?.needsReorder;

                return (
                  <tr key={item._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.itemName}</div>
                      {item.description && (
                        <div className="text-xs text-gray-500">{item.description}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">{item.category?.replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 text-sm">{item.unit}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {item.departments?.map((d) => (
                          <span key={d} className="px-2 py-0.5 bg-gray-100 rounded-full text-xs">
                            {d}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Stock */}
                    <td className="px-4 py-3 text-center">
                      {stock ? (
                        <span className="font-semibold">{stock.currentStock}</span>
                      ) : (
                        <span className="text-gray-400 text-xs">N/A</span>
                      )}
                    </td>

                    {/* Reorder Level */}
                    <td className="px-4 py-3 text-center">
                      {stock ? (
                        <span className="font-medium">{stock.reorderLevel}</span>
                      ) : (
                        <span className="text-gray-400 text-xs">N/A</span>
                      )}
                    </td>

                    {/* Stock Status */}
                    <td className="px-4 py-3 text-center">
                      {stock ? (
                        needsReorder ? (
                          <span className="inline-flex items-center px-4 py-2 rounded-full bg-green-100 text-green-800 text-xs font-medium">
                             Below Reorder
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-4 py-2 rounded-full bg-red-100 text-red-800 text-xs font-medium">
                             Above Reorder
                          </span>
                        )
                      ) : (
                        <span className="text-gray-400 text-xs">No ERP data</span>
                      )}
                    </td>

                    {/* Active/Inactive */}
                    {/* <td className="px-4 py-3">
                      <span className={item.isActive ? 'text-green-600' : 'text-red-500'}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td> */}
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">
                        {item.itemCode? itemCode : <span className="text-gray-300">—</span>}
                      </td>

                    {/* Actions */}
                {canManage && (
                  <td className="px-4 py-3">
                    <ActionMenu
                      items={[
                        { label: 'Edit Item', icon: PencilIcon, onClick: () => openEdit(item) },
                        {
                          label: 'Delete Item',
                          icon: TrashIcon,
                          danger: true,
                          onClick: () => {
                            if (confirm(`Delete "${item.itemName}"?`)) {
                              deleteMutation.mutate(item._id);
                            }
                          },
                        },
                      ]}
                    />
                  </td>
                )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MasterItems;