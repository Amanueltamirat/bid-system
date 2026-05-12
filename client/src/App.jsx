import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';

// Layouts
import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';

// Components
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TenderList from './pages/TenderList';
import TenderDetail from './pages/TenderDetail';
import CreateTender from './pages/CreateTender';
import EditTender from './pages/EditTender';
import BidComparison from './pages/BidComparison';
import BidEvaluation from './pages/BidEvaluation';
import SubmitBid from './pages/SubmitBid';
import CompareTenders from './pages/CompareTenders';
import Evaluation from './pages/Evaluation';
import AIAssistant from './pages/AIAssistant';
import Documents from './pages/Documents';
import Reports from './pages/Reports';
import Financial from './pages/Financial';
import Committee from './pages/Committee';
import Bidders from './pages/Bidders';
import BidderDetail from './pages/BidderDetail';
import BidderRegistration from './pages/BidderRegistration';
import Settings from './pages/Settings';
import SharedReport from './pages/SharedReport';
import Unauthorized from './pages/Unauthorized';

// Styles
import './styles/globals.css';
import ErrorBoundary from './components/ErrorBoundary';
import Winners from './pages/Winners';
import UserManagement from './pages/UserManagement';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function App() {
  return (
 <QueryClientProvider client={queryClient}>

   <AuthProvider>
     <Router>

     <Routes>
       
       <Route path="/login" element={<Login />} />
       <Route path="/unauthorized" element={<Unauthorized />} />
       {/* ??????? */}
       <Route path="/shared-report/:shareId" element={<SharedReport />} />
       
       {/* Protected routes inside DashboardLayout */}
       <Route element={<DashboardLayout />}>
         <Route path="/" element={<Navigate to="/dashboard" replace />} />
         <Route path="/dashboard" element={<Dashboard />} />
         {/* <Route path="/users" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <UserManagement />
          </ProtectedRoute>
        } /> */}
        <Route path="/users" element={
            <UserManagement />
        } />
         <Route path="/tenders" element={<TenderList />} />
         <Route path="/tenders/create" element={<CreateTender />} />
         <Route path="/tenders/:id" element={<TenderDetail />} />
         <Route path="/tenders/:id/comparison" element={<BidComparison />} />
         <Route path="/tenders/:id/evaluate" element={<BidEvaluation />} />
         <Route path="/tenders/:id/edit" element={<EditTender />} />
         <Route path="/compare-tenders" element={<CompareTenders />} />
         <Route path="/evaluation" element={<Evaluation />} />
         <Route path="/ai-assistant" element={<AIAssistant />} />
         <Route path="/documents" element={<Documents />} />
         <Route path="/reports" element={<Reports />} />
         <Route path="/financial" element={<Financial />} />
         <Route path="/committee" element={<Committee />} />
         <Route path="/bidders" element={<Bidders />} />
         <Route path="/tenders/:id/winners" element={<Winners />} />
         <Route path="/bidders/register" element={<BidderRegistration />} />
         <Route path="/bidders/:id" element={<BidderDetail />} />
         <Route path="/settings" element={<Settings />} />
       </Route>
     </Routes>
     </Router>
   </AuthProvider>
 </QueryClientProvider>
 );
  // return (
  //   <QueryClientProvider client={queryClient}>
  //     <AuthProvider>
  //       <Router>
  //         <Toaster 
  //           position="top-right"
  //           toastOptions={{
  //             duration: 4000,
  //             style: {
  //               background: '#1e293b',
  //               color: '#fff',
  //             },
  //             success: {
  //               iconTheme: {
  //                 primary: '#10b981',
  //                 secondary: '#fff',
  //               },
  //             },
  //             error: {
  //               iconTheme: {
  //                 primary: '#ef4444',
  //                 secondary: '#fff',
  //               },
  //             },
  //           }}
  //         />
          
  //         <Routes>
  //           {/* Auth Routes (no protection needed) */}
  //           <Route element={<AuthLayout />}>
  //             <Route path="/login" element={<Login />} />
  //           </Route>

  //           {/* Unauthorized page */}
  //           <Route path="/unauthorized" element={<Unauthorized />} />

  //           {/* Shared report - public access */}
  //           <Route path="/shared-report/:shareId" element={<SharedReport />} />

  //           {/* Protected Routes inside DashboardLayout */}
  //           <Route element={<DashboardLayout />}>
              
  //             {/* Root redirect */}
  //             <Route path="/" element={<Navigate to="/dashboard" replace />} />

  //             {/* Dashboard - all authenticated users */}
  //             <Route path="/dashboard" element={
  //               <ProtectedRoute>
  //                 <ErrorBoundary>
  //                 <Dashboard />
  //                 </ErrorBoundary>
  //               </ProtectedRoute>
  //             } />

  //             {/* Tenders List - all authenticated users */}
  //             <Route path="/tenders" element={
  //               <ProtectedRoute>
  //                 <TenderList />
  //               </ProtectedRoute>
  //             } />

  //             {/* Create Tender - Admin, Procurement, Dept Head */}
  //             <Route path="/tenders/create" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
  //                 <CreateTender />
  //               </ProtectedRoute>
  //             } />

  //             {/* Tender Detail - all authenticated users */}
  //             <Route path="/tenders/:id" element={
  //               <ProtectedRoute>
  //                 <TenderDetail />
  //               </ProtectedRoute>
  //             } />

  //             {/* Edit Tender */}
  //             <Route path="/tenders/:id/edit" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
  //                 <EditTender />
  //               </ProtectedRoute>
  //             } />

  //             {/* Bid Comparison */}
  //             <Route path="/tenders/:id/comparison" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO']}>
  //                 <BidComparison />
  //               </ProtectedRoute>
  //             } />

  //             {/* Bid Evaluation */}
  //             <Route path="/tenders/:id/evaluate" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER']}>
  //                 <BidEvaluation />
  //               </ProtectedRoute>
  //             } />

  //             {/* Submit Bid - Bidders only */}
  //             <Route path="/tenders/:id/submit-bid" element={
  //               <ProtectedRoute allowedRoles={['BIDDER']}>
  //                 <SubmitBid />
  //               </ProtectedRoute>
  //             } />

  //             {/* Compare Tenders */}
  //             <Route path="/compare-tenders" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD']}>
  //                 <CompareTenders />
  //               </ProtectedRoute>
  //             } />

  //             {/* Evaluation Page */}
  //             <Route path="/evaluation" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER']}>
  //                 <Evaluation />
  //               </ProtectedRoute>
  //             } />

  //             {/* AI Assistant - all authenticated users */}
  //             <Route path="/ai-assistant" element={
  //               <ProtectedRoute>
  //                 <AIAssistant />
  //               </ProtectedRoute>
  //             } />

  //             {/* Documents - all authenticated users */}
  //             <Route path="/documents" element={
  //               <ProtectedRoute>
  //                 <Documents />
  //               </ProtectedRoute>
  //             } />

  //             {/* Reports */}
  //             <Route path="/reports" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD', 'CFO']}>
  //                 <Reports />
  //               </ProtectedRoute>
  //             } />

  //             {/* Financial Overview */}
  //             <Route path="/financial" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'CFO']}>
  //                 <Financial />
  //               </ProtectedRoute>
  //             } />

  //             {/* Committee */}
  //             <Route path="/committee" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'COMMITTEE_MEMBER']}>
  //                 <Committee />
  //               </ProtectedRoute>
  //             } />

  //             {/* Bidders List */}
  //             <Route path="/bidders" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
  //                 <Bidders />
  //               </ProtectedRoute>
  //             } />

  //             {/* Bidder Detail */}
  //             <Route path="/bidders/:id" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
  //                 <BidderDetail />
  //               </ProtectedRoute>
  //             } />

  //             {/* Bidder Registration */}
  //             <Route path="/bidders/register" element={
  //               <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
  //                 <BidderRegistration />
  //               </ProtectedRoute>
  //             } />

  //             {/* Settings - Admin only */}
  //             <Route path="/settings" element={
  //               <ProtectedRoute allowedRoles={['ADMIN']}>
  //                 <Settings />
  //               </ProtectedRoute>
  //             } />

  //           </Route>
  //         </Routes>
  //       </Router>
  //     </AuthProvider>
  //   </QueryClientProvider>
  // );
}

export default App;
