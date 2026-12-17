import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import ProtectedRoute from '../ProtectedRoute';

// 1. Tell Vitest to mock the AuthContext module
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

// 2. Import the mocked hook so we can control its return values
import { useAuth } from '../../contexts/AuthContext';

const MockDashboard = () => <div>Secret Dashboard</div>;

describe('ProtectedRoute Component', () => {
  
  it('redirects to login if user is not authenticated', () => {
    // Mock the hook to simulate a logged-out user
    useAuth.mockReturnValue({
      user: null,
      loading: false,
      hasRole: () => false,
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <MockDashboard />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </MemoryRouter>
    );

    // Verify it redirected to login
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('renders component if user is authenticated', () => {
    // Mock the hook to simulate a logged-in Admin
    useAuth.mockReturnValue({
      user: { id: '1', role: 'ADMIN' },
      loading: false,
      hasRole: () => true, // Admin has all roles
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <MockDashboard />
              </ProtectedRoute>
            } 
          />
        </Routes>
      </MemoryRouter>
    );

    // Verify it renders the protected component
    expect(screen.getByText('Secret Dashboard')).toBeInTheDocument();
  });
});