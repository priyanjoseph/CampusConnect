import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { SalarySlip, StaffMember } from '../../types/erp';
import { 
  Users, 
  DollarSign, 
  Calendar, 
  CheckCircle, 
  Play, 
  FileText, 
  Receipt,
  Download,
  Building,
  Search,
  Filter,
  UserPlus,
  Eye,
  AlertTriangle,
  X,
  Briefcase,
  Printer,
  ShieldCheck,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../context/AuthContext';

export const HrPayrollPage: React.FC = () => {
  const { addToast } = useToast();
  const { user } = useAuth();
  const isAccountant = Boolean(
    user?.roles?.includes('ACCOUNTANT') &&
    !user?.roles?.includes('SUPER_ADMIN') &&
    !user?.roles?.includes('SCHOOL_ADMIN')
  );

  const [activeTab, setActiveTab] = useState<'payroll' | 'slips' | 'staff'>(isAccountant ? 'payroll' : 'staff');

  // Staff State
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [staffSearch, setStaffSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaff, setNewStaff] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    department: 'Science & Mathematics',
    designation: 'Senior Faculty',
    qualification: 'M.Sc., B.Ed.',
    basic_salary: 65000
  });

  // Payroll State
  const [slips, setSlips] = useState<SalarySlip[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [viewSlip, setViewSlip] = useState<SalarySlip | null>(null);

  // Run Payroll Workflow Modal & Preview State
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [payrollPreview, setPayrollPreview] = useState<{
    period: string;
    eligible_staff_count: number;
    total_payout: number;
    is_duplicate: boolean;
    staff_preview: Array<{
      staff_id: string;
      employee_id: string;
      staff_name: string;
      department: string;
      basic_pay: number;
      allowances: number;
      deductions: number;
      net_salary: number;
    }>;
  } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [slipData, staffData] = await Promise.all([
        api.getSalarySlips().catch(() => []),
        api.getStaff().catch(() => [])
      ]);
      setSlips(slipData);
      setStaffList(staffData);
    } catch (err: any) {
      addToast('Failed to load HR data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPayrollModal = async () => {
    setShowPayrollModal(true);
    setLoadingPreview(true);
    try {
      const prev = await api.getPayrollPreview(selectedMonth, selectedYear);
      setPayrollPreview(prev);
    } catch (err: any) {
      addToast('Failed to load payroll preview: ' + err.message, 'error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmRunPayroll = async () => {
    setIsGenerating(true);
    try {
      const res = await api.generatePayroll(selectedMonth, selectedYear);
      addToast(`Payroll successfully processed for ${res.generated_count} staff! Total: $${res.total_payout.toLocaleString()}`, 'success');
      setShowPayrollModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createStaff({
        ...newStaff,
        fullName: `${newStaff.firstName} ${newStaff.lastName}`.trim(),
        role: 'TEACHER',
        campusId: 'c-downtown-01'
      });
      addToast('Staff member registered successfully', 'success');
      setShowAddStaffModal(false);
      setNewStaff({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        department: 'Science & Mathematics',
        designation: 'Senior Faculty',
        qualification: 'M.Sc., B.Ed.',
        basic_salary: 65000
      });
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const filteredStaff = staffList.filter(s => {
    const fullName = s.fullName || `${s.firstName || ''} ${s.lastName || ''}`.trim();
    const matchesSearch = 
      fullName.toLowerCase().includes(staffSearch.toLowerCase()) ||
      (s.email || '').toLowerCase().includes(staffSearch.toLowerCase()) ||
      (s.employeeId || (s as any).employee_id || '').toLowerCase().includes(staffSearch.toLowerCase()) ||
      (s.department || '').toLowerCase().includes(staffSearch.toLowerCase());
    const matchesDept = selectedDept === 'ALL' || s.department === selectedDept;
    return matchesSearch && matchesDept;
  });

  const departments = Array.from(new Set(staffList.map(s => s.department).filter(Boolean)));
  const totalPayout = slips.reduce((sum, s) => sum + Number(s.netSalary ?? (s as any).net_salary ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
              Module 10: Human Resources & Staff Management
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isAccountant ? 'Staff Payroll & Faculty Compensation' : 'Staff Management & Monthly Payroll'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isAccountant
              ? 'Execute institutional payroll cycles, inspect salary slips, and review faculty financial compensation rosters.'
              : 'Manage institutional faculty roster, review staff credentials, and execute automated payroll runs.'}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {/* Add Staff Member button is strictly hidden for Accountants */}
          {!isAccountant && (
            <button
              onClick={() => setShowAddStaffModal(true)}
              className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Staff Member</span>
            </button>
          )}

          {/* Run Payroll controls */}
          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-800 p-1.5 rounded-xl border border-gray-200 dark:border-slate-700 text-xs">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent font-semibold dark:text-white"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(m => (
                  <option key={m} value={m}>Month {m}</option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent font-semibold dark:text-white"
              >
                {[2025, 2026, 2027].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <button
              onClick={openPayrollModal}
              className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <Play className="w-4 h-4" />
              <span>Run Payroll</span>
            </button>
          </div>
        </div>
      </div>

      {/* ACCOUNTANT VIEW: STRICT 3-SECTION ORDER */}
      {isAccountant ? (
        <div className="space-y-8">
          {/* SECTION 1: PAYROLL (Top Section) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Section 1 — Payroll Engine & Cycle Status
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Active compensation periods, financial totals, and institutional disbursement engine.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-full text-xs font-bold">
                Payroll Engine Ready
              </span>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Payroll Period</span>
                <p className="text-lg font-bold font-mono text-[#0B3D91] dark:text-white mt-1">
                  {selectedYear}-{String(selectedMonth).padStart(2, '0')}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Total Payroll Amount</span>
                <p className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  ${totalPayout.toLocaleString()}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Payroll Status</span>
                <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {slips.length > 0 ? 'DISBURSED' : 'READY TO RUN'}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Staff Count in Payroll</span>
                <p className="text-lg font-bold font-mono text-gray-900 dark:text-white mt-1">
                  {staffList.length} Faculty
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-800">
                <span className="text-[10px] font-bold text-amber-600 uppercase">Pending Approvals</span>
                <p className="text-lg font-bold font-mono text-amber-600 mt-1">
                  0 Pending
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: SALARY SLIPS (Middle Section) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950 flex items-center justify-center text-purple-600 dark:text-purple-400">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Section 2 — Staff Salary Slips Ledger
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Generated institutional salary slips with gross salary, allowances, statutory deductions and net disbursements.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-gray-500">
                {slips.length} Slips Recorded
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Emp #</th>
                    <th className="py-3 px-4">Faculty / Staff Member</th>
                    <th className="py-3 px-4">Pay Period</th>
                    <th className="py-3 px-4">Gross Basic Pay</th>
                    <th className="py-3 px-4">Allowances</th>
                    <th className="py-3 px-4">Deductions</th>
                    <th className="py-3 px-4">Net Salary</th>
                    <th className="py-3 px-4">Disbursement Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {slips.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-gray-400">
                        No payroll slips generated yet. Click "Run Payroll" in Section 1 to generate salary slips for the selected month.
                      </td>
                    </tr>
                  ) : (
                    slips.map(s => {
                      const empId = s.employeeId || (s as any).employee_id || s.id;
                      const staffName = s.staffName || (s as any).staff_name || 'Faculty Member';
                      const period = s.month && s.year ? `${s.year}-${String(s.month).padStart(2, '0')}` : (s as any).payroll_month || '2026-10';
                      const basic = Number(s.basicSalary ?? (s as any).basic_pay ?? 0);
                      const allowances = Number(s.allowances || 0);
                      const deductions = Number(s.deductions || 0);
                      const net = Number(s.netSalary ?? (s as any).net_salary ?? (basic + allowances - deductions));

                      return (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{empId}</td>
                          <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{staffName}</td>
                          <td className="py-3.5 px-4 font-mono">{period}</td>
                          <td className="py-3.5 px-4 font-mono">${basic.toLocaleString()}</td>
                          <td className="py-3.5 px-4 font-mono text-emerald-600">+${allowances.toLocaleString()}</td>
                          <td className="py-3.5 px-4 font-mono text-rose-600">-${deductions.toLocaleString()}</td>
                          <td className="py-3.5 px-4 font-mono font-bold text-sm text-gray-900 dark:text-white">
                            ${net.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {s.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => setViewSlip(s)}
                              className="px-3 py-1 bg-[#0B3D91] hover:bg-[#102A56] text-white dark:bg-emerald-600 dark:hover:bg-emerald-700 rounded-lg text-[11px] font-bold transition flex items-center space-x-1 ml-auto"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View Slip</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 3: STAFF & FACULTY ROSTER (Bottom Section) */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900 dark:text-white">
                    Section 3 — Staff & Faculty Financial Roster
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Directory of instructional and operational staff with monthly compensation scale and payroll allocations.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-gray-500">
                {filteredStaff.length} Staff Listed
              </span>
            </div>

            {/* Search & Department Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-gray-100 dark:border-slate-800">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search staff by name, email, employee ID, department..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:ring-2 focus:ring-[#0B3D91] dark:text-white"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="px-3 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Staff Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Emp #</th>
                    <th className="py-3 px-4">Full Name & Contact</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Designation</th>
                    <th className="py-3 px-4">Employment Status</th>
                    <th className="py-3 px-4 text-right">Basic Monthly Pay</th>
                    <th className="py-3 px-4 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400">
                        No staff members found matching criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map(s => {
                      const empId = s.employeeId || (s as any).employee_id || s.id;
                      const fullName = s.fullName || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Staff';
                      const salary = Number((s as any).basic_salary || 65000);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                            {empId}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">{fullName}</div>
                            <div className="text-[10px] text-gray-400">{s.email}</div>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-gray-700 dark:text-gray-300">
                            {s.department || 'Science & Mathematics'}
                          </td>
                          <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">
                            {s.designation || 'Faculty'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {s.employmentStatus || (s as any).status || 'ACTIVE'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-white text-right">
                            ${salary.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => setSelectedStaff(s)}
                              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg text-[11px] font-semibold transition inline-flex items-center space-x-1"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* STANDARD DUAL-TAB VIEW FOR ADMIN */
        <div className="space-y-6">
          {/* Tab Switcher */}
          <div className="flex border-b border-gray-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('staff')}
              className={`py-3 px-6 font-semibold text-xs flex items-center space-x-2 border-b-2 transition-all ${
                activeTab === 'staff'
                  ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-500 dark:text-emerald-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Staff & Faculty Roster ({staffList.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('payroll')}
              className={`py-3 px-6 font-semibold text-xs flex items-center space-x-2 border-b-2 transition-all ${
                activeTab === 'payroll'
                  ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-500 dark:text-emerald-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400'
              }`}
            >
              <DollarSign className="w-4 h-4" />
              <span>Payroll & Salary Slips ({slips.length})</span>
            </button>
          </div>

          {/* TAB 1: Staff Directory */}
          {activeTab === 'staff' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search staff by name, email, employee ID, department..."
                    value={staffSearch}
                    onChange={(e) => setStaffSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91] dark:text-white"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Emp #</th>
                        <th className="py-3 px-4">Full Name & Contact</th>
                        <th className="py-3 px-4">Department</th>
                        <th className="py-3 px-4">Designation</th>
                        <th className="py-3 px-4">Campus</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {filteredStaff.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-8 text-center text-gray-400">
                            No staff members found matching criteria.
                          </td>
                        </tr>
                      ) : (
                        filteredStaff.map(s => {
                          const empId = s.employeeId || (s as any).employee_id || s.id;
                          const fullName = s.fullName || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Staff';
                          return (
                            <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                                {empId}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="font-bold text-gray-900 dark:text-white">{fullName}</div>
                                <div className="text-[10px] text-gray-400">{s.email} | {s.phone || '+1 555-0100'}</div>
                              </td>
                              <td className="py-3.5 px-4 font-medium text-gray-700 dark:text-gray-300">
                                {s.department || 'Science & Mathematics'}
                              </td>
                              <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">
                                {s.designation || 'Faculty'}
                              </td>
                              <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">
                                {s.campusName || 'Downtown Campus'}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  {s.employmentStatus || (s as any).status || 'ACTIVE'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => setSelectedStaff(s)}
                                  className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-[11px] font-semibold transition-all inline-flex items-center space-x-1"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>View</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Payroll Processing */}
          {activeTab === 'payroll' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Total Processed Slips</span>
                  <p className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">{slips.length}</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-xs text-emerald-600 dark:text-emerald-400">Disbursed Total Payroll</span>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                    ${totalPayout.toLocaleString()}
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
                  <span className="text-xs text-blue-600 dark:text-blue-400">Active Payroll Cycle</span>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
                    {selectedYear}-{String(selectedMonth).padStart(2, '0')}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-gray-900 dark:text-white">Generated Staff Salary Slips</h2>
                  <span className="text-xs text-gray-400">All amounts computed with institutional statutory deductions</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                      <tr>
                        <th className="py-3 px-4">Emp #</th>
                        <th className="py-3 px-4">Faculty / Staff</th>
                        <th className="py-3 px-4">Period</th>
                        <th className="py-3 px-4">Basic Pay</th>
                        <th className="py-3 px-4">Allowances</th>
                        <th className="py-3 px-4">Deductions</th>
                        <th className="py-3 px-4">Net Salary</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {slips.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-8 text-center text-gray-400">
                            No payroll slips generated yet. Click "Run Payroll" to generate for the selected month.
                          </td>
                        </tr>
                      ) : (
                        slips.map(s => {
                          const empId = s.employeeId || (s as any).employee_id || s.id;
                          const staffName = s.staffName || (s as any).staff_name || 'Faculty Member';
                          const period = s.month && s.year ? `${s.year}-${String(s.month).padStart(2, '0')}` : (s as any).payroll_month || '2026-10';
                          const basic = Number(s.basicSalary ?? (s as any).basic_pay ?? 0);
                          const allowances = Number(s.allowances || 0);
                          const deductions = Number(s.deductions || 0);
                          const net = Number(s.netSalary ?? (s as any).net_salary ?? (basic + allowances - deductions));

                          return (
                            <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{empId}</td>
                              <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{staffName}</td>
                              <td className="py-3.5 px-4 font-mono">{period}</td>
                              <td className="py-3.5 px-4 font-mono">${basic.toLocaleString()}</td>
                              <td className="py-3.5 px-4 font-mono text-emerald-600">+${allowances.toLocaleString()}</td>
                              <td className="py-3.5 px-4 font-mono text-rose-600">-${deductions.toLocaleString()}</td>
                              <td className="py-3.5 px-4 font-mono font-bold text-base text-gray-900 dark:text-white">
                                ${net.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                  {s.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  onClick={() => setViewSlip(s)}
                                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg text-[11px] font-bold transition ml-auto flex items-center space-x-1"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Slip</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Run Payroll Confirmation & Calculation Modal */}
      {showPayrollModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Play className="w-5 h-5 text-[#0B3D91] dark:text-emerald-400" />
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Execute Institutional Payroll Cycle
                </h2>
              </div>
              <button
                onClick={() => setShowPayrollModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingPreview ? (
              <div className="py-8 text-center text-gray-400 text-xs">
                Computing live staff payroll preview...
              </div>
            ) : payrollPreview ? (
              <div className="space-y-4 text-xs">
                {payrollPreview.is_duplicate && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center space-x-2 text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>
                      <strong>Duplicate Payroll Notice:</strong> Payroll for period {payrollPreview.period} has already been generated. Re-processing the same period is prohibited.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-700 text-center">
                  <div>
                    <span className="text-[10px] uppercase text-gray-500">Period</span>
                    <p className="text-base font-bold text-gray-900 dark:text-white">{payrollPreview.period}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-gray-500">Eligible Staff</span>
                    <p className="text-base font-bold text-gray-900 dark:text-white">{payrollPreview.eligible_staff_count}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-gray-500">Net Disbursed</span>
                    <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                      ${payrollPreview.total_payout.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-gray-700 dark:text-gray-300 mb-2">Staff Disbursement Preview</h3>
                  <div className="max-h-48 overflow-y-auto border border-gray-100 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase text-gray-500">
                        <tr>
                          <th className="py-2 px-3">Emp #</th>
                          <th className="py-2 px-3">Name</th>
                          <th className="py-2 px-3">Basic</th>
                          <th className="py-2 px-3">Allowances</th>
                          <th className="py-2 px-3">Deductions</th>
                          <th className="py-2 px-3 text-right">Net</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                        {payrollPreview.staff_preview.map((sp, idx) => (
                          <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2 px-3 font-mono">{sp.employee_id}</td>
                            <td className="py-2 px-3 font-bold">{sp.staff_name}</td>
                            <td className="py-2 px-3 font-mono">${sp.basic_pay.toLocaleString()}</td>
                            <td className="py-2 px-3 font-mono text-emerald-600">+${sp.allowances.toLocaleString()}</td>
                            <td className="py-2 px-3 font-mono text-rose-600">-${sp.deductions.toLocaleString()}</td>
                            <td className="py-2 px-3 font-mono font-bold text-right">${sp.net_salary.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowPayrollModal(false)}
                    className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRunPayroll}
                    disabled={isGenerating || payrollPreview.is_duplicate}
                    className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white rounded-xl font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1.5"
                  >
                    <Play className="w-4 h-4" />
                    <span>{isGenerating ? 'Processing...' : `Confirm & Disburse $${payrollPreview.total_payout.toLocaleString()}`}</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* MODAL 2: Add New Staff Member Modal */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Register Faculty / Staff</h2>
              <button onClick={() => setShowAddStaffModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">First Name *</label>
                  <input
                    required
                    type="text"
                    value={newStaff.firstName}
                    onChange={(e) => setNewStaff({ ...newStaff, firstName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Last Name *</label>
                  <input
                    required
                    type="text"
                    value={newStaff.lastName}
                    onChange={(e) => setNewStaff({ ...newStaff, lastName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Institutional Email *</label>
                <input
                  required
                  type="email"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  placeholder="faculty@campusconnect.edu"
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Department</label>
                  <select
                    value={newStaff.department}
                    onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="Science & Mathematics">Science & Mathematics</option>
                    <option value="Humanities & Social Sciences">Humanities & Social Sciences</option>
                    <option value="Languages & Literature">Languages & Literature</option>
                    <option value="Physical Education">Physical Education</option>
                    <option value="Administration & Operations">Administration & Operations</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Designation</label>
                  <input
                    type="text"
                    value={newStaff.designation}
                    onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Basic Salary ($) *</label>
                  <input
                    required
                    type="number"
                    value={newStaff.basic_salary}
                    onChange={(e) => setNewStaff({ ...newStaff, basic_salary: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                    placeholder="+1 555-0100"
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Staff Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: View Staff Detail Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Briefcase className="w-5 h-5 text-[#0B3D91] dark:text-emerald-400" />
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Faculty Profile Details</h2>
              </div>
              <button onClick={() => setSelectedStaff(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-1">
                <p className="font-bold text-sm text-gray-900 dark:text-white">
                  {selectedStaff.fullName || `${selectedStaff.firstName || ''} ${selectedStaff.lastName || ''}`}
                </p>
                <p className="text-gray-500 dark:text-gray-400">{selectedStaff.email}</p>
                <p className="text-gray-500 dark:text-gray-400">{selectedStaff.phone || '+1 555-0100'}</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-[10px] uppercase text-gray-400">Employee ID</span>
                  <p className="font-mono font-bold">{selectedStaff.employeeId || (selectedStaff as any).employee_id}</p>
                </div>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-[10px] uppercase text-gray-400">Status</span>
                  <p className="font-bold text-emerald-600">{selectedStaff.employmentStatus || (selectedStaff as any).status || 'ACTIVE'}</p>
                </div>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-[10px] uppercase text-gray-400">Department</span>
                  <p className="font-semibold">{selectedStaff.department}</p>
                </div>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="text-[10px] uppercase text-gray-400">Designation</span>
                  <p className="font-semibold">{selectedStaff.designation}</p>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <span className="text-[10px] uppercase text-gray-400">Monthly Compensation Base</span>
                <p className="text-base font-bold text-gray-900 dark:text-white">
                  ${Number((selectedStaff as any).basic_salary || 65000).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setSelectedStaff(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 rounded-xl font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: View Salary Slip Voucher */}
      {viewSlip && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-gray-200 dark:border-slate-800 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Voucher Header */}
            <div className="flex items-start justify-between border-b border-gray-200 dark:border-slate-800 pb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest">
                    OFFICIAL PAYROLL VOUCHER
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {viewSlip.status || 'PAID'}
                  </span>
                </div>
                <h2 className="text-xl font-bold font-mono text-[#0B3D91] dark:text-white mt-1">
                  Salary Slip — {viewSlip.month && viewSlip.year ? `${viewSlip.year}-${String(viewSlip.month).padStart(2, '0')}` : (viewSlip as any).payroll_month || '2026-10'}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  CampusConnect Institutional Education Network • Downtown Campus
                </p>
              </div>
              <button
                onClick={() => setViewSlip(null)}
                className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Employee Metadata */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-gray-100 dark:border-slate-700 text-xs">
              <div>
                <span className="text-[10px] font-bold text-gray-400 uppercase">Employee Details</span>
                <p className="font-bold text-gray-900 dark:text-white text-sm mt-0.5">
                  {viewSlip.staffName || (viewSlip as any).staff_name || 'Faculty Member'}
                </p>
                <p className="text-gray-500 font-mono text-[11px]">
                  Employee ID: {viewSlip.employeeId || (viewSlip as any).employee_id}
                </p>
                <p className="text-gray-500">
                  Designation: {(viewSlip as any).designation || 'Faculty'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Payment Info</span>
                <p className="text-gray-700 dark:text-gray-300 mt-0.5">
                  Pay Cycle: <strong className="font-mono">{viewSlip.month && viewSlip.year ? `${viewSlip.year}-${String(viewSlip.month).padStart(2, '0')}` : (viewSlip as any).payroll_month || '2026-10'}</strong>
                </p>
                <p className="text-gray-500 font-mono">
                  Ref: {viewSlip.id}
                </p>
                <p className="text-emerald-600 font-semibold">
                  Disbursed via Direct Transfer
                </p>
              </div>
            </div>

            {/* Earnings & Deductions Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Earnings */}
              <div className="border border-gray-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                <span className="font-bold text-emerald-700 dark:text-emerald-400 uppercase text-[10px] tracking-wider block border-b pb-1">
                  Gross Earnings
                </span>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Basic Pay</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-white">
                    ${Number(viewSlip.basicSalary ?? (viewSlip as any).basic_pay ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Allowances</span>
                  <span className="font-mono font-bold text-emerald-600">
                    +${Number(viewSlip.allowances || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-1.5 font-bold text-gray-900 dark:text-white">
                  <span>Total Gross</span>
                  <span className="font-mono">
                    ${(Number(viewSlip.basicSalary ?? (viewSlip as any).basic_pay ?? 0) + Number(viewSlip.allowances || 0)).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Deductions */}
              <div className="border border-gray-200 dark:border-slate-700 rounded-2xl p-4 space-y-2">
                <span className="font-bold text-rose-700 dark:text-rose-400 uppercase text-[10px] tracking-wider block border-b pb-1">
                  Statutory Deductions
                </span>
                <div className="flex justify-between text-gray-600 dark:text-gray-400">
                  <span>Tax & Insurance</span>
                  <span className="font-mono font-bold text-rose-600">
                    -${Number(viewSlip.deductions || 0).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-1.5 font-bold text-gray-900 dark:text-white">
                  <span>Total Deductions</span>
                  <span className="font-mono text-rose-600">
                    -${Number(viewSlip.deductions || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Net Payout Banner */}
            <div className="bg-slate-900 text-white p-4 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-400 block">Net Salary Disbursed</span>
                <span className="text-xs text-gray-300">Credited to employee registered bank account</span>
              </div>
              <div className="text-2xl font-bold font-mono text-emerald-400">
                ${Number(viewSlip.netSalary ?? (viewSlip as any).net_salary ?? (Number(viewSlip.basicSalary ?? 0) + Number(viewSlip.allowances ?? 0) - Number(viewSlip.deductions ?? 0))).toLocaleString()}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>Print Salary Slip</span>
              </button>
              <button
                type="button"
                onClick={() => setViewSlip(null)}
                className="px-5 py-2 bg-[#0B3D91] dark:bg-emerald-600 text-white text-xs font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HrPayrollPage;
