import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { 
  Building2, 
  ShieldCheck, 
  Bell, 
  Globe, 
  Save, 
  Lock, 
  CheckCircle2, 
  SlidersHorizontal,
  Mail,
  Smartphone,
  Sparkles
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, activeCampus } = useAuth();
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'general' | 'localization' | 'security' | 'notifications'>('general');

  // Form states
  const [generalSettings, setGeneralSettings] = useState({
    institutionName: 'CampusConnect Smart Academy',
    institutionCode: 'CC-HQ-2026',
    contactEmail: 'admin@campusconnect.edu',
    contactPhone: '+1 (555) 019-2831',
    address: '742 Evergreen Terrace, Academic District',
    motto: 'Connecting Schools. Empowering Education.',
    currentAcademicYear: 'AY 2026-2027',
  });

  const [localizationSettings, setLocalizationSettings] = useState({
    timezone: 'America/New_York (UTC-5)',
    currency: 'USD ($)',
    dateFormat: 'YYYY-MM-DD',
    language: 'English (US)',
    fiscalYearStart: 'August 1',
  });

  const [securitySettings, setSecuritySettings] = useState({
    mfaRequiredForStaff: true,
    sessionTimeoutMinutes: 60,
    passwordExpirationDays: 90,
    minPasswordLength: 8,
    auditRetentionMonths: 24,
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailAlertsEnabled: true,
    smsParentBroadcasts: true,
    dailyDigestAdmin: true,
    instantFeeReceipts: true,
    academicWarningAlerts: true,
  });

  const [isSaving, setIsSaving] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      addToast('System configuration settings saved successfully!', 'success');
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              System Administration
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Campus: {activeCampus?.name || 'Downtown Campus'}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mt-1 flex items-center space-x-2">
            <SlidersHorizontal className="w-6 h-6 text-[#0B3D91] dark:text-blue-400" />
            <span>Institution & System Settings</span>
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Configure global institutional policies, security protocols, regional preferences, and notification channels.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-5 py-2.5 bg-[#0B3D91] hover:bg-[#102A56] dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-sm transition-all disabled:opacity-50 self-start sm:self-auto"
        >
          {isSaving ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>{isSaving ? 'Saving Changes...' : 'Save Configuration'}</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 space-x-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'general'
              ? 'bg-[#0B3D91] text-white shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>General Info</span>
        </button>

        <button
          onClick={() => setActiveTab('localization')}
          className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'localization'
              ? 'bg-[#0B3D91] text-white shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Localization & Regional</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'security'
              ? 'bg-[#0B3D91] text-white shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Security & Access</span>
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all ${
            activeTab === 'notifications'
              ? 'bg-[#0B3D91] text-white shadow-xs'
              : 'text-gray-600 dark:text-gray-400 hover:bg-white dark:hover:bg-slate-800'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Notifications</span>
        </button>
      </div>

      {/* Tab Panels */}
      <form onSubmit={handleSave}>
        {/* Tab 1: General Info */}
        {activeTab === 'general' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-6">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <Building2 className="w-5 h-5 text-blue-600" />
              <span>Campus Identity & Basic Profile</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Institution Name
                </label>
                <input
                  type="text"
                  value={generalSettings.institutionName}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, institutionName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Institution Code
                </label>
                <input
                  type="text"
                  value={generalSettings.institutionCode}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, institutionCode: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  value={generalSettings.contactEmail}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Primary Phone Number
                </label>
                <input
                  type="text"
                  value={generalSettings.contactPhone}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, contactPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Campus Address
                </label>
                <input
                  type="text"
                  value={generalSettings.address}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Brand Tagline & Mission
                </label>
                <input
                  type="text"
                  value={generalSettings.motto}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, motto: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Localization */}
        {activeTab === 'localization' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-6">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <Globe className="w-5 h-5 text-blue-600" />
              <span>Regional & Formatting Standards</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Operational Timezone
                </label>
                <select
                  value={localizationSettings.timezone}
                  onChange={(e) => setLocalizationSettings({ ...localizationSettings, timezone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                >
                  <option value="America/New_York (UTC-5)">America/New_York (UTC-5)</option>
                  <option value="America/Chicago (UTC-6)">America/Chicago (UTC-6)</option>
                  <option value="America/Los_Angeles (UTC-8)">America/Los_Angeles (UTC-8)</option>
                  <option value="Europe/London (UTC+0)">Europe/London (UTC+0)</option>
                  <option value="Asia/Kolkata (UTC+5:30)">Asia/Kolkata (UTC+5:30)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Billing Currency
                </label>
                <select
                  value={localizationSettings.currency}
                  onChange={(e) => setLocalizationSettings({ ...localizationSettings, currency: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                >
                  <option value="USD ($)">USD ($)</option>
                  <option value="GBP (£)">GBP (£)</option>
                  <option value="EUR (€)">EUR (€)</option>
                  <option value="INR (₹)">INR (₹)</option>
                  <option value="CAD ($)">CAD ($)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Default Date Format
                </label>
                <select
                  value={localizationSettings.dateFormat}
                  onChange={(e) => setLocalizationSettings({ ...localizationSettings, dateFormat: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601)</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY (Standard UK/Commonwealth)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (US Standard)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Primary Application Language
                </label>
                <select
                  value={localizationSettings.language}
                  onChange={(e) => setLocalizationSettings({ ...localizationSettings, language: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-gray-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91]"
                >
                  <option value="English (US)">English (US)</option>
                  <option value="English (UK)">English (UK)</option>
                  <option value="Spanish (Español)">Spanish (Español)</option>
                  <option value="French (Français)">French (Français)</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Security & Access */}
        {activeTab === 'security' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-6">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>Authentication & Security Policies</span>
            </h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                <div>
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white">Require Multi-Factor Authentication (MFA)</h3>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Enforce 2FA verification for all Faculty, Administrators and Finance personnel.</p>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.mfaRequiredForStaff}
                  onChange={(e) => setSecuritySettings({ ...securitySettings, mfaRequiredForStaff: e.target.checked })}
                  className="w-4 h-4 text-[#0B3D91] rounded focus:ring-[#0B3D91]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <label className="block text-xs font-bold text-gray-900 dark:text-white mb-1">Session Inactivity Timeout</label>
                  <p className="text-[10px] text-gray-500 mb-2">Auto-logout duration after idle period.</p>
                  <select
                    value={securitySettings.sessionTimeoutMinutes}
                    onChange={(e) => setSecuritySettings({ ...securitySettings, sessionTimeoutMinutes: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-gray-900 dark:text-white"
                  >
                    <option value={15}>15 Minutes</option>
                    <option value={30}>30 Minutes</option>
                    <option value={60}>60 Minutes</option>
                    <option value={120}>2 Hours</option>
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <label className="block text-xs font-bold text-gray-900 dark:text-white mb-1">Minimum Password Length</label>
                  <p className="text-[10px] text-gray-500 mb-2">Complexity requirement for user credentials.</p>
                  <select
                    value={securitySettings.minPasswordLength}
                    onChange={(e) => setSecuritySettings({ ...securitySettings, minPasswordLength: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-gray-900 dark:text-white"
                  >
                    <option value={8}>8 Characters</option>
                    <option value={10}>10 Characters</option>
                    <option value={12}>12 Characters (Recommended)</option>
                  </select>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
                  <label className="block text-xs font-bold text-gray-900 dark:text-white mb-1">Audit Log Retention</label>
                  <p className="text-[10px] text-gray-500 mb-2">Immutable retention for compliance & security.</p>
                  <select
                    value={securitySettings.auditRetentionMonths}
                    onChange={(e) => setSecuritySettings({ ...securitySettings, auditRetentionMonths: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-gray-900 dark:text-white"
                  >
                    <option value={12}>12 Months</option>
                    <option value={24}>24 Months</option>
                    <option value={36}>36 Months</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Notifications */}
        {activeTab === 'notifications' && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-6">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center space-x-2">
              <Bell className="w-5 h-5 text-amber-500" />
              <span>Automated Alerts & Dispatch Gateways</span>
            </h2>

            <div className="space-y-3">
              {[
                {
                  key: 'emailAlertsEnabled',
                  title: 'Email Notification Engine',
                  desc: 'Send automated transactional emails for attendance absences, grades, and receipts.',
                  val: notificationSettings.emailAlertsEnabled,
                },
                {
                  key: 'smsParentBroadcasts',
                  title: 'Emergency SMS Broadcasts',
                  desc: 'Deliver urgent announcements and bus tracking notifications directly to parents via SMS.',
                  val: notificationSettings.smsParentBroadcasts,
                },
                {
                  key: 'dailyDigestAdmin',
                  title: 'Daily Executive Digest',
                  desc: 'Deliver an automated 8:00 AM summary of fee collections, admissions, and faculty absences.',
                  val: notificationSettings.dailyDigestAdmin,
                },
                {
                  key: 'instantFeeReceipts',
                  title: 'Instant Digital Fee Receipts',
                  desc: 'Immediately dispatch PDF receipts to parents upon invoice reconciliation.',
                  val: notificationSettings.instantFeeReceipts,
                },
                {
                  key: 'academicWarningAlerts',
                  title: 'AI Academic Early Warning Alerts',
                  desc: 'Notify homeroom teachers when a student exhibits attendance or assessment drops.',
                  val: notificationSettings.academicWarningAlerts,
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700"
                >
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 dark:text-white">{item.title}</h3>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.val}
                    onChange={(e) =>
                      setNotificationSettings({
                        ...notificationSettings,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-[#0B3D91] rounded focus:ring-[#0B3D91]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};

