import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { UserRole } from '../../types';
import { 
  Building2, 
  Users, 
  GraduationCap, 
  CreditCard, 
  ShieldCheck, 
  Calendar, 
  FileText, 
  CheckSquare, 
  LogOut, 
  ChevronDown, 
  BookOpen, 
  DollarSign, 
  Clock, 
  Activity, 
  SlidersHorizontal,
  ChevronRight,
  Menu,
  X,
  Search,
  Sun,
  Moon,
  UserPlus,
  Award,
  Package,
  Sparkles,
  MessageSquare,
  BarChart3,
  User
} from 'lucide-react';
import { getNavigationForRole } from '../../config/navigation';
import { GlobalSearchModal } from '../ui/GlobalSearchModal';
import { NotificationCenter } from '../ui/NotificationCenter';
import { ErrorBoundary } from '../common/ErrorBoundary';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, activeCampus, activeCampusId, switchCampus, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [campusDropdownOpen, setCampusDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const campusRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    setProfileDropdownOpen(false);
    navigate('/', { replace: true });
    await logout();
  };

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
      if (campusRef.current && !campusRef.current.contains(event.target as Node)) {
        setCampusDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const primaryRole = user?.roles[0] || 'SUPER_ADMIN';

  // Role Badge Styling
  const roleBadgeColors: Record<UserRole, string> = {
    SUPER_ADMIN: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800',
    ADMIN: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
    SCHOOL_ADMIN: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800',
    TEACHER: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
    STUDENT: 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950 dark:text-teal-300 dark:border-teal-800',
    ACCOUNTANT: 'bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-800',
  };

  // Dynamic centralized navigation categories for the active user role
  const navCategories = getNavigationForRole(primaryRole);

  return (
    <div className="h-screen flex flex-col bg-[#FAF7F0] dark:bg-slate-950 text-[#1D2B20] dark:text-slate-100 overflow-hidden transition-colors duration-200">
      {/* Global Header — First horizontal section at the top of the application */}
      <header className="h-16 flex-shrink-0 bg-white dark:bg-slate-900 border-b border-[#E9DDCC] dark:border-slate-800 z-30 px-4 lg:px-8 flex items-center justify-between shadow-xs transition-colors">
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 rounded-lg border border-[#E9DDCC] dark:border-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link to="/" className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-0.5 flex items-center justify-center shadow-xs">
              <img src="/campusconnect_logo.png" alt="CampusConnect Logo" className="w-9 h-9 object-contain rounded-lg" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-[#0B1F3A] dark:text-white">CampusConnect</span>
              <span className="hidden sm:inline text-xs font-semibold uppercase tracking-wider text-blue-800 dark:text-blue-400 ml-2 px-2 py-0.5 bg-blue-50 dark:bg-blue-950/60 rounded border border-blue-200 dark:border-blue-800">
                School ERP
              </span>
            </div>
          </Link>
        </div>

        {/* Quick Global Search Trigger Button */}
        <div className="hidden md:flex items-center">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2.5 px-3.5 py-1.5 text-xs text-slate-500 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors w-64 justify-between"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>Search modules, campuses...</span>
            </div>
            <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded text-slate-500">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Section: Campus Switcher, Notifications, Theme Toggle & User Profile */}
        <div className="flex items-center space-x-2 sm:space-x-4">
          {/* Campus Switcher Dropdown */}
          {user?.campuses && user.campuses.length > 0 && (
            <div className="relative" ref={campusRef}>
              <button
                onClick={() => setCampusDropdownOpen(!campusDropdownOpen)}
                className="flex items-center space-x-2 px-3 py-1.5 bg-[#F6F2E9] dark:bg-slate-800 hover:bg-[#EFE9DD] dark:hover:bg-slate-700 border border-[#E4D8C5] dark:border-slate-700 rounded-lg text-xs font-medium transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-400" />
                <span className="font-semibold text-gray-900 dark:text-white max-w-[110px] sm:max-w-[180px] truncate">
                  {activeCampus?.name || 'Select Campus'}
                </span>
                <ChevronDown className="w-3 h-3 text-gray-500" />
              </button>

              {campusDropdownOpen && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-[#E9DDCC] dark:border-slate-800 rounded-xl shadow-lg py-1.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    Switch Campus Context
                  </div>
                  {user.campuses.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        switchCampus(c.id);
                        setCampusDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-[#FAF7F0] dark:hover:bg-slate-800 ${
                        c.id === activeCampusId ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-300 font-semibold' : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <div>
                        <div className="font-medium">{c.name}</div>
                        <div className="text-[10px] text-gray-500">{c.city} • {c.code}</div>
                      </div>
                      {c.id === activeCampusId && (
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notification Center */}
          <NotificationCenter />

          {/* Theme Switcher Toggle */}
          <button
            onClick={toggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>

          {/* Role Badge */}
          <span className={`hidden sm:inline px-2.5 py-1 rounded-full text-xs font-semibold border ${roleBadgeColors[primaryRole] || 'bg-gray-100'}`}>
            {primaryRole.replace('_', ' ')}
          </span>

          {/* User Profile Dropdown (Preserves demo persona switching without the top announcement bar) */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center space-x-2 pl-2 border-l border-gray-200 dark:border-slate-800 hover:opacity-80 transition-opacity"
              aria-label="User profile and role switcher"
            >
              <div className="w-8 h-8 rounded-full bg-[#1D2B20] dark:bg-emerald-700 text-white flex items-center justify-center text-xs font-semibold shadow-xs">
                {user?.full_name ? user.full_name.charAt(0) : 'U'}
              </div>
              <div className="hidden lg:block text-left">
                <div className="text-xs font-bold leading-tight text-gray-900 dark:text-white">{user?.full_name}</div>
                <div className="text-[10px] text-gray-500 truncate max-w-[120px]">{user?.email}</div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden lg:block" />
            </button>

            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-[#E9DDCC] dark:border-slate-800 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-4 py-2 border-b border-gray-100 dark:border-slate-800">
                  <p className="text-xs font-bold text-gray-900 dark:text-white">{user?.full_name}</p>
                  <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleBadgeColors[primaryRole]}`}>
                    {primaryRole.replace('_', ' ')}
                  </span>
                </div>

                {/* Profile Navigation */}
                <div className="px-2 py-1.5 border-b border-gray-100 dark:border-slate-800">
                  <Link
                    to="/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 flex items-center space-x-2 transition-colors"
                  >
                    <User className="w-4 h-4 text-[#1B4332] dark:text-emerald-400" />
                    <span>My Profile</span>
                  </Link>
                </div>

                {/* Logout Option */}
                <div className="pt-1 px-2">
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center space-x-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Main Viewport Container below Global Header */}
      <div className="flex-1 flex overflow-hidden min-h-0 relative">
        {/* Mobile Backdrop Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 top-16 bg-black/40 z-30 lg:hidden backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Fixed / Stationary Sidebar Navigation */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 lg:z-auto w-64 flex-shrink-0 bg-white dark:bg-slate-900 border-r border-[#E9DDCC] dark:border-slate-800 flex flex-col justify-between transform transition-transform duration-200 ease-in-out lg:translate-x-0 ${
            mobileMenuOpen ? 'translate-x-0 top-16 bottom-0' : '-translate-x-full lg:translate-x-0'
          } h-[calc(100vh-4rem)] lg:h-full`}
        >
          {/* Independently Scrollable Navigation Items (Begins cleanly at top) */}
          <div className="flex-1 overflow-y-auto min-h-0 p-3 pt-4 space-y-4">
            {navCategories.map((category) => (
              <div key={category.title} className="space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {category.title}
                </div>
                {category.items.map((item) => {
                  const Icon = item.icon;
                  const isExactPath = location.pathname === item.path;
                  const isHashMatch = item.path.includes('#') && (location.pathname + location.hash === item.path);
                  const isActive = isExactPath || isHashMatch;

                  return (
                    <Link
                      key={item.id}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-blue-50 text-blue-900 font-semibold border-l-4 border-blue-600 shadow-xs dark:bg-blue-950/70 dark:text-blue-200 dark:border-blue-400'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-[#FAF7F0] dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}`} />
                        <span className="truncate">{item.name}</span>
                      </div>
                      {item.badge ? (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                          isActive
                            ? 'bg-blue-200 text-blue-900'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {item.badge}
                        </span>
                      ) : (
                        <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'opacity-100 text-blue-600 dark:text-blue-400' : 'opacity-40'}`} />
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Campus Footprint Info — Pinned at bottom of sidebar */}
          <div className="flex-shrink-0 p-4 border-t border-[#E9DDCC] dark:border-slate-800 bg-[#FAF7F0] dark:bg-slate-800/60 m-3 rounded-2xl">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-400">Active Campus</span>
            </div>
            <p className="text-xs font-semibold text-gray-800 dark:text-white mt-1 truncate">
              {activeCampus?.name || 'Downtown Campus'}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400">
              Code: {activeCampus?.code || 'CAMPUS-DT'} • {activeCampus?.timezone || 'UTC Time'}
            </p>
          </div>
        </aside>

        {/* Independently Scrollable Main Content Area without Breadcrumbs */}
        <main className="flex-1 overflow-y-auto min-h-0 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            <ErrorBoundary key={location.pathname}>
              {children}
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
};
