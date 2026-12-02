import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../components/ui/Toast';
import { 
  Sun, 
  Moon, 
  ArrowRight, 
  CheckCircle2, 
  GraduationCap, 
  Clock, 
  Award, 
  CreditCard, 
  Users, 
  MessageSquare, 
  Building2, 
  Sparkles, 
  ShieldCheck, 
  ChevronRight, 
  Send,
  BookOpen,
  CalendarCheck,
  BarChart3,
  Lock,
  Phone,
  Mail,
  MapPin,
  Check,
  Star,
  Menu,
  X,
  LogOut,
  LayoutDashboard
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { isAuthenticated, user, logout, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { success: toastSuccess, error: toastError } = useToast();
  const navigate = useNavigate();

  // Mobile navigation drawer toggle
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Contact Inquiry Form State
  const [inquiry, setInquiry] = useState({
    name: '',
    schoolName: '',
    email: '',
    phone: '',
    message: '',
  });
  const [inquirySent, setInquirySent] = useState(false);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiry.name || !inquiry.email || !inquiry.schoolName) {
      toastError('Missing Details', 'Please provide your name, school name, and email address.');
      return;
    }
    setInquirySent(true);
    toastSuccess('Inquiry Received', 'Thank you! Our academic partnerships team will reach out within 24 hours.');
    setInquiry({ name: '', schoolName: '', email: '', phone: '', message: '' });
  };

  const getDashboardPath = () => {
    if (!user || !user.roles || user.roles.length === 0) return '/login';
    const role = user.roles[0];
    switch (role) {
      case 'SUPER_ADMIN': return '/dashboard/super-admin';
      case 'ADMIN':
      case 'SCHOOL_ADMIN': return '/dashboard/admin';
      case 'TEACHER': return '/dashboard/teacher';
      case 'STUDENT': return '/dashboard/student';
      case 'ACCOUNTANT': return '/dashboard/finance';
      default: return '/dashboard/admin';
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toastSuccess('Signed Out', 'You have been successfully logged out.');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const features = [
    {
      title: 'Student 360° Repository',
      description: 'Comprehensive demographic data, academic tracking, medical profiles, and document archiving.',
      icon: GraduationCap,
      color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
    },
    {
      title: 'Smart Attendance & Timetable',
      description: 'Automated daily attendance registers, biometric sync, and conflict-free classroom scheduling.',
      icon: CalendarCheck,
      color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
    },
    {
      title: 'Academics & Examination Grading',
      description: 'Curriculum syllabus mapping, lesson planning, report cards, and automated GPA calculations.',
      icon: Award,
      color: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400'
    },
    {
      title: 'Fee Ledger & Online Billing',
      description: 'Custom fee structures, digital invoicing, real-time collection dashboards, and reconciliation.',
      icon: CreditCard,
      color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
    },
    {
      title: 'Faculty HR & Payroll',
      description: 'Staff directory, department allocations, leave tracking, and automated payroll disbursements.',
      icon: Users,
      color: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400'
    },
    {
      title: 'Parent & Student Communication',
      description: 'Direct notices, circulars, grade updates, and attendance alerts delivered in real-time.',
      icon: MessageSquare,
      color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
    },
    {
      title: 'Multi-Campus Operations',
      description: 'Centralized governance across multiple school branches with granular campus data isolation.',
      icon: Building2,
      color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400'
    },
    {
      title: 'AI Intelligence & Early Warning',
      description: 'Predictive risk scoring for at-risk students, automated interventions, and OCR document parsing.',
      icon: Sparkles,
      color: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-400'
    }
  ];

  const roleSolutions = [
    {
      role: 'School Owners & Trust Boards',
      points: [
        'Multi-campus executive dashboards with revenue metrics',
        'Strict audit logs and role-based data governance',
        'Comprehensive enrollment and fee collection analytics'
      ]
    },
    {
      role: 'Principals & Academic Directors',
      points: [
        'Real-time classroom attendance & timetable supervision',
        'Curriculum progress and early student risk alerts',
        'Staff appraisal, leave approvals, and campus notices'
      ]
    },
    {
      role: 'Teachers & Faculty',
      points: [
        'Instant one-click attendance recording',
        'Digital homework creation, grading, and rubric scoring',
        'Direct parent communication without sharing personal numbers'
      ]
    },
    {
      role: 'Parents & Guardians',
      points: [
        'Secure 24/7 access to report cards and homework',
        'Instant fee payment receipts and due date reminders',
        'Real-time transport and attendance arrival notifications'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F0] dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      {/* 1. Modern Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#FAF7F0]/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-[#EFE8DC] dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Logo & Brand Title */}
          <Link to="/" className="flex items-center space-x-3 group">
            <div className="w-10 h-10 sm:w-11 sm:h-11 bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 shadow-xs rounded-xl flex items-center justify-center p-1.5 transition-transform group-hover:scale-105">
              <img 
                src="/campusconnect_logo.png" 
                alt="CampusConnect Logo" 
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-lg" 
              />
            </div>
            <div>
              <span className="text-lg sm:text-xl font-bold tracking-tight text-[#1A2E22] dark:text-white block leading-tight">
                CampusConnect
              </span>
              <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#4A7C59] dark:text-emerald-400 uppercase">
                School Management ERP
              </span>
            </div>
          </Link>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-3 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a 
              href="#home" 
              className="px-3.5 py-1.5 rounded-full bg-[#EBE5DA]/70 dark:bg-slate-800/80 text-[#1A2E22] dark:text-white font-medium hover:bg-[#E2DACB] dark:hover:bg-slate-700 transition-colors"
            >
              Home
            </a>
            <a href="#features" className="px-3 py-1.5 rounded-full hover:text-[#1B4332] dark:hover:text-emerald-400 hover:bg-[#F2ECE1]/50 dark:hover:bg-slate-800/50 transition-colors">Features</a>
            <a href="#solutions" className="px-3 py-1.5 rounded-full hover:text-[#1B4332] dark:hover:text-emerald-400 hover:bg-[#F2ECE1]/50 dark:hover:bg-slate-800/50 transition-colors">Solutions</a>
            <a href="#why-us" className="px-3 py-1.5 rounded-full hover:text-[#1B4332] dark:hover:text-emerald-400 hover:bg-[#F2ECE1]/50 dark:hover:bg-slate-800/50 transition-colors">Why CampusConnect</a>
            <a href="#contact" className="px-3 py-1.5 rounded-full hover:text-[#1B4332] dark:hover:text-emerald-400 hover:bg-[#F2ECE1]/50 dark:hover:bg-slate-800/50 transition-colors">Contact</a>
            {!isLoading && isAuthenticated && (
              <Link 
                to={getDashboardPath()} 
                className="px-3 py-1.5 rounded-full text-[#1B4332] dark:text-emerald-400 hover:bg-[#F2ECE1]/50 dark:hover:bg-slate-800/50 transition-colors inline-flex items-center space-x-1 font-medium"
              >
                <span>Dashboard</span>
              </Link>
            )}
          </nav>

          {/* Action CTAs & Controls */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Theme Toggle (Circular button matching reference) */}
            <button
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-stone-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-transparent hover:bg-stone-200/50 dark:hover:bg-slate-800/80 flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-stone-400 dark:focus:ring-slate-600 focus:ring-offset-2 dark:focus:ring-offset-slate-950"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#2D3E33]" />}
            </button>

            {/* Authentication-Based Navigation */}
            {isLoading ? (
              /* Avoid displaying Login or Logout buttons temporarily during page loading or authentication checks */
              <div className="w-20 h-9 sm:h-10 animate-pulse rounded-full bg-stone-200/40 dark:bg-slate-800/40" />
            ) : isAuthenticated && user ? (
              /* When Authenticated: Hide Login button completely. Provide direct Dashboard access and Logout */
              <div className="flex items-center space-x-2">
                <Link
                  to={getDashboardPath()}
                  className="inline-flex items-center space-x-1.5 h-9 sm:h-10 px-3.5 sm:px-4 rounded-full bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm shadow-xs transition-all focus:outline-none focus:ring-2 focus:ring-[#1B4332] focus:ring-offset-2 dark:focus:ring-offset-slate-950"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Go to Dashboard</span>
                  <span className="sm:hidden">Dashboard</span>
                </Link>
                <button
                  onClick={handleLogout}
                  title="Sign out of CampusConnect"
                  className="inline-flex items-center space-x-1 h-9 sm:h-10 px-3 rounded-full border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-transparent hover:bg-stone-200/50 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-stone-400 focus:ring-offset-2 dark:focus:ring-offset-slate-950 cursor-pointer"
                  aria-label="Logout"
                >
                  <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            ) : (
              /* When Logged Out: Show Reference-Matched Minimal Pill Login Button */
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-9 sm:h-10 px-4 sm:px-5 rounded-full border border-stone-700 dark:border-slate-500 bg-transparent hover:bg-stone-200/50 dark:hover:bg-slate-800/80 text-[#1A2E22] dark:text-slate-100 text-xs sm:text-sm font-medium tracking-normal transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-stone-400 dark:focus:ring-slate-500 focus:ring-offset-2 dark:focus:ring-offset-slate-950 cursor-pointer shadow-none"
              >
                Login
              </Link>
            )}

            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="md:hidden p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-stone-400"
              aria-label="Toggle mobile menu"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-[#EFE8DC] dark:border-slate-800 bg-[#FAF7F0] dark:bg-slate-950 px-4 pt-3 pb-5 space-y-3 shadow-lg transition-all animate-in slide-in-from-top-2">
            <div className="flex flex-col space-y-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <a 
                href="#home" 
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors"
              >
                Home
              </a>
              <a 
                href="#features" 
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors"
              >
                Features
              </a>
              <a 
                href="#solutions" 
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors"
              >
                Solutions
              </a>
              <a 
                href="#why-us" 
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors"
              >
                Why CampusConnect
              </a>
              <a 
                href="#contact" 
                onClick={() => setMobileNavOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-stone-200/50 dark:hover:bg-slate-800 transition-colors"
              >
                Contact
              </a>
            </div>

            <div className="pt-3 border-t border-[#EFE8DC] dark:border-slate-800">
              {isLoading ? (
                <div className="h-10 w-full animate-pulse rounded-full bg-stone-200/40 dark:bg-slate-800/40" />
              ) : isAuthenticated && user ? (
                <div className="flex flex-col space-y-2">
                  <div className="px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                    Signed in as <span className="font-semibold text-slate-800 dark:text-slate-200">{user.email}</span>
                  </div>
                  <Link
                    to={getDashboardPath()}
                    onClick={() => setMobileNavOpen(false)}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-full bg-[#1B4332] text-white font-medium text-sm hover:bg-[#143326] transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Go to Dashboard</span>
                  </Link>
                  <button
                    onClick={() => {
                      setMobileNavOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 rounded-full border border-stone-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-stone-200/50 dark:hover:bg-slate-800 font-medium text-sm transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileNavOpen(false)}
                  className="w-full flex items-center justify-center h-10 rounded-full border border-stone-700 dark:border-slate-500 bg-transparent hover:bg-stone-200/50 dark:hover:bg-slate-800/80 text-[#1A2E22] dark:text-slate-100 text-sm font-medium tracking-normal transition-all"
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Next-Generation School Operating System</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#1A2E22] dark:text-white leading-[1.12]">
                One Platform. <br className="hidden sm:inline" />
                <span className="text-[#1B4332] dark:text-emerald-400">Smarter School</span> Management.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed mx-auto lg:mx-0">
                Unify students, academics, staff payroll, online fees, and parent engagement into a singular intuitive ERP. Engineered for modern institutions seeking clarity, security, and effortless governance.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm shadow-md transition-all"
                >
                  <span>Access Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#contact"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-xs"
                >
                  <span>Request Live Demo</span>
                </a>
              </div>

              {/* Trust Badges */}
              <div className="pt-6 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 dark:text-slate-400 font-medium">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Role-Based Access</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Enterprise Security</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Multi-Campus Ready</span>
                </div>
              </div>
            </div>

            {/* Hero Dashboard Preview Graphic */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none bg-white dark:bg-slate-900 rounded-3xl p-6 border border-[#EFE8DC] dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
                {/* Header Mock */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                    <span className="text-xs font-mono font-medium text-slate-400 ml-2">campusconnect.edu</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Live System
                  </span>
                </div>

                {/* Dashboard Snapshot Content */}
                <div className="pt-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#FAF7F0] dark:bg-slate-800/60 p-3.5 rounded-2xl border border-[#EFE8DC] dark:border-slate-800">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Total Enrolled</span>
                      <p className="text-xl font-bold text-[#1A2E22] dark:text-white mt-1">1,248</p>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">98.4% attendance</span>
                    </div>
                    <div className="bg-[#FAF7F0] dark:bg-slate-800/60 p-3.5 rounded-2xl border border-[#EFE8DC] dark:border-slate-800">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Fee Collection</span>
                      <p className="text-xl font-bold text-[#1A2E22] dark:text-white mt-1">$482.5K</p>
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">+14.2% on-time</span>
                    </div>
                  </div>

                  {/* Active modules */}
                  <div className="space-y-2.5 pt-2">
                    <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between shadow-2xs">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-lg">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">Intelligent Timetable</p>
                          <p className="text-[11px] text-slate-400">Zero classroom conflicts detected</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Optimized</span>
                    </div>

                    <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between shadow-2xs">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 rounded-lg">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">AI Academic Hub</p>
                          <p className="text-[11px] text-slate-400">Early warning intervention system</p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400">Active</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Core Features Showcase (8 distinct cards) */}
      <section id="features" className="py-20 bg-white dark:bg-slate-900/60 border-y border-[#EFE8DC] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold text-[#4A7C59] dark:text-emerald-400 tracking-wider uppercase">
              Modular Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2E22] dark:text-white">
              Engineered for Every School Operation
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              A cohesive suite of modules designed to eliminate fragmented spreadsheets and deliver connected institutional intelligence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div 
                  key={idx} 
                  className="bg-[#FAF7F0] dark:bg-slate-800/70 p-6 rounded-2xl border border-[#EFE8DC] dark:border-slate-700/60 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center mb-4`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Target Audience / Solutions by Role */}
      <section id="solutions" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold text-[#4A7C59] dark:text-emerald-400 tracking-wider uppercase">
              Role-Specific Solutions
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2E22] dark:text-white">
              Tailored Experiences for Every Stakeholder
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
              Every persona logs into a dedicated workspace crafted precisely for their day-to-day responsibilities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {roleSolutions.map((sol, idx) => (
              <div 
                key={idx}
                className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#EFE8DC] dark:border-slate-800 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                    {sol.role}
                  </h3>
                  <ul className="space-y-3">
                    {sol.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start space-x-2 text-xs text-slate-600 dark:text-slate-400 leading-normal">
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Why CampusConnect Benefits */}
      <section id="why-us" className="py-20 bg-white dark:bg-slate-900/60 border-y border-[#EFE8DC] dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <span className="text-xs font-bold text-[#4A7C59] dark:text-emerald-400 tracking-wider uppercase">
                The CampusConnect Advantage
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1A2E22] dark:text-white leading-tight">
                Built to Scale with Modern Educational Standards
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base leading-relaxed">
                Unlike outdated legacy software that requires cumbersome installations, CampusConnect runs in the modern web with zero friction, bank-grade encryption, and seamless mobile responsiveness.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Strict Role-Based Security</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Granular permissions ensure parents and students only access their respective records.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Actionable BI Reports</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Export custom performance, attendance, and finance reports in PDF and CSV.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">Real-Time Sync</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Instant updates when attendance is marked, assignments submitted, or fees settled.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Testimonial / Trust Metric Card */}
            <div className="bg-[#FAF7F0] dark:bg-slate-800 p-8 rounded-3xl border border-[#EFE8DC] dark:border-slate-700 shadow-sm space-y-6">
              <div className="flex items-center space-x-1 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-current" />
                ))}
              </div>
              <blockquote className="text-base sm:text-lg font-medium text-slate-800 dark:text-slate-200 italic leading-relaxed">
                "CampusConnect replaced four disjointed software tools for our school. The clean navigation and role-based permissions have made our faculty and parents truly satisfied."
              </blockquote>
              <div className="flex items-center space-x-3 pt-2">
                <div className="w-11 h-11 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-bold text-sm">
                  SJ
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Sarah Jenkins, M.Ed</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Head of School, Oakridge Academy</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Contact & Inquiry Section */}
      <section id="contact" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-[#EFE8DC] dark:border-slate-800 shadow-lg p-8 sm:p-12">
            <div className="text-center space-y-2 mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A2E22] dark:text-white">
                Connect with an ERP Specialist
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Interested in modernizing your institution? Send an inquiry and receive a custom demonstration.
              </p>
            </div>

            {inquirySent ? (
              <div className="p-6 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold text-emerald-900 dark:text-emerald-200">Inquiry Submitted Successfully</h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">Our team will reach out to you within 24 hours.</p>
                <button
                  onClick={() => setInquirySent(false)}
                  className="mt-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Thomas Wright"
                      value={inquiry.name}
                      onChange={e => setInquiry({ ...inquiry, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      School / Institution Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Saint Jude International"
                      value={inquiry.schoolName}
                      onChange={e => setInquiry({ ...inquiry, schoolName: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Work Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="principal@school.edu"
                      value={inquiry.email}
                      onChange={e => setInquiry({ ...inquiry, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="+1 (555) 234-5678"
                      value={inquiry.phone}
                      onChange={e => setInquiry({ ...inquiry, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Institution Details & Current Challenges
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tell us about student enrollment, number of campuses, or specific features you need..."
                    value={inquiry.message}
                    onChange={e => setInquiry({ ...inquiry, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 px-6 rounded-xl bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <span>Submit Institutional Inquiry</span>
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* 7. Professional Footer */}
      <footer className="bg-white dark:bg-slate-950 border-t border-[#EFE8DC] dark:border-slate-800/80 py-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-100 dark:border-slate-800">
            {/* Brand column */}
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#FAF7F0] dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 flex items-center justify-center p-1">
                  <img src="/campusconnect_logo.png" alt="CampusConnect" className="w-6 h-6 object-contain" />
                </div>
                <span className="text-lg font-bold text-[#1A2E22] dark:text-white">CampusConnect</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                Transforming school governance with unified academic workflows, real-time fee ledgers, automated attendance, and parent transparency.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                Platform
              </h4>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <li><a href="#features" className="hover:text-emerald-600 dark:hover:text-emerald-400">Features</a></li>
                <li><a href="#solutions" className="hover:text-emerald-600 dark:hover:text-emerald-400">Role Solutions</a></li>
                <li><a href="#why-us" className="hover:text-emerald-600 dark:hover:text-emerald-400">Why CampusConnect</a></li>
                <li><Link to="/login" className="hover:text-emerald-600 dark:hover:text-emerald-400">Staff & Parent Login</Link></li>
              </ul>
            </div>

            {/* Governance & Admin Link */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                Governance
              </h4>
              <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <li>
                  <Link 
                    to="/admin/login" 
                    className="inline-flex items-center space-x-1 font-semibold text-purple-700 dark:text-purple-400 hover:underline"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Admin Portal Login</span>
                  </Link>
                </li>
                <li><span className="text-slate-400 dark:text-slate-500">Security & Privacy Protocol</span></li>
                <li><span className="text-slate-400 dark:text-slate-500">Audit Compliance</span></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 dark:text-slate-500">
            <p>© {new Date().getFullYear()} CampusConnect School Management ERP. All rights reserved.</p>
            <div className="flex space-x-4 mt-4 sm:mt-0">
              <a href="#contact" className="hover:underline">Contact Support</a>
              <span>•</span>
              <Link to="/login" className="hover:underline">Portal Access</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
