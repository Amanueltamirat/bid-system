import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { useCallback } from 'react';

const AuthContext = createContext();
export const API_URL = import.meta.env.VITE_API_URL || 'https://bid-system-backend.onrender.com'

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    // console.log('🔑 Token from localStorage:', token ? 'Found' : 'Not found');
    
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUser();
    } else {
      console.log('❌ No token found, skipping user fetch');
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      console.log('👤 Fetching user data...');
      const response = await axios.get(`${API_URL}/api/auth/me`);
      // console.log('✅ User data received:', response.data.data);
      setUser(response.data.data);
    } catch (error) {
      console.error('❌ Failed to fetch user:', error.message);
      console.error('Full error:', error.response?.data);
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log('🔐 Attempting login for:', email);
      const response = await axios.post(`${API_URL}/api/auth/login`, { email, password });
      // console.log('✅ Login response:', response.data);
      
      const { token, user } = response.data.data;
      
      console.log('💾 Saving token to localStorage');
      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      
      return response.data;
    } catch (error) {
      console.error('❌ Login failed:', error.message);
      console.error('Full error:', error.response?.data);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('👋 Logging out...');
      await axios.post(`${API_URL}/api/auth/logout`);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      console.log('🗑️ Clearing user data');
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      setUser(null);
    }
  };

  // Debug current state
  // console.log('📊 Auth State:', { 
  //   user: user ? `${user.fullName} (${user.role})` : 'null', 
  //   loading 
  // });
  // Permission check 

  const hasPermission = useCallback((permission)=>{
    if(!user) return false;
    return user.permission?.includes(permission) || false;

  }, [user]);

  const hasRole = useCallback((roles)=>{
    if(!user) return false;
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    return allowedRoles.includes(user.role);
  }, [user]);

  const isAdmin = user?.role === 'ADMIN';
  const isProcurementOfficer = user?.role === 'PROCUREMENT_OFFICER';
  const isCommitteeMember = user?.role === 'COMMITTEE_MEMBER';
  const isDepartmentHead = user?.role === 'DEPARTMENT_HEAD';
  const isCFO = user?.role === 'CFO';
  const isBidder = user?.role === 'BIDDER';
  const isViewer = user?.role === 'VIEWER';

  // Inner circle = hospital staff (NOT bidders, NOT viewers)
  const isInnerCircle = isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead || isCFO;

  // Role based access helpers

  const canCreateTender = isAdmin || isProcurementOfficer || isDepartmentHead;
  const canPublishTender = isAdmin || isProcurementOfficer;
  const canEditTender = isAdmin || isProcurementOfficer || isDepartmentHead;
  const canDeleteTender = isAdmin || isProcurementOfficer;
  const canEvaluateBids = isAdmin || isProcurementOfficer || isCommitteeMember;
  const canApproveAward = isAdmin || isCFO
  const canSubmitBid = isBidder;
  const canManagerUsers = isAdmin;
  const canManageBidders = isAdmin || isProcurementOfficer;
  const canViewReports = isAdmin || isProcurementOfficer || isDepartmentHead || isCFO;
   const canBeInCommittee = isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead;
  const canManageSettings = isAdmin;
  const canVote = isCommitteeMember;

  const value = {
    user,
    login,
    logout,
    loading,
    isAuthenticated: !!user,
    hasPermission, hasRole, isAdmin, isProcurementOfficer, isCFO, isCommitteeMember, isDepartmentHead, isBidder, isViewer, canCreateTender, canPublishTender, canEditTender, canDeleteTender, canEvaluateBids, canApproveAward, canSubmitBid, canManageBidders, canManagerUsers, canManageSettings, canViewReports, canVote,canBeInCommittee
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};