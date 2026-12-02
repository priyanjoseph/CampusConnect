import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { 
  ShieldAlert, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  ShieldCheck, 
  Building2,
  Sun,
  Moon,
  X
} from 'lucide-react';

export const AdminLoginPage: React.FC = () => {
  const { adminLogin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both your administrative email address and password.');
      return;
    }

    setIsLoading(true);

    try {
      await adminLogin(email.trim(), password, rememberMe);
      const lower = email.toLowerCase();
      if (lower.includes('principal')) {
        navigate('/dashboard/school-admin');
      } else {
        navigate('/dashboard/super-admin');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Administrative authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F4] dark:bg-slate-950 flex flex-col justify-between items-center px-4 py-8 sm:py-12 transition-colors duration-200">
      {/* Top bar with theme toggle */}
      <div className="w-full max-w-[480px] flex justify-between items-center px-2">
        <Link
          to="/"
          className="text-xs font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline flex items-center space-x-1"
        >
          <span>← Public Website</span>
        </Link>
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="p-2 rounded-xl text-[#5D6B62] dark:text-slate-400 hover:bg-[#F2ECE1] dark:hover:bg-slate-900 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#2D3E33]" />}
        </button>
      </div>

      {/* Main Admin Authentication Card */}
      <div className="w-full max-w-[480px] bg-white dark:bg-slate-900 rounded-[28px] border border-[#EFE8DC] dark:border-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] p-7 sm:p-9 transition-all">
        {/* Brand Header */}
        <div className="flex items-center space-x-3.5 mb-6">
          <div className="w-13 h-13 bg-white dark:bg-slate-800 border border-[#EFE8DC] dark:border-slate-700 shadow-xs rounded-2xl flex items-center justify-center p-1.5 shrink-0">
            <img 
              src="/campusconnect_logo.png" 
              alt="CampusConnect Logo" 
              className="w-10 h-10 object-contain rounded-lg" 
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold tracking-tight text-[#1A2E22] dark:text-white">
                CampusConnect
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300 rounded-md tracking-wider uppercase border border-purple-200 dark:border-purple-800">
                ADMIN
              </span>
            </div>
            <p className="text-xs text-[#5D6B62] dark:text-slate-400 font-medium mt-0.5">
              Authorized Administration & Governance
            </p>
          </div>
        </div>

        {/* Security Notice Banner */}
        <div className="mb-6 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl text-xs text-amber-900 dark:text-amber-300 flex items-start space-x-2.5">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold">Restricted Gateway:</span> This portal is strictly for authorized School Principals and Campus Administrators. Non-admin roles must use the public portal.
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-300 text-xs rounded-2xl flex items-start space-x-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
          </div>
        )}

        {/* Admin Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D3E33] dark:text-slate-300 mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#7A8A7F] dark:text-slate-500">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@school.edu"
                required
                disabled={isLoading}
                className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F5] dark:bg-slate-800/60 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4332] dark:focus:ring-emerald-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#2D3E33] dark:text-slate-300">
                Security Password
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

          <div className="flex items-center pt-1">
            <label className="flex items-center space-x-2 text-xs text-[#5D6B62] dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-[#1B4332] rounded border-gray-300 focus:ring-[#1B4332] dark:bg-slate-800 dark:border-slate-700"
              />
              <span>Remember this trusted device</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-[#1B4332] hover:bg-[#143326] active:bg-[#0E251B] text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-2 shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Verifying Authority...</span>
              </div>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Sign In to Admin Portal</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Public Portals Link */}
        <div className="mt-6 pt-5 border-t border-[#EFE8DC] dark:border-slate-800 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Looking for standard access?{' '}
            <Link to="/login" className="font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline">
              Parent & Staff Portal →
            </Link>
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full max-w-[480px] mt-6 px-2 flex flex-col sm:flex-row items-center justify-between text-xs text-[#5D6B62] dark:text-slate-400 gap-2">
        <Link to="/" className="hover:text-[#1B4332] dark:hover:text-emerald-400 font-semibold transition-colors">
          CampusConnect Platform
        </Link>
        <span>© 2026 CampusConnect. Enterprise Security.</span>
      </footer>

      {/* Forgot Password Dialog */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl relative">
            <button
              onClick={() => setForgotPasswordOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-base font-bold text-[#1A2E22] dark:text-white">Admin Credential Recovery</h3>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">
              Administrative credentials can only be reset by your School Board Super Administrator or through enterprise server console provisioning.
            </p>
            <button
              onClick={() => setForgotPasswordOpen(false)}
              className="mt-4 w-full py-2 bg-[#1B4332] text-white text-xs font-bold rounded-xl"
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminLoginPage;

