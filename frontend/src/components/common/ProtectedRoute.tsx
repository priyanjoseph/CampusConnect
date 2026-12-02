import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { AccessDeniedPage } from '../../pages/AccessDeniedPage';
import { DashboardLayout } from '../layout/DashboardLayout';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F0] dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#0B1F3A] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-[#0B1F3A] dark:text-slate-300">Authenticating CampusConnect session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user must change temporary password, force redirect to change-password
  if (user.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  // If specific roles are required, verify user has at least one of them
  if (allowedRoles && allowedRoles.length > 0) {
    const hasRole = user.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      // Display Access Denied Page inside the Layout
      return (
        <DashboardLayout>
          <AccessDeniedPage allowedRoles={allowedRoles} />
        </DashboardLayout>
      );
    }
  }

  return <>{children}</>;
};

