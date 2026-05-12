import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClockIcon,
  UserIcon,
  DocumentTextIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  XCircleIcon,
  LockClosedIcon,
  EyeIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CalendarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';

const AuditTrail = ({ auditLog, title = 'Audit Trail', showFilters = true }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [selectedUser, setSelectedUser] = useState('');
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [expandedEntries, setExpandedEntries] = useState([]);
  const [sortOrder, setSortOrder] = useState('desc');

  const getActionConfig = (action) => {
    const configs = {
      CREATE: { icon: DocumentTextIcon, color: 'text-green-600', bg: 'bg-green-50', label: 'Created' },
      UPDATE: { icon: PencilIcon, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Updated' },
      DELETE: { icon: TrashIcon, color: 'text-red-600', bg: 'bg-red-50', label: 'Deleted' },
      PUBLISH: { icon: CheckCircleIcon, color: 'text-purple-600', bg: 'bg-purple-50', label: 'Published' },
      CANCEL: { icon: XCircleIcon, color: 'text-orange-600', bg: 'bg-orange-50', label: 'Cancelled' },
      APPROVE: { icon: CheckCircleIcon, color: 'text-green-600', bg: 'bg-green-50', label: 'Approved' },
      REJECT: { icon: XCircleIcon, color: 'text-red-600', bg: 'bg-red-50', label: 'Rejected' },
      VIEW: { icon: EyeIcon, color: 'text-gray-600', bg: 'bg-gray-50', label: 'Viewed' },
      LOGIN: { icon: LockClosedIcon, color: 'text-indigo-600', bg: 'bg-indigo-50', label: 'Login' },
      LOGOUT: { icon: LockClosedIcon, color: 'text-gray-600', bg: 'bg-gray-50', label: 'Logout' },
      EXPORT: { icon: ArrowPathIcon, color: 'text-cyan-600', bg: 'bg-cyan-50', label: 'Exported' },
      BID_SUBMITTED: { icon: DocumentTextIcon, color: 'text-emerald-600', bg: 'bg-emerald-50', label: 'Bid Submitted' },
      EVALUATION_COMPLETED: { icon: CheckCircleIcon, color: 'text-teal-600', bg: 'bg-teal-50', label: 'Evaluation Completed' },
      AWARDED: { icon: CheckCircleIcon, color: 'text-green-600', bg: 'bg-green-50', label: 'Awarded' }
    };
    return configs[action] || { icon: ClockIcon, color: 'text-gray-600', bg: 'bg-gray-50', label: action };
  };

  const uniqueUsers = useMemo(() => {
    if (!auditLog) return [];
    const users = new Set();
    auditLog.forEach(entry => {
      if (entry.user?.fullName) users.add(entry.user.fullName);
    });
    return Array.from(users);
  }, [auditLog]);

  const uniqueActions = useMemo(() => {
    if (!auditLog) return [];
    const actions = new Set();
    auditLog.forEach(entry => actions.add(entry.action));
    return Array.from(actions);
  }, [auditLog]);

  const filteredLogs = useMemo(() => {
    if (!auditLog) return [];
    
    let filtered = [...auditLog];
    
    if (searchTerm) {
      filtered = filtered.filter(entry =>
        entry.user?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        JSON.stringify(entry.details).toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    if (selectedAction) {
      filtered = filtered.filter(entry => entry.action === selectedAction);
    }
    
    if (selectedUser) {
      filtered = filtered.filter(entry => entry.user?.fullName === selectedUser);
    }
    
    if (dateRange.start) {
      filtered = filtered.filter(entry => new Date(entry.timestamp) >= dateRange.start);
    }
    
    if (dateRange.end) {
      filtered = filtered.filter(entry => new Date(entry.timestamp) <= dateRange.end);
    }
    
    return filtered.sort((a, b) => {
      const dateA = new Date(a.timestamp);
      const dateB = new Date(b.timestamp);
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    });
  }, [auditLog, searchTerm, selectedAction, selectedUser, dateRange, sortOrder]);

  const toggleExpand = (entryId) => {
    setExpandedEntries(prev =>
      prev.includes(entryId)
        ? prev.filter(id => id !== entryId)
        : [...prev, entryId]
    );
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedAction('');
    setSelectedUser('');
    setDateRange({ start: null, end: null });
  };

  const hasActiveFilters = searchTerm || selectedAction || selectedUser || dateRange.start || dateRange.end;

  if (!auditLog || auditLog.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-12 text-center">
        <ClockIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">No audit trail entries found</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500">
              {filteredLogs.length} {filteredLogs.length === 1 ? 'entry' : 'entries'}
            </p>
          </div>
          
          <button
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="px-3 py-1.5 text-sm border rounded-lg hover:bg-gray-50 flex items-center"
          >
            <ArrowPathIcon className="h-4 w-4 mr-1" />
            {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="px-6 py-3 border-b border-gray-100 bg-gray-50">
          <div className="flex items-center space-x-3">
            <div className="flex-1 relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search audit trail..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Actions</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>

            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Users</option>
              {uniqueUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="px-6 py-4">
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gray-200" />

          <div className="space-y-4">
            {filteredLogs.map((entry, index) => {
              const actionConfig = getActionConfig(entry.action);
              const ActionIcon = actionConfig.icon;
              const isExpanded = expandedEntries.includes(entry._id || index);
              
              return (
                <motion.div
                  key={entry._id || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="relative pl-16"
                >
                  {/* Timeline dot */}
                  <div className={`absolute left-7 transform -translate-x-1/2 p-1.5 rounded-full ${actionConfig.bg}`}>
                    <ActionIcon className={`h-4 w-4 ${actionConfig.color}`} />
                  </div>

                  {/* Entry card */}
                  <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors cursor-pointer"
                       onClick={() => toggleExpand(entry._id || index)}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${actionConfig.bg} ${actionConfig.color}`}>
                            {actionConfig.label}
                          </span>
                          <span className="text-xs text-gray-500">
                            <CalendarIcon className="h-3 w-3 inline mr-1" />
                            {format(new Date(entry.timestamp), 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>

                        <div className="flex items-center space-x-2">
                          <UserIcon className="h-4 w-4 text-gray-400" />
                          <span className="text-sm font-medium text-gray-900">
                            {entry.user?.fullName || 'System'}
                          </span>
                          <span className="text-xs text-gray-500">
                            ({entry.user?.role || 'N/A'})
                          </span>
                        </div>

                        {entry.details && (
                          <div className="mt-2">
                            <p className="text-sm text-gray-600">
                              {typeof entry.details === 'string' 
                                ? entry.details 
                                : `${Object.keys(entry.details).length} field(s) modified`
                              }
                            </p>
                          </div>
                        )}
                      </div>

                      <button className="p-1 hover:bg-gray-200 rounded">
                        {isExpanded ? (
                          <ChevronUpIcon className="h-4 w-4 text-gray-400" />
                        ) : (
                          <ChevronDownIcon className="h-4 w-4 text-gray-400" />
                        )}
                      </button>
                    </div>

                    {/* Expanded details */}
                    <AnimatePresence>
                      {isExpanded && entry.details && typeof entry.details === 'object' && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="mt-4 pt-4 border-t border-gray-200 overflow-hidden"
                        >
                          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">Details</h4>
                          <div className="space-y-2">
                            {Object.entries(entry.details).map(([key, value]) => (
                              <div key={key} className="grid grid-cols-3 gap-2 text-sm">
                                <span className="text-gray-500 capitalize">
                                  {key.replace(/([A-Z])/g, ' $1').trim()}
                                </span>
                                <span className="col-span-2 text-gray-900">
                                  {typeof value === 'object' 
                                    ? JSON.stringify(value, null, 2)
                                    : String(value)
                                  }
                                </span>
                              </div>
                            ))}
                          </div>
                          
                          {entry.ipAddress && (
                            <div className="mt-3 text-xs text-gray-400">
                              IP: {entry.ipAddress}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer */}
      {filteredLogs.length === 0 && (
        <div className="px-6 py-12 text-center">
          <ExclamationTriangleIcon className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No audit entries match your filters</p>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-2 text-sm text-blue-600 hover:text-blue-700"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AuditTrail;