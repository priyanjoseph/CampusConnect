import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

export const ChangePasswordPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.changePassword(currentPassword, newPassword, confirmPassword);
      // Update tokens
      localStorage.setItem('campusconnect_access_token', res.access_token);
      localStorage.setItem('campusconnect_refresh_token', res.refresh_token);
      localStorage.setItem('nuvox_access_token', res.access_token);
      localStorage.setItem('nuvox_refresh_token', res.refresh_token);

      setSuccessMessage('Password changed successfully! Redirecting to your dashboard...');

      setTimeout(() => {
        const roles = res.user.roles || [];
        const primary = roles[0] || '';
        switch (primary) {
          case 'SUPER_ADMIN':
            navigate('/dashboard/super-admin');
            break;
          case 'ADMIN':
          case 'SCHOOL_ADMIN':
            navigate('/dashboard/admin');
            break;
          case 'TEACHER':
            navigate('/dashboard/teacher');
            break;
          case 'STUDENT':
            navigate('/dashboard/student');
            break;
          case 'ACCOUNTANT':
            navigate('/dashboard/finance');
            break;
          default:
            navigate('/');
        }
      }, 1200);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to change password. Please check your current password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F4] dark:bg-slate-950 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-7 sm:p-9 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400 flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#1A2E22] dark:text-white">Security Update Required</h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 leading-relaxed">
            Your account was provisioned with a temporary password or requires an update before accessing the dashboard.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
              Current Temporary Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter temporary password"
              className="w-full py-2.5 px-3.5 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
              New Password (Min. 8 characters)
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full py-2.5 px-3.5 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
              Confirm New Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full py-2.5 px-3.5 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-[#1B4332] dark:text-emerald-400 hover:underline flex items-center space-x-1"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPassword ? 'Hide passwords' : 'Show passwords'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-2 shadow-xs transition-colors disabled:opacity-60"
          >
            {isLoading ? <span>Updating Password...</span> : (
              <>
                <span>Set Password & Proceed</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordPage;

