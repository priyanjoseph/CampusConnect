import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

interface AccessDeniedPageProps {
  allowedRoles?: UserRole[];
}

export const AccessDeniedPage: React.FC<AccessDeniedPageProps> = ({ allowedRoles }) => {
  const { user } = useAuth();
  const primaryRole = user?.roles[0] || 'SUPER_ADMIN';

  const getDashboardPath = (role: UserRole) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return '/dashboard/super-admin';
      case 'ADMIN':
      case 'SCHOOL_ADMIN':
        return '/dashboard/admin';
      case 'TEACHER':
        return '/dashboard/teacher';
      case 'STUDENT':
        return '/dashboard/student';
      case 'ACCOUNTANT':
        return '/dashboard/finance';
      default:
        return '/login';
    }
  };

  const homePath = getDashboardPath(primaryRole);

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in-95 duration-200">
      <div className="w-20 h-20 rounded-3xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 flex items-center justify-center mb-6 shadow-sm">
        <ShieldAlert className="w-10 h-10" />
      </div>

      <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800 mb-3">
        <Lock className="w-3.5 h-3.5" />
        <span>HTTP 403 • Access Restricted</span>
      </div>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] dark:text-white tracking-tight">
        Permission Denied
      </h1>

      <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-md">
        Your authenticated account (<span className="font-semibold text-slate-900 dark:text-slate-200">{user?.email}</span>) with role{' '}
        <span className="font-bold text-red-700 dark:text-red-400">{primaryRole.replace('_', ' ')}</span> does not have authorization to view this module.
      </p>

      {allowedRoles && allowedRoles.length > 0 && (
        <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-500 max-w-md">
          <span>This feature is reserved for: </span>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            {allowedRoles.map((r) => r.replace('_', ' ')).join(', ')}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
        <Link
          to={homePath}
          className="inline-flex items-center space-x-2 px-6 py-2.5 bg-[#0B1F3A] hover:bg-[#123B65] text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95"
        >
          <Home className="w-4 h-4" />
          <span>Return to My Dashboard</span>
        </Link>
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go Back</span>
        </button>
      </div>

      <p className="text-[11px] text-slate-400 mt-8">
        Need assistance or elevated permissions? Contact school administration at <span className="font-medium text-slate-500">support@campusconnect.edu</span>
      </p>
    </div>
  );
};

