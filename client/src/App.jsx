import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';

import LoadingSpinner from './components/LoadingSpinner';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';

import DashboardLayout from './layouts/DashboardLayout';
import AuthLayout from './layouts/AuthLayout';
import BidderSignup from './pages/BidderSignup';
import BidderApprovals from './pages/BidderApprovals';
import { SocketProvider } from './contexts/SocketContext';

// Lazy pages
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const TenderList = lazy(() => import('./pages/TenderList'));
const TenderDetail = lazy(() => import('./pages/TenderDetail'));
const CreateTender = lazy(() => import('./pages/CreateTender'));
const EditTender = lazy(() => import('./pages/EditTender'));
const BidComparison = lazy(() => import('./pages/BidComparison'));
const BidEvaluation = lazy(() => import('./pages/BidEvaluation'));
const CompareTenders = lazy(() => import('./pages/CompareTenders'));
const Evaluation = lazy(() => import('./pages/Evaluation'));
const AIAssistant = lazy(() => import('./pages/AIAssistant'));
const Documents = lazy(() => import('./pages/Documents'));
const Reports = lazy(() => import('./pages/Reports'));
const Financial = lazy(() => import('./pages/Financial'));
const Committee = lazy(() => import('./pages/Committee'));
const Bidders = lazy(() => import('./pages/Bidders'));
const BidderDetail = lazy(() => import('./pages/BidderDetail'));
const BidderRegistration = lazy(() => import('./pages/BidderRegistration'));
const Settings = lazy(() => import('./pages/Settings'));
const SharedReport = lazy(() => import('./pages/SharedReport'));
const Unauthorized = lazy(() => import('./pages/Unauthorized'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const MasterItems = lazy(() => import('./pages/MasterItems'));
const SelectTenderItems = lazy(() => import('./pages/SelectTenderItems'));
const Winners = lazy(() => import('./pages/Winners'));
const BidderEdit = lazy(() => import('./pages/BidderEdit'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword  = lazy(() => import('./pages/ResetPassword'));
const BidderDocuments = lazy(() => import('./pages/BidderDocuments'));


const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      cacheTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      retry: 1,
      keepPreviousData: true,
    },
  },
});

const SuspenseFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50">
    <LoadingSpinner />
  </div>
);

// 🛡️ ProtectedLayout ensures auth check once for all child routes
const ProtectedLayout = () => {
  const { user, loading } = useAuth();

  if (loading) return <SuspenseFallback />;
  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
};

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketProvider>
        <Router>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: { background: '#1e293b', color: '#fff' },
              success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
              error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
            }}
          />
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Suspense fallback={<SuspenseFallback />}><Login /></Suspense>} />
            <Route path="/unauthorized" element={<Suspense fallback={<SuspenseFallback />}><Unauthorized /></Suspense>} />
            <Route path="/shared-report/:shareId" element={<Suspense fallback={<SuspenseFallback />}><SharedReport /></Suspense>} />

            <Route path="/forgot-password" element={<Suspense fallback={<SuspenseFallback />}><ForgotPassword /></Suspense>} />

            <Route path="/reset-password/:token" element={<Suspense fallback={<SuspenseFallback />}><ResetPassword /></Suspense>} />

            <Route element={<ProtectedLayout />}>
              <Route element={<DashboardLayout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />

                {/* Dashboard */}
                <Route path="/dashboard" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Dashboard /></ErrorBoundary></Suspense>} />

                {/* Tenders */}
                <Route path="/tenders" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><TenderList /></ErrorBoundary></Suspense>} />
                <Route path="/tenders/create" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><CreateTender /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/tenders/select-items" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><SelectTenderItems /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/tenders/:id" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><TenderDetail /></ErrorBoundary></Suspense>} />
                <Route path="/tenders/:id/edit" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><EditTender /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/tenders/:id/comparison" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER', 'DEPARTMENT_HEAD', 'CFO']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><BidComparison /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/tenders/:id/evaluate" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'COMMITTEE_MEMBER']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><BidEvaluation /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/tenders/:id/winners" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Winners /></ErrorBoundary></Suspense>} />

                <Route
                  path="/my-documents"
                  element={
                    <ProtectedRoute allowedRoles={['BIDDER']}>
                      <Suspense fallback={<SuspenseFallback />}>
                        <ErrorBoundary><BidderDocuments /></ErrorBoundary>
                      </Suspense>
                    </ProtectedRoute>
                  }
                />
                {/* Comparison & Evaluation */}
                <Route path="/compare-tenders" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><CompareTenders /></ErrorBoundary></Suspense>} />
                <Route path="/evaluation" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Evaluation /></ErrorBoundary></Suspense>} />

                {/* Tools */}
                <Route path="/ai-assistant" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><AIAssistant /></ErrorBoundary></Suspense>} />
                <Route path="/documents" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Documents /></ErrorBoundary></Suspense>} />

                {/* Analytics */}
                <Route path="/reports" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER', 'DEPARTMENT_HEAD', 'CFO']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Reports /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/financial" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'CFO']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Financial /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />

                {/* Administration */}
                <Route path="/committee" element={<Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Committee /></ErrorBoundary></Suspense>} />
                <Route path="/bidders" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Bidders /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/bidders/register" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><BidderRegistration /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/bidders/:id" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><BidderDetail /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/users" element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><UserManagement /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/master-items" element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><MasterItems /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
                <Route path="/settings" element={
                  <ProtectedRoute allowedRoles={['ADMIN']}>
                    <Suspense fallback={<SuspenseFallback />}><ErrorBoundary><Settings /></ErrorBoundary></Suspense>
                  </ProtectedRoute>
                } />
              </Route>
              <Route
                path="/bidders/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
                    <Suspense fallback={<SuspenseFallback />}>
                      <ErrorBoundary>
                        <BidderEdit />
                      </ErrorBoundary>
                    </Suspense>
                  </ProtectedRoute>
                }
              />
            </Route>
            <Route 
            path='bidder-signup' 
            element ={
            <Suspense fallback={<SuspenseFallback/>}>
                  <BidderSignup/>
            </Suspense>
          }
          />
            <Route
          path="/admin/bidder-approvals"
          element={
            <ProtectedRoute allowedRoles={['ADMIN', 'PROCUREMENT_OFFICER']}>
              <Suspense fallback={<SuspenseFallback />}>
                {/* <ErrorBoundary>
                </ErrorBoundary> */}
                  <BidderApprovals />
              </Suspense>
            </ProtectedRoute>
          }
        />
          </Routes>
        </Router>
        </SocketProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;