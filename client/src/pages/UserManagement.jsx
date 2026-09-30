import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import {
  UserGroupIcon, PlusIcon, PencilIcon, TrashIcon,
  ShieldCheckIcon, CheckCircleIcon, XCircleIcon,
  MagnifyingGlassIcon, ArrowPathIcon,
  UserIcon, EnvelopeIcon, PhoneIcon, BuildingOfficeIcon
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';
import { API_URL } from '../contexts/AuthContext';
import ActionMenu from '../components/ActionMenu';

const UserManagement = () => {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    employeeId: '', email: '', password: '', fullName: '',
    role: 'VIEWER', department: 'ADMINISTRATION', position: '', phone: ''
  });

  // Fetch users
  const { data: usersData, isLoading, refetch } = useQuery('users', async () => {
    const params = new URLSearchParams();
    if (searchTerm) params.append('search', searchTerm);
    if (roleFilter) params.append('role', roleFilter);
    const res = await axios.get(`${API_URL}/api/users?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    return res.data.data || [];
  });

  // Create user
  const createMutation = useMutation({
    mutationFn: async (data) => {
      const res = await axios.post(`${API_URL}/api/users`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('User created!');
      setShowCreateModal(false);
      resetForm();
      queryClient.invalidateQueries('users');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  // Update user
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await axios.put(`${API_URL}/api/users/${id}`, data, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success('User updated!');
      setShowEditModal(false);
      queryClient.invalidateQueries('users');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  // Toggle status
  const toggleMutation = useMutation({
    mutationFn: async (id) => {
      const res = await axios.put(`${API_URL}/api/users/${id}/toggle-status`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      return res.data;
    },
    onSuccess: () => { toast.success('Status updated!'); queryClient.invalidateQueries('users'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  // Delete user
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await axios.delete(`${API_URL}/api/users/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
    },
    onSuccess: () => { toast.success('User deleted!'); queryClient.invalidateQueries('users'); },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed')
  });

  const roles = ['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO', 'VIEWER', 'BIDDER'];
  const departments = ['PROCUREMENT', 'CARDIOLOGY', 'RADIOLOGY', 'SURGERY', 'EMERGENCY', 'PHARMACY', 'LABORATORY', 'ADMINISTRATION', 'EXTERNAL'];

  const resetForm = () => {
    setFormData({ employeeId: '', email: '', password: '', fullName: '', role: 'VIEWER', department: 'ADMINISTRATION', position: '', phone: '' });
  };

  const handleCreate = () => {
    createMutation.mutate(formData);
  };

 const handleUpdate = () => {
  // ✅ Remove password if empty
  const updateData = { ...formData };
  if (!updateData.password || updateData.password.trim() === '') {
    delete updateData.password;
  }
  
  console.log('📤 Sending update:', updateData); // Debug log
  
  updateMutation.mutate({ id: selectedUser._id, data: updateData });
};

  const openEditModal = (user) => {
    setSelectedUser(user);
    setFormData({
      employeeId: user.employeeId || '',
      email: user.email || '',
      password: '',
      fullName: user.fullName || '',
      role: user.role || 'VIEWER',
      department: user.department || 'ADMINISTRATION',
      position: user.position || '',
      phone: user.phone || ''
    });
    setShowEditModal(true);
  };

  if (isLoading) return <LoadingSpinner />;

  const users = Array.isArray(usersData) ? usersData : (usersData?.data || []);
// const users = [];
  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UserGroupIcon className="h-7 w-7 mr-3 text-blue-600" />
            User Management
          </h1>
          <p className="text-sm text-gray-500 mt-1">{users.length} users</p>
        </div>
        <button onClick={() => { resetForm(); setShowCreateModal(true); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center">
          <PlusIcon className="h-4 w-4 mr-2" /> Add User
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6 flex items-center space-x-4">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input type="text" placeholder="Search users..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-4 py-2 border rounded-lg">
          <option value="">All Roles</option>
          {roles.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <button onClick={() => refetch()} className="p-2 border rounded-lg hover:bg-gray-50"><ArrowPathIcon className="h-5 w-5" /></button>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        {users.length != 0 ?
         <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {['User', 'Email', 'Role', 'Department', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {users.map(user => (
              <tr key={user._id} className="hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                      <span className="text-sm font-medium text-blue-700">{user.fullName?.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">{user.fullName}</p>
                      <p className="text-xs text-gray-500">{user.employeeId}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm">{user.email}</td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    user.role === 'ADMIN' ? 'bg-red-100 text-red-800' :
                    user.role === 'BIDDER' ? 'bg-orange-100 text-orange-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>{user.role}</span>
                </td>
                <td className="px-6 py-4 text-sm">{user.department}</td>
                <td className="px-6 py-4">
                  <button onClick={() => toggleMutation.mutate(user._id)} className={`px-2 py-1 rounded-full text-xs font-medium ${user.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                {/* <td className="px-6 py-4">
                  <div className="flex items-center space-x-2">
                    <button onClick={() => openEditModal(user)} className="p-1.5 hover:bg-blue-50 rounded text-blue-600"><PencilIcon className="h-4 w-4" /></button>
                    <button onClick={() => { if (confirm('Delete this user?')) deleteMutation.mutate(user._id); }} className="p-1.5 hover:bg-red-50 rounded text-red-600"><TrashIcon className="h-4 w-4" /></button>
                  </div>
                </td> */}
                <td className="px-6 py-4">
                <ActionMenu
                  items={[
                    { label: 'Edit User', icon: PencilIcon, onClick: () => openEditModal(user) },
                    {
                      label: user.isActive ? 'Deactivate' : 'Activate',
                      icon: user.isActive ? XCircleIcon : CheckCircleIcon,
                      onClick: () => toggleMutation.mutate(user._id),
                    },
                    { divider: true },
                    {
                      label: 'Delete User',
                      icon: TrashIcon,
                      danger: true,
                      onClick: () => {
                        if (confirm(`Delete user "${user.fullName}"?`)) {
                          deleteMutation.mutate(user._id);
                        }
                      },
                    },
                  ]}
                />
              </td>
              </tr>
            ))}
          </tbody>
        </table>                    
         </div>
           :
         (
            <div className="text-center py-12">
            <UserGroupIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No users found</p>
            </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {(showCreateModal || showEditModal) && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => { setShowCreateModal(false); setShowEditModal(false); }}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl p-6 max-w-lg w-full mx-4 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <h2 className="text-lg font-semibold mb-4">{showCreateModal ? 'Create User' : 'Edit User'}</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">Full Name *</label>
                    <input type="text" value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Employee ID *</label>
                    <input type="text" value={formData.employeeId} onChange={e => setFormData({...formData, employeeId: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Email *</label>
                    <input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">{showCreateModal ? 'Password *' : 'New Password (leave blank)'}</label>
                    <input type="password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Role *</label>
                    <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm">
                      {roles.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Department</label>
                    <select value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm">
                      {departments.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Position</label>
                    <input type="text" value={formData.position} onChange={e => setFormData({...formData, position: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Phone</label>
                    <input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm" />
                  </div>
                </div>
              </div>
              <div className="flex space-x-3 mt-6">
                <button onClick={() => { setShowCreateModal(false); setShowEditModal(false); }} className="flex-1 py-2 border rounded-lg">Cancel</button>
                <button onClick={showCreateModal ? handleCreate : handleUpdate} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  {showCreateModal ? 'Create User' : 'Update User'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UserManagement;