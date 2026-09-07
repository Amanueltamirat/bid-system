
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'https://bid-system-backend.onrender.com'

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/auth/me`);
      setUser(res.data.data);
    } catch (err) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const res = await axios.post(`${API_URL}/api/auth/login`, { email, password });
    const { token, user } = res.data.data;
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(user);
    return res.data;
  };

  const logout = async () => {
    try {
      await axios.post(`${API_URL}/api/auth/logout`);
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
    }
  };

  // ✅ Normalized role check (case-insensitive, admin always true)
  const hasRole = useCallback((roles) => {
    if (!user) return false;
    const userRole = user.role?.toUpperCase();
    if (userRole === 'ADMIN') return true;  // Admin bypasses all role restrictions
    const allowed = Array.isArray(roles) ? roles : [roles];
    return allowed.includes(userRole);
  }, [user]);

  // Optional permission check if user.permissions exists
  const hasPermission = useCallback((permission) => {
    if (!user) return false;
    if (user.role?.toUpperCase() === 'ADMIN') return true;
    return user.permissions?.includes(permission) || false;
  }, [user]);

  // ─── Role flags ─────────────────────────────────────────
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isProcurementOfficer = user?.role?.toUpperCase() === 'PROCUREMENT_OFFICER';
  const isCommitteeMember = user?.role?.toUpperCase() === 'COMMITTEE_MEMBER';
  const isDepartmentHead = user?.role?.toUpperCase() === 'DEPARTMENT_HEAD';
  const isCFO = user?.role?.toUpperCase() === 'CFO';
  const isBidder = user?.role?.toUpperCase() === 'BIDDER';
  const isViewer = user?.role?.toUpperCase() === 'VIEWER';
  const isInnerCircle = isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead || isCFO;

  // ─── Permission helpers ──────────────────────────────────
  const canCreateTender = isAdmin || isProcurementOfficer || isDepartmentHead;
  const canPublishTender = isAdmin || isProcurementOfficer;
  const canEditTender = isAdmin || isProcurementOfficer || isDepartmentHead;
  const canDeleteTender = isAdmin;

  const canViewAllTenders = isInnerCircle;
  const canViewPublishedTenders = isBidder || isViewer || isInnerCircle;

  const canSubmitBid = isBidder;
  const canViewBids = isInnerCircle;
  const canEvaluateBids = isAdmin || isProcurementOfficer || isCommitteeMember;

  const canStartEvaluation = isAdmin || isProcurementOfficer;
  const canAwardTender = isDepartmentHead;   // Only department head can award
  const canViewEvaluation = isInnerCircle;

  const canBeInCommittee = isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead;
  const canVote = isCommitteeMember;

  const canViewReports = isInnerCircle;
  const canViewFinancials = isAdmin || isCFO;

  const canManageUsers = isAdmin;
  const canManageBidders = isAdmin || isProcurementOfficer;
  const canManageSettings = isAdmin;

  const canUploadDocuments = isInnerCircle;
  const canViewDocuments = true; // all authenticated users

  const value = {
    user,
    loading,
    login,
    logout,
    hasRole,
    hasPermission,
    isAuthenticated: !!user,

    // Role flags
    isAdmin,
    isProcurementOfficer,
    isCommitteeMember,
    isDepartmentHead,
    isCFO,
    isBidder,
    isViewer,
    isInnerCircle,

    // Permission helpers
    canCreateTender,
    canPublishTender,
    canEditTender,
    canDeleteTender,
    canViewAllTenders,
    canViewPublishedTenders,
    canSubmitBid,
    canViewBids,
    canEvaluateBids,
    canStartEvaluation,
    canAwardTender,
    canViewEvaluation,
    canBeInCommittee,
    canVote,
    canViewReports,
    canViewFinancials,
    canManageUsers,
    canManageBidders,
    canManageSettings,
    canUploadDocuments,
    canViewDocuments,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};