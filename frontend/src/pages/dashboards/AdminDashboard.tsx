import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { UserRecord } from '../../types';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  Key, 
  Search, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Copy, 
  Check, 
  Building,
  Mail,
  Phone,
  Briefcase
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, activeCampus } = useAuth();
  const [usersList, setUsersList] = useState<UserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  // Account creation modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('TEACHER');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [creationSuccess, setCreationSuccess] = useState<{ email: string; temp_password: string } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Copied password state
  const [copied, setCopied] = useState(false);

  // Reset password modal
  const [resetModalUser, setResetModalUser] = useState<UserRecord | null>(null);
  const [resetTempPassword, setResetTempPassword] = useState<string | null>(null);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const data = await api.getUsers();
      setUsersList(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await api.directCreateUser({
        email: newEmail.trim(),
        full_name: newName.trim(),
        role_name: newRole,
        phone: newPhone.trim() || undefined,
        password: newPassword.trim() || undefined,
        campus_id: activeCampus?.id
      });
      setCreationSuccess({
        email: res.user.email,
        temp_password: res.temp_password
      });
      // Reset form
      setNewEmail('');
      setNewName('');
      setNewPhone('');
      setNewPassword('');
      loadUsers();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create staff account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (targetUser: UserRecord) => {
    try {
      const res = await api.adminResetPassword(targetUser.id);
      setResetTempPassword(res.temp_password);
      setResetModalUser(targetUser);
    } catch (err: any) {
      alert(err.message || 'Failed to reset password.');
    }
  };

  const handleToggleStatus = async (targetUser: UserRecord) => {
    const newStatus = targetUser.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.updateUserStatus(targetUser.id, newStatus);
      loadUsers();
    } catch (err: any) {
      alert(err.message || 'Failed to update user status.');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredUsers = usersList.filter(u => {
    const matchesSearch = u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter ? u.roles.includes(roleFilter) : true;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
              Administrative Control Center
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] dark:text-white mt-1">
            School Administrator Dashboard
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Manage staff accounts (Principals, Teachers, Accountants, HR), security provisioning, and role governance.
          </p>
        </div>

        <button
          onClick={() => {
            setCreateModalOpen(true);
            setCreationSuccess(null);
            setErrorMessage(null);
          }}
          className="px-4 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-xs transition-colors self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Create Staff Account</span>
        </button>
      </div>

      {/* Quick Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Total Accounts</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] dark:text-white mt-2">{usersList.length}</div>
          <div className="text-[11px] text-emerald-600 mt-1 font-medium">● Enterprise Roster</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Faculty Teachers</span>
            <Briefcase className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] dark:text-white mt-2">
            {usersList.filter(u => u.roles.includes('TEACHER')).length}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Academic Instructors</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Leadership</span>
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] dark:text-white mt-2">
            {usersList.filter(u => u.roles.includes('PRINCIPAL') || u.roles.includes('ADMIN') || u.roles.includes('SUPER_ADMIN')).length}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Principals & Admins</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Operations & Finance</span>
            <Building className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-bold text-[#1D2B20] dark:text-white mt-2">
            {usersList.filter(u => u.roles.includes('ACCOUNTANT') || u.roles.includes('HR')).length}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Finance & HR Staff</div>
        </div>
      </div>

      {/* Staff Management Table Section */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-[#E9DDCC] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <Users className="w-4 h-4 text-[#1B4332] dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-[#1D2B20] dark:text-white">Staff & User Directory</h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                placeholder="Search name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white w-full sm:w-56"
              />
            </div>

            {/* Role Filter */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="py-1.5 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
            >
              <option value="">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="PRINCIPAL">PRINCIPAL</option>
              <option value="TEACHER">TEACHER</option>
              <option value="ACCOUNTANT">ACCOUNTANT</option>
              <option value="HR">HR</option>
              <option value="PARENT">PARENT</option>
              <option value="STUDENT">STUDENT</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] dark:bg-slate-800/60 border-b border-[#E9DDCC] dark:border-slate-800 text-gray-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-5 py-3">Full Name & Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-400">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const roleBadge = u.roles[0] || 'USER';
                  return (
                    <tr key={u.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-gray-900 dark:text-white">{u.full_name}</div>
                        <div className="text-[11px] text-gray-500 font-mono">{u.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-gray-200 border border-gray-200 dark:border-slate-700">
                          {roleBadge}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 dark:text-gray-400">
                        {u.phone || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.status === 'ACTIVE' 
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' 
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        {/* Status Toggle */}
                        {u.id !== user?.id && !u.roles.includes('SUPER_ADMIN') && (
                          <button
                            onClick={() => handleToggleStatus(u)}
                            className="px-2 py-1 text-[11px] font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-md border border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800"
                          >
                            {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                        {/* Reset Password */}
                        {!u.roles.includes('SUPER_ADMIN') && (
                          <button
                            onClick={() => handleResetPassword(u)}
                            className="px-2 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 rounded-md border border-blue-200 dark:border-blue-900 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          >
                            Reset Password
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Staff Account Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-[#1A2E22] dark:text-white">Direct Staff Account Provisioning</h3>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
            </div>

            {creationSuccess ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl">
                  <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs mb-1">
                    <CheckCircle className="w-4 h-4" />
                    <span>Account Created Successfully</span>
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    The account is active immediately. Provide the temporary password securely to the staff member:
                  </p>
                  <div className="mt-3 p-3 bg-white dark:bg-slate-800 rounded-xl border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-gray-400 uppercase">Staff Email:</div>
                      <div className="text-xs font-mono font-bold text-gray-900 dark:text-white">{creationSuccess.email}</div>
                      <div className="text-[10px] text-gray-400 uppercase mt-1">Temporary Password:</div>
                      <div className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">{creationSuccess.temp_password}</div>
                    </div>
                    <button
                      onClick={() => copyToClipboard(creationSuccess.temp_password)}
                      className="px-3 py-1.5 bg-[#1B4332] text-white text-xs font-bold rounded-lg flex items-center space-x-1 hover:bg-[#143326]"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-2">
                    * The staff member will be required to change their password on first login.
                  </p>
                </div>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="w-full py-2.5 bg-[#1B4332] text-white text-xs font-bold rounded-xl"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateStaff} className="space-y-3.5">
                {errorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Role to Assign *
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full py-2 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
                  >
                    <option value="PRINCIPAL">PRINCIPAL — School Principal</option>
                    <option value="TEACHER">TEACHER — Classroom Faculty</option>
                    <option value="ACCOUNTANT">ACCOUNTANT — Finance & Accounting</option>
                    <option value="HR">HR — Human Resources Manager</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Full Legal Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Dr. Robert King"
                    className="w-full py-2 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Staff Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="e.g. r.king@campusconnect.edu"
                    className="w-full py-2 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Contact Phone (Optional)
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+1 (555) 012-3456"
                    className="w-full py-2 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-slate-300 mb-1">
                    Temporary Password (Optional — auto-generated if left blank)
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank for secure auto-generation"
                    className="w-full py-2 px-3 text-xs bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#1B4332] text-gray-900 dark:text-white font-mono"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold rounded-xl disabled:opacity-50"
                  >
                    {isSubmitting ? 'Creating Account...' : 'Create Staff Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {resetModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center mb-3">
              <Key className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#1A2E22] dark:text-white">Temporary Password Issued</h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              Password has been reset for <span className="font-semibold">{resetModalUser.email}</span>.
            </p>
            <div className="mt-4 p-3 bg-[#FAF8F5] dark:bg-slate-800 rounded-xl border border-blue-200 dark:border-blue-900 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-gray-400 uppercase">New Temporary Password:</div>
                <div className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">{resetTempPassword}</div>
              </div>
              <button
                onClick={() => copyToClipboard(resetTempPassword || '')}
                className="px-3 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg flex items-center space-x-1"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <button
              onClick={() => {
                setResetModalUser(null);
                setResetTempPassword(null);
              }}
              className="mt-5 w-full py-2.5 bg-gray-900 text-white text-xs font-bold rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;

