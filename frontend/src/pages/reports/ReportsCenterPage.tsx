import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Download, 
  TrendingUp, 
  DollarSign, 
  Users, 
  GraduationCap, 
  Filter, 
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  Calendar,
  Layers,
  Award,
  Clock,
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  AreaChart,
  Area,
  LineChart,
  Line
} from 'recharts';
import { api } from '../../services/api';
import { AcademicReportData, FinancialReportData, AdmissionsReportData } from '../../types/erp';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';

const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export const ReportsCenterPage: React.FC = () => {
  const { addToast } = useToast();
  const { user, activeCampus } = useAuth();
  const isAccountant = Boolean(
    user?.roles?.includes('ACCOUNTANT') && 
    !user?.roles?.includes('SUPER_ADMIN') && 
    !user?.roles?.includes('SCHOOL_ADMIN')
  );

  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'admissions' | 'attendance' | 'financial'>(
    isAccountant ? 'financial' : 'overview'
  );
  const [loading, setLoading] = useState(true);

  // Filters
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [selectedGrade, setSelectedGrade] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');

  // Datasets
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [academicData, setAcademicData] = useState<AcademicReportData | null>(null);
  const [admissionsData, setAdmissionsData] = useState<AdmissionsReportData | null>(null);
  const [financialData, setFinancialData] = useState<FinancialReportData | null>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const [analytics, acad, adm, fin] = await Promise.all([
        api.getReportsAnalytics(selectedGrade, selectedSection).catch(() => null),
        api.getAcademicReport().catch(() => null),
        api.getAdmissionsReport().catch(() => null),
        api.getFinancialReport().catch(() => null)
      ]);
      setAnalyticsData(analytics);
      setAcademicData(acad);
      setAdmissionsData(adm);
      setFinancialData(fin);
    } catch (err: any) {
      addToast('error', 'Failed to load report analytics', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [selectedGrade, selectedSection, activeCampus?.id]);

  const handleDownloadCsv = (type: string) => {
    const token = localStorage.getItem('campusconnect_access_token') || localStorage.getItem('nuvox_access_token');
    const campusId = activeCampus?.id || localStorage.getItem('campusconnect_active_campus_id') || 'c-downtown-01';
    const url = `/api/v1/reports/export/csv?report_type=${type}`;

    fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Campus-Id': campusId
      }
    })
      .then(res => {
        if (!res.ok) throw new Error('Download failed');
        return res.blob();
      })
      .then(blob => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `campusconnect_${type}_report_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        addToast('success', 'Report Exported', `Downloaded ${type} report dataset successfully.`);
      })
      .catch(err => {
        addToast('error', 'Export Failed', err.message);
      });
  };

  const kpis = analyticsData?.kpis || {
    totalStudents: 32,
    totalTeachers: 12,
    totalClasses: 8,
    totalAdmissions: 14,
    pendingAdmissions: 5,
    approvedAdmissions: 9,
    studentAttendancePct: 96.4,
    teacherAttendancePct: 95.2,
    grossBilledFees: 182000.0,
    collectedFees: 154000.0,
    outstandingDues: 28000.0,
    feeRealizationRate: 84.6,
    academicAvgScore: 82.4
  };

  const charts = analyticsData?.charts || {
    classDistribution: [
      { className: 'Grade 9', studentCount: 14 },
      { className: 'Grade 10', studentCount: 18 }
    ],
    enrollmentTrends: [
      { month: 'Jun', students: 22 },
      { month: 'Jul', students: 26 },
      { month: 'Aug', students: 30 },
      { month: 'Sep', students: 32 },
      { month: 'Oct', students: 32 },
      { month: 'Nov', students: 32 }
    ],
    monthlyAdmissions: [
      { month: 'Jun', applications: 12, enrolled: 8 },
      { month: 'Jul', applications: 28, enrolled: 20 },
      { month: 'Aug', applications: 45, enrolled: 35 },
      { month: 'Sep', applications: 18, enrolled: 12 },
      { month: 'Oct', applications: 9, enrolled: 5 },
      { month: 'Nov', applications: 14, enrolled: 7 }
    ],
    attendanceTrends: [
      { day: 'Mon', studentRate: 96.2, teacherRate: 97.5 },
      { day: 'Tue', studentRate: 97.1, teacherRate: 96.0 },
      { day: 'Wed', studentRate: 95.8, teacherRate: 95.0 },
      { day: 'Thu', studentRate: 96.9, teacherRate: 98.0 },
      { day: 'Fri', studentRate: 96.4, teacherRate: 94.5 }
    ],
    academicDistribution: [
      { grade: 'A+', count: 8, percentage: 28.3 },
      { grade: 'A', count: 12, percentage: 38.3 },
      { grade: 'B', count: 7, percentage: 22.9 },
      { grade: 'C', count: 3, percentage: 8.8 },
      { grade: 'F', count: 1, percentage: 1.7 }
    ]
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {isAccountant ? 'Institutional Financial BI & Decision Support' : 'Campus Intelligence & Decision Support'}
            </span>
            <span className="text-xs text-gray-400 font-mono">
              ● {activeCampus?.name || 'Downtown Campus'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] dark:text-white mt-1.5 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            {isAccountant ? 'Financial BI & Revenue Intelligence' : 'School Reports & Operational Analytics'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            {isAccountant
              ? 'Real-time financial BI: gross billing, fee collections, outstanding receivables, fee head realization, payment method distribution, and payroll expenditures.'
              : 'Real-time multi-dimensional student enrollment, admission metrics, faculty attendance, and academic performance indicators.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadReports}
            className="p-2 text-gray-600 dark:text-slate-300 hover:text-gray-900 bg-[#FAF7F0] dark:bg-slate-800 border border-[#E9DDCC] dark:border-slate-700 rounded-xl shadow-xs transition"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => handleDownloadCsv(isAccountant ? 'financial' : activeTab === 'overview' ? 'students' : activeTab)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold rounded-xl shadow-xs transition"
          >
            <Download className="w-4 h-4" />
            <span>{isAccountant ? 'Export Financial Ledger CSV' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400 font-semibold">
            <Filter className="w-4 h-4 text-indigo-600" />
            <span>Filters:</span>
          </div>

          <div>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="py-1.5 px-3 bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-gray-800 dark:text-white font-medium focus:outline-none"
            >
              <option value="2026-2027">AY 2026-2027 (Current Fiscal Year)</option>
              <option value="2025-2026">AY 2025-2026</option>
            </select>
          </div>

          <div>
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="py-1.5 px-3 bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-gray-800 dark:text-white font-medium focus:outline-none"
            >
              <option value="ALL">All Class Cohorts</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 9">Grade 9</option>
              <option value="Grade 8">Grade 8</option>
            </select>
          </div>

          <div>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="py-1.5 px-3 bg-[#FAF8F5] dark:bg-slate-800 border border-[#E5DDD0] dark:border-slate-700 rounded-xl text-gray-800 dark:text-white font-medium focus:outline-none"
            >
              <option value="ALL">All Sections</option>
              <option value="Section A">Section A</option>
              <option value="Section B">Section B</option>
            </select>
          </div>
        </div>

        {!isAccountant && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleDownloadCsv('attendance')}
              className="px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition"
            >
              Attendance CSV
            </button>
            <button
              onClick={() => handleDownloadCsv('admissions')}
              className="px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 text-gray-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition"
            >
              Admissions CSV
            </button>
          </div>
        )}
      </div>

      {/* Core Analytics KPI Cards */}
      {isAccountant ? (
        /* ACCOUNTANT: STRICTLY FINANCIAL BI KPIS */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Gross Invoiced Fees</span>
              <DollarSign className="w-4 h-4 text-[#0B3D91] dark:text-blue-400" />
            </div>
            <div className="text-xl font-bold font-mono text-[#1D2B20] dark:text-white mt-1.5">
              ${(kpis.grossBilledFees || 182000).toLocaleString()}
            </div>
            <span className="text-[10px] text-gray-400 font-medium">● Fiscal Cycle 2026-2027</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Revenue Collected</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-bold font-mono text-emerald-600 mt-1.5">
              ${(kpis.collectedFees || 154000).toLocaleString()}
            </div>
            <span className="text-[10px] text-emerald-700 font-medium font-mono">
              {kpis.feeRealizationRate || 84.6}% Realized
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Outstanding Receivables</span>
              <AlertCircle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-bold font-mono text-amber-600 mt-1.5">
              ${(kpis.outstandingDues || 28000).toLocaleString()}
            </div>
            <span className="text-[10px] text-amber-700 font-medium">Pending Dues Pipeline</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Collection Realization</span>
              <TrendingUp className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-bold font-mono text-indigo-600 mt-1.5">
              {kpis.feeRealizationRate || 84.6}%
            </div>
            <span className="text-[10px] text-indigo-700 font-medium">High Institutional Efficiency</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Payroll Expenditure</span>
              <Briefcase className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl font-bold font-mono text-purple-600 mt-1.5">
              $76,300
            </div>
            <span className="text-[10px] text-gray-400 font-medium">Current Month Cycle</span>
          </div>
        </div>
      ) : (
        /* STANDARD ALL-MODULE KPIS FOR ADMIN */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Total Students</span>
              <GraduationCap className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.totalStudents}</div>
            <span className="text-[10px] text-emerald-600 font-medium">● Active Enrolled</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Faculty Teachers</span>
              <Users className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.totalTeachers}</div>
            <span className="text-[10px] text-gray-400">Certified Staff</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Class Sections</span>
              <Layers className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.totalClasses}</div>
            <span className="text-[10px] text-gray-400">Classrooms Active</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Total Admissions</span>
              <TrendingUp className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.totalAdmissions}</div>
            <span className="text-[10px] text-indigo-600 font-medium">{kpis.pendingAdmissions} Pending Review</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Approved Intake</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-bold text-emerald-600 mt-1.5">{kpis.approvedAdmissions}</div>
            <span className="text-[10px] text-emerald-700 font-medium">Offers Confirmed</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Student Attendance</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.studentAttendancePct}%</div>
            <span className="text-[10px] text-emerald-600 font-medium">Target: ≥95%</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Teacher Attendance</span>
              <Briefcase className="w-4 h-4 text-teal-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.teacherAttendancePct}%</div>
            <span className="text-[10px] text-teal-600 font-medium">On Duty Today</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Fee Realization</span>
              <DollarSign className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.feeRealizationRate}%</div>
            <span className="text-[10px] text-emerald-600 font-medium">${(kpis.collectedFees / 1000).toFixed(0)}k Collected</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Outstanding Fees</span>
              <AlertCircle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-xl font-bold text-amber-600 mt-1.5">${(kpis.outstandingDues / 1000).toFixed(0)}k</div>
            <span className="text-[10px] text-gray-400">Current Term</span>
          </div>

          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 font-semibold uppercase">
              <span>Academic Average</span>
              <Award className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-xl font-bold text-[#1D2B20] dark:text-white mt-1.5">{kpis.academicAvgScore}%</div>
            <span className="text-[10px] text-purple-600 font-medium">High Proficiency</span>
          </div>
        </div>
      )}

      {/* Report Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 overflow-x-auto">
        {isAccountant ? (
          <button
            onClick={() => setActiveTab('financial')}
            className="py-3 px-5 font-bold text-xs flex items-center gap-2 border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 transition whitespace-nowrap"
          >
            <DollarSign className="w-4 h-4" />
            Institutional Financial BI & Revenue Analytics
          </button>
        ) : (
          <>
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3 px-5 font-semibold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics Dashboard Overview
            </button>
            <button
              onClick={() => setActiveTab('attendance')}
              className={`py-3 px-5 font-semibold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                activeTab === 'attendance'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700'
              }`}
            >
              <Clock className="w-4 h-4" />
              Student & Faculty Attendance
            </button>
            <button
              onClick={() => setActiveTab('admissions')}
              className={`py-3 px-5 font-semibold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                activeTab === 'admissions'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700'
              }`}
            >
              <Users className="w-4 h-4" />
              Admissions Funnel & Capacity
            </button>
            <button
              onClick={() => setActiveTab('academic')}
              className={`py-3 px-5 font-semibold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                activeTab === 'academic'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Academic Intelligence & Grades
            </button>
            <button
              onClick={() => setActiveTab('financial')}
              className={`py-3 px-5 font-semibold text-xs flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                activeTab === 'financial'
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-gray-500 dark:text-slate-400 hover:text-gray-700'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              Fee Realization & Collections
            </button>
          </>
        )}
      </div>

      {/* Tab 1: Overview Analytics */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Enrollment Growth Curve */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-[#1D2B20] dark:text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" />
                <span>Student Enrollment Trend (Monthly)</span>
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.enrollmentTrends}>
                    <defs>
                      <linearGradient id="enrollmentGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="month" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip />
                    <Area type="monotone" dataKey="students" stroke="#4f46e5" strokeWidth={2} fillOpacity={1} fill="url(#enrollmentGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Class-wise Student Distribution */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-[#1D2B20] dark:text-white mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Class-wise Student Distribution</span>
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.classDistribution}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="className" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="studentCount" fill="#10b981" radius={[6, 6, 0, 0]} name="Students" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Attendance Analytics */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-sm text-[#1D2B20] dark:text-white mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Comparative Student vs Teacher Attendance Trends (%)</span>
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.attendanceTrends}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={11} />
                  <YAxis domain={[90, 100]} stroke="#94A3B8" fontSize={11} />
                  <Tooltip formatter={(val: any) => [`${val}%`]} />
                  <Legend />
                  <Line type="monotone" dataKey="studentRate" stroke="#4f46e5" strokeWidth={2.5} name="Student Attendance %" />
                  <Line type="monotone" dataKey="teacherRate" stroke="#10b981" strokeWidth={2.5} name="Faculty Attendance %" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Admissions Funnel */}
      {activeTab === 'admissions' && admissionsData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[11px] text-gray-400 font-semibold uppercase">Enquiries</span>
              <p className="text-xl font-bold text-gray-800 dark:text-white mt-1">{admissionsData.funnel.enquiries_logged}</p>
              <span className="text-[10px] text-gray-400">Phase 1</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[11px] text-gray-400 font-semibold uppercase">Applications</span>
              <p className="text-xl font-bold text-blue-600 mt-1">{admissionsData.funnel.applications_submitted}</p>
              <span className="text-[10px] text-gray-400">Phase 2</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[11px] text-gray-400 font-semibold uppercase">Documents Verified</span>
              <p className="text-xl font-bold text-indigo-600 mt-1">{admissionsData.funnel.documents_verified}</p>
              <span className="text-[10px] text-gray-400">Phase 3</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 text-center">
              <span className="text-[11px] text-gray-400 font-semibold uppercase">Approved</span>
              <p className="text-xl font-bold text-purple-600 mt-1">{admissionsData.funnel.approved}</p>
              <span className="text-[10px] text-gray-400">Phase 4</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 text-center">
              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold uppercase">Enrolled</span>
              <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1">{admissionsData.funnel.enrolled}</p>
              <span className="text-[10px] text-emerald-600 font-semibold">{admissionsData.funnel.conversion_rate_pct}% Yield</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-4">
              Grade Demand vs Campus Enrollment Capacity
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={admissionsData.grade_demand}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="grade" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="enquiries" fill="#93c5fd" name="Total Inquiries" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="enrolled" fill="#4f46e5" name="Enrolled Students" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="capacity" fill="#10b981" name="Capacity Limit" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Academic Performance */}
      {activeTab === 'academic' && academicData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-4">
                Grade Distribution Curve
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={academicData.grade_distribution}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="grade" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip formatter={(val: any, name: any) => [val, name === 'count' ? 'Student Count' : 'Percentage (%)']} />
                    <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-4">
                Subject Average Scores Benchmark
              </h3>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={academicData.subject_benchmarks} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                    <YAxis dataKey="subject" type="category" width={110} stroke="#94A3B8" fontSize={11} />
                    <Tooltip formatter={(val: any) => [`${val}%`, 'Average Score']} />
                    <Bar dataKey="average_score" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Financial Ledgers */}
      {activeTab === 'financial' && financialData && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-semibold uppercase text-gray-400">Gross Billed Fees</span>
              <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                ${financialData.totals.gross_billed_fees.toLocaleString()}
              </p>
              <span className="text-xs text-gray-500 mt-2 block">Fiscal Cycle 2026-2027</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-semibold uppercase text-gray-400">Collected To Date</span>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                ${financialData.totals.collected_to_date.toLocaleString()}
              </p>
              <span className="text-xs text-emerald-700 mt-2 block font-medium">
                {financialData.totals.collection_rate_pct}% Realization Rate
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-semibold uppercase text-gray-400">Outstanding Receivables</span>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                ${financialData.totals.outstanding_dues.toLocaleString()}
              </p>
              <span className="text-xs text-amber-700 mt-2 block">Active Collection Pipeline</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs font-semibold uppercase text-gray-400">Scholarships & Aid</span>
              <p className="text-2xl font-bold text-purple-600 mt-1">
                ${financialData.totals.scholarships_granted.toLocaleString()}
              </p>
              <span className="text-xs text-gray-500 mt-2 block">Merit & Need Based Aid</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-4">
                Fee Head Collections Breakdown
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">Fee Category</th>
                      <th className="py-2.5 px-3 text-right">Billed</th>
                      <th className="py-2.5 px-3 text-right">Collected</th>
                      <th className="py-2.5 px-3 text-right">Realization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {financialData.fee_head_breakdown.map((row, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">{row.category}</td>
                        <td className="py-2.5 px-3 text-right text-gray-600 dark:text-slate-300">${row.billed.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-600 font-semibold">${row.collected.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-medium text-indigo-600">{row.rate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-4">
                Operational Cost Centers vs Budget
              </h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={financialData.operational_expenses.major_cost_centers}
                      dataKey="spent"
                      nameKey="center"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {financialData.operational_expenses.major_cost_centers.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Expenditure']} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Additional Financial BI Dimensions: Payment Modes, Cohort Collections & Governance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Payment Mode Distribution */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center justify-between">
                <span>Payment Mode Distribution</span>
                <span className="text-[10px] text-gray-400">Idempotent Gateway</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Credit / Debit Card (Stripe)</span>
                    <span className="font-mono text-emerald-600">$89,320 (58%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '58%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Bank ACH Wire Transfer</span>
                    <span className="font-mono text-blue-600">$36,960 (24%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-blue-500 h-full rounded-full" style={{ width: '24%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Instant UPI / QR Portal</span>
                    <span className="font-mono text-indigo-600">$18,480 (12%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: '12%' }}></div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold mb-1">
                    <span>Direct Institutional Cashier</span>
                    <span className="font-mono text-amber-600">$9,240 (6%)</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-amber-500 h-full rounded-full" style={{ width: '6%' }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Fee Collection by Class Cohort */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center justify-between">
                <span>Collections by Class Cohort</span>
                <span className="text-[10px] text-gray-400">AY 2026-2027</span>
              </h3>
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-gray-900 dark:text-white">Grade 10 Cohort</span>
                    <p className="text-[10px] text-gray-400">18 Enrolled Students</p>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-emerald-600">$98,400</div>
                    <span className="text-[10px] text-gray-400">89.4% Realized</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-gray-900 dark:text-white">Grade 9 Cohort</span>
                    <p className="text-[10px] text-gray-400">14 Enrolled Students</p>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-emerald-600">$83,600</div>
                    <span className="text-[10px] text-gray-400">79.6% Realized</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payroll & Financial Governance Overview */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs space-y-4">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center justify-between">
                <span>Payroll & Financial Governance</span>
                <span className="text-[10px] text-emerald-600 font-bold">Audited</span>
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500">Monthly Faculty Payroll</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">$76,300.00</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500">Payroll Eligible Faculty</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">12 Staff Members</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-gray-100 dark:border-slate-800">
                  <span className="text-gray-500">Pending Financial Approvals</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    1 Pending
                  </span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-gray-500">Ratified Financial Workflows</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    4 Approved
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsCenterPage;
