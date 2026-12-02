import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { 
  User, 
  Mail, 
  ShieldCheck, 
  Building2, 
  KeyRound, 
  Clock, 
  Smartphone, 
  Calendar, 
  CheckCircle2, 
  Lock,
  Save,
  BadgeCheck,
  AlertCircle
} from 'lucide-react';

export const UserProfilePage: React.FC = () => {
  const { user, activeCampus } = useAuth();
  const { addToast } = useToast();

  const [contactData, setContactData] = useState({
    fullName: user?.full_name || 'Academic Administrator',
    email: user?.email || 'admin@campusconnect.edu',
    phone: '+1 (555) 019-4822',
    address: '742 Evergreen Terrace, Springfield',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    setTimeout(() => {
      setIsUpdatingProfile(false);
      addToast('Profile personal details updated successfully', 'success');
    }, 600);
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordData.currentPassword) {
      addToast('Please enter your current password', 'error');
      return;
    }
    if (passwordData.newPassword.length < 8) {
      addToast('New password must be at least 8 characters long', 'error');
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      addToast('Passwords do not match', 'error');
      return;
    }

    setIsUpdatingPassword(true);
    setTimeout(() => {
      setIsUpdatingPassword(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      addToast('Password updated successfully! Keep your new credentials secure.', 'success');
    }, 800);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-[#0B3D91] to-blue-500 text-white flex items-center justify-center text-3xl font-extrabold shadow-md">
            {user?.full_name ? user.full_name.charAt(0) : 'U'}
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200">
                Active Account
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">Campus: {activeCampus?.name || 'Downtown Campus'}</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {user?.full_name || 'CampusConnect User'}
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center space-x-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>{user?.email}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.roles.map((role) => (
            <span
              key={role}
              className="px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-300 text-xs font-bold uppercase tracking-wider"
            >
              {role.replace('_', ' ')}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Personal Information Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2 mb-4">
              <User className="w-5 h-5 text-blue-600" />
              <span>Personal Information & Contact Details</span>
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Full Legal Name
                  </label>
                  <input
                    type="text"
                    value={contactData.fullName}
                    onChange={(e) => setContactData({ ...contactData, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Email Address (Account Identifier)
                  </label>
                  <input
                    type="email"
                    value={contactData.email}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800/40 text-xs text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Contact Phone Number
                  </label>
                  <input
                    type="text"
                    value={contactData.phone}
                    onChange={(e) => setContactData({ ...contactData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Assigned Campus
                  </label>
                  <input
                    type="text"
                    value={activeCampus?.name || 'Downtown Campus (HQ)'}
                    disabled
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800/40 text-xs text-gray-500 dark:text-gray-400 cursor-not-allowed"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Mailing Address
                  </label>
                  <input
                    type="text"
                    value={contactData.address}
                    onChange={(e) => setContactData({ ...contactData, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="px-5 py-2.5 rounded-xl bg-[#0B3D91] hover:bg-[#102A56] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>{isUpdatingProfile ? 'Saving...' : 'Update Profile'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Change Password Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2 mb-4">
              <KeyRound className="w-5 h-5 text-amber-500" />
              <span>Change Account Password</span>
            </h2>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    placeholder="Min 8 characters"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    placeholder="Repeat new password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-sm"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isUpdatingPassword ? 'Updating Password...' : 'Change Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: Security Status & Session Health */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Security & Session Summary</span>
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                <div className="flex items-center space-x-2">
                  <BadgeCheck className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold text-emerald-900 dark:text-emerald-300">Identity Verified</span>
                </div>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">Active</span>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2 text-xs">
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Active Host Origin:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">{typeof window !== 'undefined' ? window.location.hostname : 'Protected'}</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Authentication Mode:</span>
                  <span className="font-semibold text-gray-900 dark:text-white">Bearer JWT (SHA-256)</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Role Authorization:</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">Authorized</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Campus Affiliation</span>
            </h2>
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 text-xs space-y-1">
              <p className="font-bold text-gray-900 dark:text-white">{activeCampus?.name || 'Downtown Campus'}</p>
              <p className="text-[11px] text-gray-500">Code: {activeCampus?.code || 'CAMPUS-DT'}</p>
              <p className="text-[11px] text-gray-500">City: {activeCampus?.city || 'Springfield'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
