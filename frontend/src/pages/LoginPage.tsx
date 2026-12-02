import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  CheckCircle, 
  AlertCircle, 
  Info,
  Globe,
  Sun,
  Moon,
  X,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated, user, isLoading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // If already authenticated, redirect to respective dashboard
  React.useEffect(() => {
    if (!authLoading && isAuthenticated && user) {
      redirectByRole(user);
    }
  }, [authLoading, isAuthenticated, user]);

  // Sign In state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Modals & alerts
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [oauthModal, setOauthModal] = useState<{ isOpen: boolean; provider: 'Google' | 'Facebook' | null }>({
    isOpen: false,
    provider: null
  });

  // Language state
  const [selectedLanguage, setSelectedLanguage] = useState('English');

  // Helper: role-based navigation after successful auth
  const redirectByRole = (userProfile: any) => {
    // If first-time login or password change forced
    if (userProfile.must_change_password) {
      navigate('/change-password');
      return;
    }

    const userRoles: string[] = userProfile.roles || [];
    const primaryRole = userRoles.length > 0 ? userRoles[0] : '';
    switch (primaryRole) {
      case 'SUPER_ADMIN':
        navigate('/dashboard/super-admin');
        return;
      case 'ADMIN':
      case 'SCHOOL_ADMIN':
        navigate('/dashboard/admin');
        return;
      case 'TEACHER':
        navigate('/dashboard/teacher');
        return;
      case 'STUDENT':
        navigate('/dashboard/student');
        return;
      case 'ACCOUNTANT':
        navigate('/dashboard/finance');
        return;
      default:
        navigate('/dashboard/admin');
        return;
    }
  };

  // Sign In Handler
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);

    try {
      const authData = await login(email.trim(), password, rememberMe);
      redirectByRole(authData.user);
    } catch (err: any) {
      const msg = err.message || '';
      if (
        msg.includes('502') || 
        msg.includes('503') || 
        msg.includes('504') || 
        msg.includes('Failed to fetch') || 
        msg.includes('NetworkError') || 
        msg.includes('ECONNREFUSED') ||
        msg.toLowerCase().includes('unable to connect')
      ) {
        setErrorMessage('Unable to connect to the school server. Please verify the backend is running and try again.');
      } else {
        setErrorMessage(msg || 'Invalid email or password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Quick login helper for development / testing
  const handleQuickFill = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

  // OAuth Providers Click Handler
  const handleOAuthClick = async (provider: 'Google' | 'Facebook') => {
    setErrorMessage(null);
    try {
      const status = await api.getOAuthStatus();
      if (provider === 'Google') {
        if (status.google_configured && status.google_client_id) {
          window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${status.google_client_id}&redirect_uri=${encodeURIComponent(window.location.origin + '/auth/google/callback')}&response_type=code&scope=openid%20email%20profile`;
          return;
        }
      } else if (provider === 'Facebook') {
        if (status.facebook_configured) {
          return;
        }
      }
      setOauthModal({ isOpen: true, provider });
    } catch (err: any) {
      setOauthModal({ isOpen: true, provider });
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F4] dark:bg-slate-950 flex flex-col justify-between items-center px-4 py-8 sm:py-12 transition-colors duration-200">
      {/* Top bar with Theme Toggle */}
      <div className="w-full max-w-[480px] flex justify-end items-center px-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle visual theme"
          className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 text-[#5D6B62] dark:text-slate-400 hover:text-[#1B4332] dark:hover:text-white transition-all shadow-xs"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-[480px] bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-7 sm:p-9 shadow-sm my-auto">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center space-x-2.5 mb-3 group">
            <div className="w-10 h-10 rounded-2xl bg-[#1B4332] flex items-center justify-center text-white font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
              C
            </div>
            <div className="text-left">
              <span className="text-base font-bold text-[#1A2E22] dark:text-white tracking-tight block">
                CampusConnect
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#7A8A7F] dark:text-slate-400 font-semibold block">
                Enterprise School ERP
              </span>
            </div>
          </Link>

          <h1 className="text-xl font-bold text-[#1A2E22] dark:text-white mt-2">
            Sign In to Your Account
          </h1>
          <p className="text-xs text-[#5D6B62] dark:text-slate-400 mt-1">
            One unified portal for administrators, faculty, staff, parents, and students
          </p>
        </div>

        {/* Alert Notifications */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-300 text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {successMessage && (
          <div className="mb-5 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed">{successMessage}</div>
          </div>
        )}

        {/* Sign In Form */}
        <form onSubmit={handleSignIn} className="space-y-4">
          {/* Email Address Field */}
          <div>
            <label className="block text-xs font-semibold text-[#2D3E33] dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7A8A7F] dark:text-slate-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@school.edu"
                required
                disabled={isLoading}
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F5] dark:bg-slate-800/60 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332] dark:focus:ring-emerald-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          {/* Password Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#2D3E33] dark:text-slate-300">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(true)}
                className="text-[11px] font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7A8A7F] dark:text-slate-500">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                disabled={isLoading}
                className="w-full pl-10 pr-10 py-2.5 bg-[#FAF8F5] dark:bg-slate-800/60 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332] dark:focus:ring-emerald-500 focus:border-transparent transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#7A8A7F] dark:text-slate-500 hover:text-gray-700 dark:hover:text-slate-300"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me Checkbox */}
          <div className="flex items-center pt-1">
            <label className="flex items-center space-x-2 text-xs text-[#5D6B62] dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-[#1B4332] rounded border-gray-300 focus:ring-[#1B4332] dark:bg-slate-800 dark:border-slate-700"
              />
              <span>Remember this device</span>
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#1B4332] hover:bg-[#143326] active:bg-[#0E251B] text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-2 shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Authenticating...</span>
              </div>
            ) : (
              <>
                <span>Sign In to Portal</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Login Fillers (Compact dev helper) */}
        <div className="mt-5 pt-4 border-t border-[#EFE8DC] dark:border-slate-800">
          <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">
            Quick Fill Demo Accounts:
          </p>
          <div className="flex flex-wrap gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={() => handleQuickFill('superadmin@campusconnect.edu', 'Admin123!')}
              className="px-2 py-1 rounded-md bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800 hover:bg-purple-100 transition-colors"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('admin@campusconnect.edu', 'Admin123!')}
              className="px-2 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800 hover:bg-blue-100 transition-colors"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('teacher@campusconnect.edu', 'Teacher123!')}
              className="px-2 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition-colors"
            >
              Teacher
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('student@campusconnect.edu', 'Student123!')}
              className="px-2 py-1 rounded-md bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800 hover:bg-teal-100 transition-colors"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('accountant@campusconnect.edu', 'Finance123!')}
              className="px-2 py-1 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800 hover:bg-cyan-100 transition-colors"
            >
              Accounts
            </button>
          </div>
        </div>

        {/* Divider */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#EFE8DC] dark:border-slate-800"></div>
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-white dark:bg-slate-900 text-[#7A8A7F] dark:text-slate-500 font-medium text-[11px]">
              Or continue with
            </span>
          </div>
        </div>

        {/* Social Authentication: Google & Facebook */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOAuthClick('Google')}
            className="w-full py-2.5 px-3 bg-white dark:bg-slate-800 hover:bg-[#FAF8F5] dark:hover:bg-slate-750 border border-[#E5DDD0] dark:border-slate-700 rounded-xl flex items-center justify-center space-x-2.5 text-xs font-semibold text-[#2D3E33] dark:text-slate-200 shadow-xs hover:shadow-sm transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => handleOAuthClick('Facebook')}
            className="w-full py-2.5 px-3 bg-white dark:bg-slate-800 hover:bg-[#FAF8F5] dark:hover:bg-slate-750 border border-[#E5DDD0] dark:border-slate-700 rounded-xl flex items-center justify-center space-x-2.5 text-xs font-semibold text-[#2D3E33] dark:text-slate-200 shadow-xs hover:shadow-sm transition-all"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="#1877F2">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>Facebook</span>
          </button>
        </div>
      </div>

      {/* Card Footer */}
      <footer className="w-full max-w-[480px] mt-6 px-2 flex flex-col sm:flex-row items-center justify-between text-xs text-[#5D6B62] dark:text-slate-400 gap-3">
        <Link
          to="/"
          className="hover:text-[#1B4332] dark:hover:text-emerald-400 font-semibold transition-colors flex items-center space-x-1"
        >
          <span>← Back to Website</span>
        </Link>

        <div className="flex items-center space-x-3 text-[11px]">
          <div className="flex items-center space-x-1">
            <Globe className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="bg-transparent text-[#5D6B62] dark:text-slate-400 font-medium focus:outline-none cursor-pointer"
            >
              <option value="English">English</option>
              <option value="Spanish">Español</option>
              <option value="French">Français</option>
              <option value="Arabic">العربية</option>
            </select>
          </div>
          <span className="text-gray-300 dark:text-slate-700">•</span>
          <span>© 2026 CampusConnect</span>
        </div>
      </footer>

      {/* Forgot Password Modal */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative">
            <button
              onClick={() => setForgotPasswordOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400 flex items-center justify-center mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#1A2E22] dark:text-white">Enterprise Password Recovery</h3>
            <p className="text-xs text-[#5D6B62] dark:text-slate-400 mt-2 leading-relaxed">
              For campus security compliance, credential resets must be initiated by authorized school administrators or campus IT staff.
            </p>
            <div className="mt-4 p-3 bg-[#FAF8F5] dark:bg-slate-800 rounded-2xl border border-[#EFE8DC] dark:border-slate-700 text-xs text-gray-700 dark:text-gray-300 space-y-1">
              <p className="font-semibold text-[#1B4332] dark:text-emerald-400">Campus IT Helpdesk:</p>
              <p>Email: <span className="font-mono text-[11px]">support@campusconnect.edu</span></p>
              <p>Hours: Mon–Fri, 8:00 AM – 5:00 PM EST</p>
            </div>
            <button
              onClick={() => setForgotPasswordOpen(false)}
              className="mt-5 w-full py-2.5 bg-[#1B4332] text-white text-xs font-bold rounded-xl hover:bg-[#143326] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* OAuth Integration Modal */}
      {oauthModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl relative">
            <button
              onClick={() => setOauthModal({ isOpen: false, provider: null })}
              className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400 flex items-center justify-center mb-3">
              <Info className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-[#1A2E22] dark:text-white">
              {oauthModal.provider} Authentication Setup
            </h3>
            <p className="text-xs text-[#5D6B62] dark:text-slate-400 mt-2 leading-relaxed">
              {oauthModal.provider} Single Sign-On (SSO) requires active API credentials in your server environment:
            </p>
            <div className="mt-3 p-3 bg-[#FAF8F5] dark:bg-slate-800 rounded-2xl border border-[#EFE8DC] dark:border-slate-700 text-xs font-mono text-gray-700 dark:text-gray-300 space-y-1">
              {oauthModal.provider === 'Google' ? (
                <>
                  <p>GOOGLE_CLIENT_ID=&lt;your_client_id&gt;</p>
                  <p>GOOGLE_CLIENT_SECRET=&lt;your_secret&gt;</p>
                </>
              ) : (
                <>
                  <p>FACEBOOK_APP_ID=&lt;your_app_id&gt;</p>
                  <p>FACEBOOK_APP_SECRET=&lt;your_secret&gt;</p>
                </>
              )}
            </div>
            <p className="text-[11px] text-gray-500 dark:text-slate-500 mt-2">
              To sign in immediately without external OAuth, use your standard email and password credentials above.
            </p>
            <button
              onClick={() => setOauthModal({ isOpen: false, provider: null })}
              className="mt-5 w-full py-2.5 bg-[#1B4332] text-white text-xs font-bold rounded-xl hover:bg-[#143326] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
