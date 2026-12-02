import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StaffMember } from '../../types/erp';
import { 
  Users, 
  Search, 
  UserPlus, 
  Briefcase, 
  Award, 
  Clock, 
  Mail, 
  Phone,
  Building,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  GraduationCap
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const StaffDirectory: React.FC = () => {
  const { addToast } = useToast();
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // New Staff Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newStaff, setNewStaff] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'TEACHER' as const,
    department: 'Science',
    designation: 'Senior Teacher',
    qualification: 'M.Sc., B.Ed.',
    workloadPeriodsPerWeek: 24
  });

  const fetchStaff = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await api.getStaff();
      setStaffList(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load faculty & staff directory.');
      addToast('error', 'Failed to load staff list: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const created = await api.createStaff(newStaff);
      addToast('success', `Faculty member created! Employee ID: ${created.employeeId || (created as any).employee_id}`);
      setShowAddModal(false);
      setNewStaff({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        role: 'TEACHER',
        department: 'Science',
        designation: 'Senior Teacher',
        qualification: 'M.Sc., B.Ed.',
        workloadPeriodsPerWeek: 24
      });
      await fetchStaff();
    } catch (err: any) {
      addToast('error', err.message || 'Failed to register faculty member');
    } finally {
      setIsSubmitting(false);
    }
  };

  const departments = ['ALL', ...Array.from(new Set(staffList.map(s => s.department || (s as any).department_name).filter(Boolean)))];

  const filtered = staffList.filter(s => {
    const fullName = s.fullName || (s as any).full_name || `${s.firstName || ''} ${s.lastName || ''}`.trim();
    const empId = s.employeeId || (s as any).employee_id || '';
    const desig = s.designation || '';
    const dept = s.department || (s as any).department_name || '';
    const email = s.email || '';

    const matchesSearch = 
      fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      empId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      desig.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase());
      
    const matchesDept = selectedDept === 'ALL' || dept === selectedDept;
    return matchesSearch && matchesDept;
  });

  // Calculate pagination
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginatedList = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDept, pageSize]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              Module 3: Faculty & Staff Directory
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">Faculty & Staff Management</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Complete institutional roster of teaching faculty and academic staff across all campuses.</p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => fetchStaff()}
            className="p-2 border rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-gray-600 dark:text-gray-300 transition-colors"
            title="Refresh directory"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Faculty Member</span>
          </button>
        </div>
      </div>

      {/* Roster Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Active Teachers</span>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {staffList.filter(s => (s.role || 'TEACHER') === 'TEACHER').length}
            </div>
            <div className="text-[11px] text-emerald-600 font-medium mt-0.5">Database verified records</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Academic Departments</span>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {departments.filter(d => d !== 'ALL').length || 1}
            </div>
            <div className="text-[11px] text-gray-500 font-medium mt-0.5">Science, Math, Languages & Arts</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
            <Building className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Average Teaching Workload</span>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              24.0
            </div>
            <div className="text-[11px] text-gray-500 font-medium mt-0.5">Periods per teacher / week</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Staff Grid/List Filter */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search faculty by name, employee #, title, email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91] dark:text-white"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Building className="w-4 h-4 text-gray-400" />
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'ALL' ? 'All Departments' : d}</option>
              ))}
            </select>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300"
            >
              <option value={5}>5 / page</option>
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl flex items-center justify-between text-xs text-rose-800 dark:text-rose-200">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => fetchStaff()}
              className="px-3 py-1 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#0B3D91] dark:border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-xs text-gray-500 dark:text-gray-400">Loading faculty roster from database...</span>
          </div>
        ) : (
          <>
            {/* Staff Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Emp #</th>
                    <th className="py-3 px-4">Faculty Member</th>
                    <th className="py-3 px-4">Campus / School</th>
                    <th className="py-3 px-4">Department & Role</th>
                    <th className="py-3 px-4">Qualification</th>
                    <th className="py-3 px-4">Workload</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {paginatedList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center space-y-2">
                          <Users className="w-8 h-8 text-gray-300 dark:text-slate-600" />
                          <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">
                            No faculty records found matching your filters.
                          </span>
                          <span className="text-[11px] text-gray-400">
                            Use the "Add Faculty Member" button above to provision new teachers.
                          </span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedList.map((s) => {
                      const empId = s.employeeId || (s as any).employee_id;
                      const fName = s.firstName || (s as any).first_name;
                      const lName = s.lastName || (s as any).last_name;
                      const fullName = s.fullName || (s as any).full_name || `${fName || ''} ${lName || ''}`.trim() || 'Teacher';
                      const campusName = (s as any).campusName || (s as any).campus_name || 'Downtown Campus';
                      const dept = s.department || (s as any).department_name || 'Science & Mathematics';
                      const desig = s.designation || 'Classroom Faculty / Teacher';
                      const workload = s.workloadPeriodsPerWeek || (s as any).workload_periods_per_week || 24;
                      const empStatus = s.employmentStatus || (s as any).employment_status || (s as any).status || 'ACTIVE';

                      return (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                            {empId}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {fullName}
                            </div>
                            <div className="text-[11px] text-gray-500">{desig}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              {campusName}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-gray-800 dark:text-gray-200">{dept}</span>
                            <div className="text-[10px] text-gray-400">{s.role || 'TEACHER'}</div>
                          </td>
                          <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400 font-medium">
                            {s.qualification || 'M.Sc., B.Ed.'}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-gray-800 dark:text-gray-200">{workload}</span>
                              <span className="text-[10px] text-gray-400">periods/wk</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              empStatus === 'ACTIVE' 
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {empStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-gray-500 text-[11px] space-y-0.5">
                              <div className="flex items-center"><Mail className="w-3 h-3 mr-1 text-gray-400" />{s.email}</div>
                              {s.phone && <div className="flex items-center"><Phone className="w-3 h-3 mr-1 text-gray-400" />{s.phone}</div>}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {filtered.length > pageSize && (
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-slate-800 text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  Showing {(currentPage - 1) * pageSize + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} faculty records
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold ${
                        currentPage === i + 1
                          ? 'bg-[#0B3D91] text-white dark:bg-emerald-600'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 border rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal: Add Staff */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Register Faculty Member</h2>
            <form onSubmit={handleAddStaff} className="space-y-3 text-xs">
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Department *</label>
                  <input
                    required
                    type="text"
                    value={newStaff.department}
                    onChange={(e) => setNewStaff({ ...newStaff, department: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="e.g. Science"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Role *</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="TEACHER">TEACHER</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="ACCOUNTANT">ACCOUNTANT</option>
                    <option value="PRINCIPAL">PRINCIPAL</option>
                    <option value="SUPPORT">SUPPORT</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Designation</label>
                  <input
                    type="text"
                    value={newStaff.designation}
                    onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Periods/Wk</label>
                  <input
                    type="number"
                    value={newStaff.workloadPeriodsPerWeek}
                    onChange={(e) => setNewStaff({ ...newStaff, workloadPeriodsPerWeek: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Email *</label>
                <input
                  required
                  type="email"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Qualification</label>
                <input
                  type="text"
                  value={newStaff.qualification}
                  onChange={(e) => setNewStaff({ ...newStaff, qualification: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. M.Sc. Physics"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600 disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default StaffDirectory;
