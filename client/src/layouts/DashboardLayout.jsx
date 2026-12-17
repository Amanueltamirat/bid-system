// import React, { useState, useRef, useEffect } from 'react';
// import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
// import { API_URL, useAuth } from '../contexts/AuthContext';
// import {
//   HomeIcon, DocumentTextIcon, ScaleIcon, ShieldCheckIcon,
//   SparklesIcon, ArchiveBoxIcon, PresentationChartLineIcon,
//   CurrencyDollarIcon, UserGroupIcon, BuildingOfficeIcon,
//   Cog6ToothIcon, ArrowRightOnRectangleIcon, BellIcon,
//   MagnifyingGlassIcon, ClipboardDocumentListIcon
// } from '@heroicons/react/24/outline';
// import { useQuery } from 'react-query';
// import { useSocket } from '../contexts/SocketContext';
// import axios from 'axios';
// import { AnimatePresence, motion } from 'framer-motion';

// const DashboardLayout = () => {
//   const { user, logout, isAdmin, isProcurementOfficer, isCommitteeMember, isDepartmentHead, isCFO, isBidder } = useAuth();
//   const navigate = useNavigate();
//   const location = useLocation();
//   const [sidebarOpen, setSidebarOpen] = useState(true);

//   const { data: pendingCount } = useQuery(
//     'pending-bidder-count',
//     async () => {
//       const res = await axios.get(`${API_URL}/api/bidders/admin/pending/count`, {
//         headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
//       });
//       return res.data.data.count;
//     },
//     { enabled: isAdmin || isProcurementOfficer, refetchInterval: 60000 }
//   );
  
//   const allNavigation = [
//     { section: 'Main', items: [{ name: 'Dashboard', href: '/dashboard', icon: HomeIcon, show: true }] },
//     {
//       section: 'Procurement',
//       items: [
//         { name: 'Tenders', href: '/tenders', icon: DocumentTextIcon, show: true },
//         { name: 'Create Tender', href: '/tenders/create', icon: ClipboardDocumentListIcon, show: isAdmin || isProcurementOfficer || isDepartmentHead },
//         { name: 'Bid Comparison', href: '/compare-tenders', icon: ScaleIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead },
//         { name: 'Bid Evaluation', href: '/evaluation', icon: ShieldCheckIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember },
//         { name: 'Master Items', href: '/master-items', icon: ShieldCheckIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember },
//       ]
//     },
//     {
//       section: 'Tools',
//       items: [
//         { name: 'AI Assistant', href: '/ai-assistant', icon: SparklesIcon, show: true },
//         { name: 'Documents', href: '/documents', icon: ArchiveBoxIcon, show: true },
//         { name: 'My Documents', href: '/my-documents', icon: DocumentTextIcon, show: isBidder },
//       ]
//     },
//     {
//       section: 'Analytics',
//       items: [
//         { name: 'Reports', href: '/reports', icon: PresentationChartLineIcon, show: isAdmin || isProcurementOfficer || isDepartmentHead || isCFO },
//         { name: 'Financial Overview', href: '/financial', icon: CurrencyDollarIcon, show: isAdmin || isCFO },
//       ]
//     },
//     {
//       section: 'Administration',
//       items: [
//         { name: 'Committee', href: '/committee', icon: UserGroupIcon, show: isAdmin || isCommitteeMember },
//         { name: 'User Management', href: '/users', icon: UserGroupIcon, show: isAdmin },
//         { name: 'Bidders', href: '/bidders', icon: BuildingOfficeIcon, show: isAdmin || isProcurementOfficer },
//         { name: 'Bidder Approvals', href: '/admin/bidder-approvals', icon: BuildingOfficeIcon, show: isAdmin || isProcurementOfficer, badge: pendingCount > 0 ? pendingCount : null },
//         { name: 'Settings', href: '/settings', icon: Cog6ToothIcon, show: isAdmin },
//       ]
//     },
//   ];

//   const navigation = allNavigation.map(section => ({
//     ...section, items: section.items.filter(item => item.show)
//   })).filter(section => section.items.length > 0);

//   const handleLogout = async () => {
//     await logout();
//     navigate('/login');
//   };

//   return (
//     <div className="min-h-screen bg-slate-50/80 font-sans selection:bg-blue-100 selection:text-blue-900">
//       {/* Sidebar */}
//       <aside className={`fixed inset-y-0 left-0 ${sidebarOpen ? 'w-64' : 'w-20'} bg-white/90 backdrop-blur-xl border-r border-slate-200/60 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-30 transition-all duration-300 flex flex-col`}>
//         {/* Logo */}
//         <div className="flex items-center h-16 px-4 border-b border-slate-100 shrink-0">
//           <img onClick={() => navigate('/dashboard')} className="cursor-pointer h-10 object-contain" src='/logo-soddo.png' alt='logo' />
//         </div>

//         {/* Navigation */}
//         <nav className="flex-1 px-3 py-6 space-y-8 overflow-y-auto custom-scrollbar">
//           {navigation.map((section) => (
//             <div key={section.section}>
//               {sidebarOpen && (
//                 <h3 className="px-3 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">
//                   {section.section}
//                 </h3>
//               )}
//               <div className="space-y-1">
//                 {section.items.map((item) => {
//                   const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
//                   return (
//                     <Link
//                       key={item.name}
//                       to={item.href}
//                       title={!sidebarOpen ? item.name : ''}
//                       className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
//                         isActive 
//                           ? 'bg-blue-50 text-blue-700 shadow-sm ring-1 ring-blue-100' 
//                           : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
//                       }`}
//                     >
//                       <item.icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
//                       {sidebarOpen && <span className="ml-3 truncate">{item.name}</span>}
                      
//                       {item.badge && sidebarOpen && (
//                         <span className="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full px-2 py-0.5 shadow-sm shadow-red-500/30">
//                           {item.badge}
//                         </span>
//                       )}
//                     </Link>
//                   );
//                 })}
//               </div>
//             </div>
//           ))}
//         </nav>

//         {/* User Info */}
//         <div className="p-4 border-t border-slate-100 bg-slate-50/50">
//           <div className="flex items-center gap-3">
//             <div className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center text-white font-bold shadow-md shadow-slate-900/20 ring-2 ring-white">
//               {user?.fullName?.charAt(0) || 'U'}
//             </div>
//             {sidebarOpen && (
//               <div className="flex-1 min-w-0">
//                 <p className="text-sm font-semibold text-slate-800 truncate">{user?.fullName}</p>
//                 <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wide truncate">{user?.role}</p>
//               </div>
//             )}
//             {sidebarOpen && (
//               <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Logout">
//                 <ArrowRightOnRectangleIcon className="h-5 w-5" />
//               </button>
//             )}
//           </div>
//         </div>
//       </aside>

//       {/* Main Content Area */}
//       <div className={`${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300 flex flex-col min-h-screen`}>
        
//         {/* Top Header (Glassmorphism) */}
//         <header className="sticky top-0 z-20 bg-white/70 backdrop-blur-md border-b border-slate-200/50">
//           <div className="flex items-center justify-between px-6 py-3">
//             <div className="flex items-center space-x-4">
//               <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"> 
//                 <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
//                 </svg>
//               </button>
              
//               <div className="relative group">
//                 <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
//                 <input 
//                   type="text" 
//                   placeholder="Search tenders, bids..." 
//                   className="pl-10 pr-4 py-2 text-sm bg-slate-100/50 border border-transparent rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 w-72 transition-all outline-none text-slate-700 placeholder:text-slate-400" 
//                 />
//               </div>
//             </div>
            
//             <div className="flex items-center space-x-2">
//               <NotificationBell />
//             </div>
//           </div>
//         </header>

//         {/* Page Content */}
//         <main className="p-6 md:p-8 flex-1">
//           <Outlet />
//         </main>
//       </div>
//     </div>
//   );
// };

// export const NotificationBell = () => {
//   const { notifications, markAllRead, clearNotifications, connected } = useSocket();
//   const [open, setOpen] = useState(false);
//   const ref = useRef(null);
//   const unread = notifications.filter((n) => !n.read).length;

//   useEffect(() => {
//     const handler = (e) => {
//       if (ref.current && !ref.current.contains(e.target)) setOpen(false);
//     };
//     document.addEventListener('mousedown', handler);
//     return () => document.removeEventListener('mousedown', handler);
//   }, []);
  
//   return (
//     <div className="relative" ref={ref}>
//       <button
//         onClick={() => { setOpen(!open); if (!open) markAllRead(); }}
//         className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
//       >
//         <BellIcon className="h-5 w-5" />
//         {unread > 0 && <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full ring-2 ring-white animate-pulse" />}
//         <span className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${connected && notifications.length > 0 ? 'bg-emerald-500' : 'hidden'}`} />
//       </button>

//       <AnimatePresence>
//         {open && (
//           <motion.div
//             initial={{ opacity: 0, y: 10, scale: 0.95 }}
//             animate={{ opacity: 1, y: 0, scale: 1 }}
//             exit={{ opacity: 0, y: 10, scale: 0.95 }}
//             transition={{ duration: 0.15 }}
//             className="absolute right-0 mt-3 w-96 bg-white/95 backdrop-blur-xl border border-slate-200/60 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] rounded-2xl overflow-hidden z-50"
//           >
//             <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
//               <div>
//                 <p className="font-bold text-slate-800">Notifications</p>
//                 <p className="text-xs font-medium text-slate-500">{notifications.length} total</p>
//               </div>
//               {notifications.length > 0 && (
//                 <button onClick={clearNotifications} className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline">
//                   Clear all
//                 </button>
//               )}
//             </div>

//             <div className="max-h-[24rem] overflow-y-auto custom-scrollbar">
//               {notifications.length === 0 ? (
//                 <div className="p-10 text-center flex flex-col items-center">
//                   <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
//                     <BellIcon className="h-6 w-6 text-slate-400" />
//                   </div>
//                   <p className="text-sm font-medium text-slate-600">You're all caught up!</p>
//                   <p className="text-xs text-slate-400 mt-1">No new notifications</p>
//                 </div>
//               ) : (
//                 notifications.map((n, i) => (
//                   <motion.div
//                     key={`${n.id}-${i}`}
//                     initial={{ opacity: 0, x: -10 }}
//                     animate={{ opacity: 1, x: 0 }}
//                     className={`flex items-start px-5 py-4 border-b border-slate-50 hover:bg-slate-50/80 transition-colors ${!n.read ? 'bg-blue-50/30' : ''}`}
//                   >
//                     <div className="ml-1 flex-1 min-w-0">
//                       <p className="text-sm font-semibold text-slate-800">{n.title}</p>
//                       <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
//                       <p className="text-[10px] font-medium text-slate-400 mt-2">{new Date(n.timestamp).toLocaleTimeString()}</p>
//                     </div>
//                   </motion.div>
//                 ))
//               )}
//             </div>
//           </motion.div>
//         )}
//       </AnimatePresence>
//     </div>
//   );
// };

// export default DashboardLayout;

import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { API_URL, useAuth } from '../contexts/AuthContext';
import {
  HomeIcon,
  DocumentTextIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SparklesIcon,
  ArchiveBoxIcon,
  PresentationChartLineIcon,
  CurrencyDollarIcon,
  UserGroupIcon,
  BuildingOfficeIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  BellIcon,
  MagnifyingGlassIcon,
  ClipboardDocumentListIcon
} from '@heroicons/react/24/outline';
import { useQuery } from 'react-query';
import { useSocket } from '../contexts/SocketContext';
import axios from 'axios';
import { AnimatePresence, motion } from 'framer-motion';

const DashboardLayout = () => {
  const { user, logout, isAdmin, isProcurementOfficer, isCommitteeMember, isDepartmentHead, isCFO, isBidder } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const { data: pendingCount } = useQuery(
    'pending-bidder-count',
    async () => {
      const res = await axios.get(`${API_URL}/api/bidders/admin/pending/count`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      return res.data.data.count;
    },
    {
      enabled: isAdmin || isProcurementOfficer,
      refetchInterval: 60000,
    }
  );

  const allNavigation = [
    {
      section: 'Main',
      items: [
        { name: 'Dashboard', href: '/dashboard', icon: HomeIcon, show: true },
      ]
    },
    {
      section: 'Procurement',
      items: [
        { name: 'Tenders', href: '/tenders', icon: DocumentTextIcon, show: true },
        { name: 'Create Tender', href: '/tenders/create', icon: ClipboardDocumentListIcon, show: isAdmin || isProcurementOfficer || isDepartmentHead },
        { name: 'Bid Comparison', href: '/compare-tenders', icon: ScaleIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember || isDepartmentHead },
        { name: 'Bid Evaluation', href: '/evaluation', icon: ShieldCheckIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember },
        { name: 'Master Items', href: '/master-items', icon: ShieldCheckIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember },
      ]
    },
    {
      section: 'Tools',
      items: [
        { name: 'AI Assistant', href: '/ai-assistant', icon: SparklesIcon, show: true },
        { name: 'Documents', href: '/documents', icon: ArchiveBoxIcon, show: true },
        { name: 'My Documents', href: '/my-documents', icon: DocumentTextIcon, show: isBidder },
      ]
    },
    {
      section: 'Analytics',
      items: [
        { name: 'Reports', href: '/reports', icon: PresentationChartLineIcon, show: isAdmin || isProcurementOfficer || isDepartmentHead || isCFO },
        { name: 'Financial Overview', href: '/financial', icon: CurrencyDollarIcon, show: isAdmin || isCFO },
      ]
    },
    {
      section: 'Administration',
      items: [
        { name: 'Committee', href: '/committee', icon: UserGroupIcon, show: isAdmin || isCommitteeMember },
        { name: 'User Management', href: '/users', icon: UserGroupIcon, show: isAdmin },
        { name: 'Bidders', href: '/bidders', icon: BuildingOfficeIcon, show: isAdmin || isProcurementOfficer },
        { name: 'Bidder Approvals', href: '/admin/bidder-approvals', icon: BuildingOfficeIcon, show: isAdmin || isProcurementOfficer, badge: pendingCount > 0 ? pendingCount : null },
        { name: 'Settings', href: '/settings', icon: Cog6ToothIcon, show: isAdmin },
      ]
    },
  ];

  // Filter navigation based on show flag
  const navigation = allNavigation
    .map(section => ({
      ...section,
      items: section.items.filter(item => item.show)
    }))
    .filter(section => section.items.length > 0);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* =========================================
          PREMIUM DARK SIDEBAR
      ========================================= */}
      <aside className={`fixed inset-y-0 left-0 ${sidebarOpen ? 'w-64' : 'w-20'} bg-[#0B1120] z-30 transition-all duration-300 flex flex-col border-r border-slate-800 shadow-2xl`}>
        
        {/* Logo */}
        <div className="flex items-center h-16 px-5 border-b border-slate-800/50 shrink-0">
          {/* Note: 'brightness-0 invert' is added to make a dark logo turn white on the dark background. Remove if your logo is already white. */}
          <img 
            onClick={() => navigate('/dashboard')} 
            className="cursor-pointer h-9 object-contain brightness-0 invert transition-transform hover:scale-105" 
            src='/logo-soddo.png' 
            alt='Sodo Christian Hospital' 
          />
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-6 space-y-7 overflow-y-auto custom-scrollbar">
          {navigation.map((section) => (
            <div key={section.section}>
              {sidebarOpen && (
                <h3 className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">
                  {section.section}
                </h3>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      title={!sidebarOpen ? item.name : ''}
                      className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-xl transition-all duration-200 ${
                        isActive 
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                          : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                      }`}
                    >
                      <item.icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}`} />
                      {sidebarOpen && <span className="ml-3 truncate">{item.name}</span>}
                      
                      {/* Notification Badge */}
                      {item.badge && sidebarOpen && (
                        <span className="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full px-2 py-0.5 shadow-sm shadow-red-500/50">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-slate-800/50 bg-[#0B1120]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold ring-2 ring-slate-700">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[10px] font-medium text-slate-400 uppercase tracking-wider truncate">{user?.role}</p>
              </div>
            )}
            {sidebarOpen && (
              <button 
                onClick={handleLogout} 
                className="p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors" 
                title="Logout"
              >
                <ArrowRightOnRectangleIcon className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* =========================================
          MAIN CONTENT AREA
      ========================================= */}
      <div className={`${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300 flex flex-col min-h-screen`}>
        
        {/* Glassmorphic Top Header */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
          <div className="flex items-center justify-between px-8 py-3.5">
            
            <div className="flex items-center space-x-4">
              <button 
                onClick={() => setSidebarOpen(!sidebarOpen)} 
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
              > 
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              
              <div className="relative group hidden md:block">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search tenders, bids..." 
                  className="pl-10 pr-4 py-2 text-sm bg-slate-100/60 border border-transparent rounded-xl focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 w-72 transition-all outline-none text-slate-700 placeholder:text-slate-400" 
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <NotificationBell />
            </div>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="p-6 md:p-8 flex-1 max-w-[1600px] mx-auto w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

/* =========================================
    NOTIFICATION BELL COMPONENT
========================================= */
export const NotificationBell = () => {
  const { notifications, markAllRead, clearNotifications, connected } = useSocket();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => {
          setOpen(!open);
          if (!open) markAllRead();
        }}
        className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors"
      >
        <BellIcon className="h-5 w-5" />
        
        {/* Unread red dot */}
        {unread > 0 && (
          <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-red-500 rounded-full ring-2 ring-white animate-pulse" />
        )}
        
        {/* Live socket connection indicator */}
        <span
          className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
            connected && notifications.length > 0 ? 'bg-emerald-500' : 'hidden'
          }`}
          title={connected ? 'Live' : 'Offline'}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute right-0 mt-3 w-96 bg-white/95 backdrop-blur-xl border border-slate-200/60 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1)] rounded-2xl overflow-hidden z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/50">
              <div>
                <p className="font-bold text-slate-800">Notifications</p>
                <p className="text-xs font-medium text-slate-500">
                  {notifications.length} total
                </p>
              </div>
              {notifications.length > 0 && (
                <button
                  onClick={clearNotifications}
                  className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>

            {/* Body */}
            <div className="max-h-[24rem] overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-10 text-center flex flex-col items-center">
                  <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
                    <BellIcon className="h-6 w-6 text-slate-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-600">You're all caught up!</p>
                  <p className="text-xs text-slate-400 mt-1">No new notifications</p>
                </div>
              ) : (
                notifications.map((n, i) => (
                  <motion.div
                    key={`${n.id}-${i}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex items-start px-5 py-4 border-b border-slate-50 hover:bg-slate-50/80 transition-colors ${
                      !n.read ? 'bg-blue-50/30' : ''
                    }`}
                  >
                    <div className="ml-1 flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                      <p className="text-[10px] font-medium text-slate-400 mt-2">
                        {new Date(n.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardLayout;