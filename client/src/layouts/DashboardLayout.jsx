import React, { useState } from 'react';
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
  ClipboardDocumentListIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import { useQuery } from 'react-query';

const DashboardLayout = () => {
  const { user, logout, isAdmin, isProcurementOfficer, isCommitteeMember, isDepartmentHead, isCFO,isBidder } = useAuth();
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
        {name: 'Master Items', href: '/master-items',  icon: ShieldCheckIcon, show: isAdmin || isProcurementOfficer || isCommitteeMember},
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
        {name:'Bidder Approvals', href:'/admin/bidder-approvals', icon:BuildingOfficeIcon, show:isAdmin || isProcurementOfficer, badge:pendingCount > 0 ? pendingCount : null},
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
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 ${sidebarOpen ? 'w-64' : 'w-20'} bg-white  shadow-sm z-30 transition-all duration-300`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center h-16 px-4 border-b">
            <img onClick={()=>navigate('/dashboard')} className="cursor-pointer h-[90%] text-blue-600 shrink-0" src='/logo-soddo.png' alt='logo'/>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-4 space-y-6 overflow-y-auto">
            {navigation.map((section) => (
              <div key={section.section}>
                {sidebarOpen && (
                  <h3 className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                    {section.section}
                  </h3>
                )}
                <div className="space-y-1">
                  {section.items.map((item) => {
                    const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
                    return (
                      <>
                      <Link
                        key={item.name}
                        to={item.href}
                        className={`flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                          isActive 
                            ? 'bg-blue-50 text-gray-500' 
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                        title={!sidebarOpen ? item.name : ''}
                      >
                        <item.icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-gray-500' : 'text-gray-700'}`} />
                        {sidebarOpen && <span className="ml-3">{item.name}</span>}
                      </Link>
                  
                  {/* <span className="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5">
                    {item?.badge ? '':  item?.badge}
                  </span> */}
                </>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* User Info */}
          <div className="p-4 border-t">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="h-9 w-9 rounded-full bg-linear-to-r from-gray-900 to-gray-700 flex items-center justify-center text-white font-bold">
                  {user?.fullName?.charAt(0) || 'U'}
                </div>
              </div>
              {sidebarOpen && (
                <div className="ml-3 flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{user?.fullName}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.role}</p>
                </div>
              )}
              <button onClick={handleLogout} className="p-1.5 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 ml-auto">
                <ArrowRightOnRectangleIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300`}>
        {/* Top Header */}
        <header className="bg-white sticky top-0 z-20">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center space-x-4">
              <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-gray-100 cursor-pointer"> 
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </button>
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input type="text" placeholder="Search tenders, bids..." className="pl-10 pr-4 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 w-80" />
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button className="relative p-2 rounded-lg hover:bg-gray-100 cursor-pointer">
                <BellIcon className="h-5 w-5 text-gray-600" />
              </button>
              <button onClick={handleLogout} className="p-2 rounded-lg hover:bg-gray-100 cursor-pointer">
                <ArrowRightOnRectangleIcon className="h-5 w-5 text-gray-600" />
              </button>
            </div>
          </div>
        </header>

        {/* ✅ Page Content - This is where routed pages render */}
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;