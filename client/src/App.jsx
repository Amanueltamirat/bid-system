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
import MasterItems from './pages/MasterItems';
import SelectTenderItems from './pages/SelectTenderItems';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 0,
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

        <Route path="/master-items" element={
          // <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
          // </ProtectedRoute>
            <MasterItems />
        } />
        <Route path="/tenders/select-items" element={
          // <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
          // </ProtectedRoute>
            <SelectTenderItems />
        } />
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
}

export default App;
