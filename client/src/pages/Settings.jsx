import React, { useState } from 'react';
import { useQuery, useMutation } from 'react-query';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Tab } from '@headlessui/react';
import {
  UserIcon,
  BellIcon,
  ShieldCheckIcon,
  BuildingOfficeIcon,
  Cog6ToothIcon,
  KeyIcon,
  DocumentTextIcon,
  GlobeAltIcon,
  EnvelopeIcon,
  PhoneIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

// Components
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';

const Settings = () => {
  const [selectedTab, setSelectedTab] = useState(0);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Profile Form
  const profileForm = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      department: '',
      position: ''
    }
  });

  // Password Form
  const passwordForm = useForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    bidSubmitted: true,
    tenderExpiring: true,
    evaluationComplete: true,
    complianceAlerts: true,
    dailyDigest: false,
    weeklyReport: true
  });

  // System Settings (Admin only)
  const [systemSettings, setSystemSettings] = useState({
    defaultCurrency: 'USD',
    timezone: 'America/New_York',
    dateFormat: 'MM/DD/YYYY',
    autoArchiveDays: 365,
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.xls', '.xlsx'],
    requireMFA: true,
    sessionTimeout: 30,
    enableAuditLog: true
  });

  // Fetch user settings
  const { isLoading: settingsLoading } = useQuery(
    'user-settings',
    async () => {
      const response = await axios.get('/api/settings');
      const data = response.data.data;
      
      // Populate forms
      profileForm.reset({
        fullName: data.profile.fullName,
        email: data.profile.email,
        phone: data.profile.phone,
        department: data.profile.department,
        position: data.profile.position
      });
      
      setNotificationSettings(data.notifications);
      if (data.system) setSystemSettings(data.system);
      
      return data;
    }
  );

  // Update profile mutation
  const updateProfileMutation = useMutation(
    async (data) => {
      const response = await axios.put('/api/settings/profile', data);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Profile updated successfully');
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to update profile');
      }
    }
  );

  // Change password mutation
  const changePasswordMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/settings/change-password', data);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Password changed successfully');
        passwordForm.reset();
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || 'Failed to change password');
      }
    }
  );

  // Update notifications mutation
  const updateNotificationsMutation = useMutation(
    async (settings) => {
      const response = await axios.put('/api/settings/notifications', settings);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('Notification settings updated');
      },
      onError: (error) => {
        toast.error('Failed to update notification settings');
      }
    }
  );

  // Update system settings mutation
  const updateSystemMutation = useMutation(
    async (settings) => {
      const response = await axios.put('/api/settings/system', settings);
      return response.data;
    },
    {
      onSuccess: () => {
        toast.success('System settings updated');
      },
      onError: (error) => {
        toast.error('Failed to update system settings');
      }
    }
  );

  const onProfileSubmit = (data) => {
    updateProfileMutation.mutate(data);
  };

  const onPasswordSubmit = (data) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    changePasswordMutation.mutate({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword
    });
  };

  const handleNotificationChange = (key, value) => {
    const newSettings = { ...notificationSettings, [key]: value };
    setNotificationSettings(newSettings);
    updateNotificationsMutation.mutate(newSettings);
  };

  const handleSystemSettingChange = (key, value) => {
    const newSettings = { ...systemSettings, [key]: value };
    setSystemSettings(newSettings);
  };

  const saveSystemSettings = () => {
    updateSystemMutation.mutate(systemSettings);
  };

  if (settingsLoading) return <LoadingSpinner />;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your account and system preferences
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tab.Group selectedIndex={selectedTab} onChange={setSelectedTab}>
          <Tab.List className="flex space-x-1 rounded-xl bg-white p-1 shadow-sm mb-6">
            {[
              { name: 'Profile', icon: UserIcon },
              { name: 'Security', icon: ShieldCheckIcon },
              { name: 'Notifications', icon: BellIcon },
              { name: 'Organization', icon: BuildingOfficeIcon },
              { name: 'System', icon: Cog6ToothIcon, adminOnly: true }
            ].map((tab) => (
              <Tab
                key={tab.name}
                className={({ selected }) =>
                  `flex-1 flex items-center justify-center rounded-lg py-2.5 text-sm font-medium leading-5 
                   ${selected 
                     ? 'bg-blue-600 text-white shadow' 
                     : 'text-gray-700 hover:bg-gray-100'
                   }`
                }
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.name}
              </Tab>
            ))}
          </Tab.List>

          <Tab.Panels>
            {/* Profile Settings */}
            <Tab.Panel>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <h2 className="text-lg font-semibold mb-6">Profile Information</h2>
                
                <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Full Name
                      </label>
                      <input
                        {...profileForm.register('fullName', { required: true })}
                        type="text"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address
                      </label>
                      <input
                        {...profileForm.register('email', { required: true })}
                        type="email"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Phone Number
                      </label>
                      <input
                        {...profileForm.register('phone')}
                        type="tel"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Department
                      </label>
                      <select
                        {...profileForm.register('department')}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="PROCUREMENT">Procurement</option>
                        <option value="CARDIOLOGY">Cardiology</option>
                        <option value="RADIOLOGY">Radiology</option>
                        <option value="SURGERY">Surgery</option>
                        <option value="PHARMACY">Pharmacy</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Position
                    </label>
                    <input
                      {...profileForm.register('position')}
                      type="text"
                      className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateProfileMutation.isLoading}
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {updateProfileMutation.isLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </Tab.Panel>

            {/* Security Settings */}
            <Tab.Panel>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Change Password */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-6">Change Password</h2>
                  
                  <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          {...passwordForm.register('currentPassword', { required: true })}
                          type={showCurrentPassword ? 'text' : 'password'}
                          className="w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2"
                        >
                          {showCurrentPassword ? (
                            <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                          ) : (
                            <EyeIcon className="h-5 w-5 text-gray-400" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        New Password
                      </label>
                      <div className="relative">
                        <input
                          {...passwordForm.register('newPassword', { 
                            required: true,
                            minLength: 8
                          })}
                          type={showNewPassword ? 'text' : 'password'}
                          className="w-full px-4 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 transform -translate-y-1/2"
                        >
                          {showNewPassword ? (
                            <EyeSlashIcon className="h-5 w-5 text-gray-400" />
                          ) : (
                            <EyeIcon className="h-5 w-5 text-gray-400" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Confirm New Password
                      </label>
                      <input
                        {...passwordForm.register('confirmPassword', { required: true })}
                        type="password"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={changePasswordMutation.isLoading}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                      >
                        {changePasswordMutation.isLoading ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Two-Factor Authentication */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-4">Two-Factor Authentication</h2>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enable 2FA</p>
                      <p className="text-sm text-gray-500">Add an extra layer of security to your account</p>
                    </div>
                    <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                      Setup 2FA
                    </button>
                  </div>
                </div>

                {/* Active Sessions */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-4">Active Sessions</h2>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium">Current Session</p>
                        <p className="text-sm text-gray-500">Chrome on Windows • New York, USA</p>
                      </div>
                      <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">
                        Active Now
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </Tab.Panel>

            {/* Notification Settings */}
            <Tab.Panel>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <h2 className="text-lg font-semibold mb-6">Notification Preferences</h2>
                
                <div className="space-y-4">
                  {Object.entries({
                    emailNotifications: 'Email Notifications',
                    bidSubmitted: 'New Bid Submitted',
                    tenderExpiring: 'Tender Expiring Soon',
                    evaluationComplete: 'Evaluation Complete',
                    complianceAlerts: 'Compliance Alerts',
                    dailyDigest: 'Daily Digest',
                    weeklyReport: 'Weekly Report'
                  }).map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between py-3 border-b last:border-0">
                      <div>
                        <p className="font-medium">{label}</p>
                        <p className="text-sm text-gray-500">
                          {key === 'emailNotifications' && 'Receive notifications via email'}
                          {key === 'bidSubmitted' && 'When a new bid is submitted'}
                          {key === 'tenderExpiring' && '48 hours before tender deadline'}
                          {key === 'evaluationComplete' && 'When bid evaluation is complete'}
                          {key === 'complianceAlerts' && 'Critical compliance issues'}
                          {key === 'dailyDigest' && 'Daily summary of activities'}
                          {key === 'weeklyReport' && 'Weekly procurement report'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleNotificationChange(key, !notificationSettings[key])}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          notificationSettings[key] ? 'bg-blue-600' : 'bg-gray-200'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            notificationSettings[key] ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            </Tab.Panel>

            {/* Organization Settings */}
            <Tab.Panel>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow-sm p-6"
              >
                <h2 className="text-lg font-semibold mb-6">Organization Information</h2>
                
                <form className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Hospital Name
                      </label>
                      <input
                        type="text"
                        defaultValue="General Hospital"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Registration Number
                      </label>
                      <input
                        type="text"
                        defaultValue="HOSP-2024-001"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Address
                      </label>
                      <input
                        type="text"
                        defaultValue="123 Medical Center Drive"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City
                      </label>
                      <input
                        type="text"
                        defaultValue="New York"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        State
                      </label>
                      <input
                        type="text"
                        defaultValue="NY"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Country
                      </label>
                      <input
                        type="text"
                        defaultValue="USA"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        defaultValue="10001"
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </motion.div>
            </Tab.Panel>

            {/* System Settings (Admin Only) */}
            <Tab.Panel>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-6">General Settings</h2>
                  
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Default Currency
                        </label>
                        <select
                          value={systemSettings.defaultCurrency}
                          onChange={(e) => handleSystemSettingChange('defaultCurrency', e.target.value)}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="JPY">JPY (¥)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Timezone
                        </label>
                        <select
                          value={systemSettings.timezone}
                          onChange={(e) => handleSystemSettingChange('timezone', e.target.value)}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="America/New_York">Eastern Time (ET)</option>
                          <option value="America/Chicago">Central Time (CT)</option>
                          <option value="America/Denver">Mountain Time (MT)</option>
                          <option value="America/Los_Angeles">Pacific Time (PT)</option>
                          <option value="Europe/London">London (GMT)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Date Format
                        </label>
                        <select
                          value={systemSettings.dateFormat}
                          onChange={(e) => handleSystemSettingChange('dateFormat', e.target.value)}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Auto-archive After (Days)
                        </label>
                        <input
                          type="number"
                          value={systemSettings.autoArchiveDays}
                          onChange={(e) => handleSystemSettingChange('autoArchiveDays', parseInt(e.target.value))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Max File Size (MB)
                        </label>
                        <input
                          type="number"
                          value={systemSettings.maxFileSize}
                          onChange={(e) => handleSystemSettingChange('maxFileSize', parseInt(e.target.value))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Session Timeout (Minutes)
                        </label>
                        <input
                          type="number"
                          value={systemSettings.sessionTimeout}
                          onChange={(e) => handleSystemSettingChange('sessionTimeout', parseInt(e.target.value))}
                          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2">
                        <div>
                          <p className="font-medium">Require MFA</p>
                          <p className="text-sm text-gray-500">Enforce multi-factor authentication</p>
                        </div>
                        <button
                          onClick={() => handleSystemSettingChange('requireMFA', !systemSettings.requireMFA)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            systemSettings.requireMFA ? 'bg-blue-600' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              systemSettings.requireMFA ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex items-center justify-between py-2">
                        <div>
                          <p className="font-medium">Enable Audit Log</p>
                          <p className="text-sm text-gray-500">Log all system activities</p>
                        </div>
                        <button
                          onClick={() => handleSystemSettingChange('enableAuditLog', !systemSettings.enableAuditLog)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                            systemSettings.enableAuditLog ? 'bg-blue-600' : 'bg-gray-200'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              systemSettings.enableAuditLog ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Allowed File Types */}
                <div className="bg-white rounded-xl shadow-sm p-6">
                  <h2 className="text-lg font-semibold mb-4">Allowed File Types</h2>
                  
                  <div className="flex flex-wrap gap-2">
                    {['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.png'].map((ext) => (
                      <label key={ext} className="flex items-center space-x-2 p-2 border rounded-lg">
                        <input
                          type="checkbox"
                          checked={systemSettings.allowedFileTypes.includes(ext)}
                          onChange={(e) => {
                            const newTypes = e.target.checked
                              ? [...systemSettings.allowedFileTypes, ext]
                              : systemSettings.allowedFileTypes.filter(t => t !== ext);
                            handleSystemSettingChange('allowedFileTypes', newTypes);
                          }}
                          className="rounded border-gray-300 text-blue-600"
                        />
                        <span>{ext}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={saveSystemSettings}
                    disabled={updateSystemMutation.isLoading}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                  >
                    {updateSystemMutation.isLoading ? 'Saving...' : 'Save System Settings'}
                  </button>
                </div>
              </motion.div>
            </Tab.Panel>
          </Tab.Panels>
        </Tab.Group>
      </div>
    </div>
  );
};

export default Settings;