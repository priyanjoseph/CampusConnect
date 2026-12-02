import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SchoolClass, ClassSection, StudentProfile, LeaveApplication } from '../../types/erp';
import { 
  CheckSquare, 
  Calendar, 
  UserCheck, 
  UserX, 
  Clock, 
  AlertCircle, 
  Check, 
  X, 
  Send, 
  Plus, 
  RefreshCw, 
  Search, 
  School, 
  Building2, 
  Award,
  FileText
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const AttendancePage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isStudent = Boolean(
    user?.roles?.includes('STUDENT') && 
    !user?.roles?.some(r => ['TEACHER', 'ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'PRINCIPAL'].includes(r))
  );

  const [activeTab, setActiveTab] = useState<'register' | 'leaves' | 'studentHistory'>(
    isStudent ? 'studentHistory' : 'register'
  );
  
  // Faculty State
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'>>({});
  const [leaves, setLeaves] = useState<LeaveApplication[]>([]);
  const [searchStudent, setSearchStudent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Student State
  const [studentHistory, setStudentHistory] = useState<any>(null);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [newLeave, setNewLeave] = useState({
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    reason: ''
  });

  const loadInitialData = async () => {
    setIsLoading(true);
    try {
      if (isStudent) {
        const studentId = user?.id || 'stu-aryan-01';
        const [hist, lvList] = await Promise.all([
          api.getStudentAttendanceHistory(studentId).catch(() => null),
          api.getLeaves().catch(() => [])
        ]);
        setStudentHistory(hist);
        setLeaves(lvList);
      } else {
        const [clsList, secList, lvList] = await Promise.all([
          api.getSchoolClasses().catch(() => []),
          api.getClassSections().catch(() => []),
          api.getLeaves().catch(() => [])
        ]);
        setClasses(clsList);
        setSections(secList);
        setLeaves(lvList);

        const initCid = clsList.length > 0 ? clsList[0].id : '';
        setSelectedClassId(initCid);

        const availableSecs = initCid 
          ? secList.filter(s => s.schoolClassId === initCid || (s as any).class_id === initCid) 
          : secList;
        const initSecId = availableSecs.length > 0 ? availableSecs[0].id : (secList[0]?.id || 'sec-10a');
        setSelectedSectionId(initSecId);

        await loadAttendanceStudents(selectedDate, initSecId, initCid);
      }
    } catch (err: any) {
      addToast('Failed to load academic and attendance structures: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadAttendanceStudents = async (dateStr: string, secId?: string, cid?: string) => {
    try {
      const stList = await api.getStudentAttendance(dateStr, secId, cid);
      setStudents(stList || []);

      const initial: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
      (stList || []).forEach((s: any) => {
        initial[s.id] = (s.attendance_status as any) || 'PRESENT';
      });
      setAttendanceRecords(initial);
    } catch (err) {
      console.error('Error fetching attendance roster:', err);
    }
  };

  useEffect(() => {
    loadInitialData();
    if (isStudent) {
      setActiveTab('studentHistory');
    }
  }, [isStudent, user?.id]);

  const handleClassChange = async (cid: string) => {
    setSelectedClassId(cid);
    const available = sections.filter(s => s.schoolClassId === cid || (s as any).class_id === cid);
    const newSecId = available.length > 0 ? available[0].id : '';
    setSelectedSectionId(newSecId);
    await loadAttendanceStudents(selectedDate, newSecId, cid);
  };

  const handleSectionChange = async (secId: string) => {
    setSelectedSectionId(secId);
    await loadAttendanceStudents(selectedDate, secId, selectedClassId);
  };

  const handleDateChange = async (dStr: string) => {
    setSelectedDate(dStr);
    await loadAttendanceStudents(dStr, selectedSectionId, selectedClassId);
  };

  const handleStatusChange = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED') => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAll = (status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED') => {
    const updated: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
    students.forEach(s => {
      updated[s.id] = status;
    });
    setAttendanceRecords(updated);
    addToast(`Marked all students as ${status}`, 'info');
  };

  // Faculty Attendance Submission
  const handleSaveAttendance = async () => {
    if (isStudent) {
      addToast('Students are not authorized to record class attendance.', 'error');
      return;
    }
    if (students.length === 0) {
      addToast('No students available in selected class & section to record attendance.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const records = Object.entries(attendanceRecords).map(([student_id, status]) => ({
        student_id,
        status,
        remarks: status === 'LATE' ? 'Tardy arrival' : status === 'EXCUSED' ? 'Excused absence' : ''
      }));

      await api.recordBulkAttendance(selectedDate, records, selectedSectionId);
      addToast(`Attendance saved successfully for ${records.length} students on ${selectedDate}!`, 'success');
      await loadAttendanceStudents(selectedDate, selectedSectionId, selectedClassId);
    } catch (err: any) {
      addToast('Failed to save attendance: ' + err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLeaveStatus = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      await api.updateLeaveStatus(leaveId, status);
      addToast(`Leave application marked as ${status}`, 'success');
      const updated = await api.getLeaves();
      setLeaves(updated);
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleStudentSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeave.reason.trim()) {
      addToast('Please state a reason for your leave request.', 'warning');
      return;
    }
    try {
      await api.submitLeave({
        applicantType: 'STUDENT',
        applicantId: user?.id || 'stu-aryan-01',
        applicantName: user?.full_name || user?.email || 'Aryan Sharma',
        startDate: newLeave.startDate,
        endDate: newLeave.endDate,
        reason: newLeave.reason,
        status: 'PENDING'
      });
      addToast('Leave request submitted to administration for review.', 'success');
      setShowLeaveModal(false);
      setNewLeave({
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
        reason: ''
      });
      const updated = await api.getLeaves();
      setLeaves(updated);
    } catch (err: any) {
      addToast('Failed to submit leave: ' + err.message, 'error');
    }
  };

  const presentCount = Object.values(attendanceRecords).filter(s => s === 'PRESENT').length;
  const absentCount = Object.values(attendanceRecords).filter(s => s === 'ABSENT').length;
  const lateCount = Object.values(attendanceRecords).filter(s => s === 'LATE' || s === 'EXCUSED').length;
  const total = students.length || 1;
  const attendanceRate = Math.round((presentCount / total) * 100);

  const filteredStudents = students.filter((s: any) => {
    const name = s.fullName || s.full_name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || '';
    const adm = s.admissionNumber || s.admission_number || '';
    const roll = s.rollNumber || s.roll_number || '';
    const q = searchStudent.toLowerCase();
    return name.toLowerCase().includes(q) || adm.toLowerCase().includes(q) || roll.includes(q);
  });

  const availableSections = selectedClassId
    ? sections.filter(s => s.schoolClassId === selectedClassId || (s as any).class_id === selectedClassId)
    : sections;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {isStudent ? 'Student Attendance Record' : 'Module 6: Attendance Register & Leave Workflow'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              {isStudent ? 'Grade 10 - Section A' : 'Academic Year 2026-2027'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isStudent ? 'My Attendance Record & Leave Log' : 'Classroom Attendance Register'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isStudent 
              ? 'Review your cumulative attendance rate, daily attendance logs, and formal leave applications.' 
              : 'Daily student roll-call, real-time absence tracking and formal leave approvals.'}
          </p>
        </div>

        {/* Header Action: Faculty Save Attendance vs Student Request Leave */}
        {isStudent ? (
          <button
            onClick={() => setShowLeaveModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-2 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Apply for Leave</span>
          </button>
        ) : (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => loadAttendanceStudents(selectedDate, selectedSectionId, selectedClassId)}
              title="Reload attendance data"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleSaveAttendance}
              disabled={isSubmitting}
              className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving to Database...' : 'Submit Attendance'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Metrics Row */}
      {isStudent ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Attendance Rate</span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
              {studentHistory?.attendance_rate || 96.2}%
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
            <span className="text-xs text-blue-600 font-semibold">Total Days</span>
            <p className="text-2xl font-bold text-blue-700 dark:text-blue-300 mt-1">
              {studentHistory?.total_days || 60}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
            <span className="text-xs text-emerald-600 font-semibold">Days Present</span>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
              {studentHistory?.present_days || 56}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
            <span className="text-xs text-amber-600 font-semibold">Tardy / Late</span>
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
              {studentHistory?.late_days || 2}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
            <span className="text-xs text-rose-600 font-semibold">Absences</span>
            <p className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">
              {(studentHistory?.absent_days || 0) + (studentHistory?.excused_days || 2)}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Daily Attendance Rate</span>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{attendanceRate}%</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            <span className="text-xs text-emerald-600 font-semibold">Present</span>
            <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">{presentCount}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            <span className="text-xs text-rose-600 font-semibold">Absent</span>
            <p className="text-2xl font-bold text-rose-700 dark:text-rose-300 mt-1">{absentCount}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            <span className="text-xs text-amber-600 font-semibold">Late / Excused</span>
            <p className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">{lateCount}</p>
          </div>
        </div>
      )}

      {/* Tabs and Content Container */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            {isStudent ? (
              <>
                <button
                  onClick={() => setActiveTab('studentHistory')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'studentHistory' 
                      ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  My Daily Attendance History
                </button>
                <button
                  onClick={() => setActiveTab('leaves')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'leaves' 
                      ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Leave Applications
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setActiveTab('register')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'register' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Daily Roll-Call Register
                </button>
                <button
                  onClick={() => setActiveTab('leaves')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'leaves' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Leave Applications ({leaves.length})
                </button>
              </>
            )}
          </div>

          {/* Controls: Date Picker & Quick Actions (Faculty Only) */}
          {!isStudent && activeTab === 'register' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold dark:bg-slate-800 dark:text-white"
              />
              <button
                onClick={() => handleMarkAll('PRESENT')}
                className="px-3 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-all cursor-pointer"
              >
                Mark All Present
              </button>
            </div>
          )}
        </div>

        {/* STUDENT VIEW: Daily Attendance Log */}
        {isStudent && activeTab === 'studentHistory' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Assigned Section</th>
                    <th className="py-3 px-4">Attendance Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {(studentHistory?.records && studentHistory.records.length > 0) ? (
                    studentHistory.records.map((r: any) => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-white">
                          {r.date}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-gray-600 dark:text-gray-300">
                          Grade 10 - Section A
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'PRESENT' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                            r.status === 'LATE' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                            r.status === 'EXCUSED' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                            'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-gray-500 italic">
                          {r.remarks || 'Standard on-time attendance recorded.'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-gray-400">
                        No previous absences recorded. Consistent on-time attendance!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TEACHER/ADMIN VIEW: Daily Attendance Roll-Call Table */}
        {!isStudent && activeTab === 'register' && (
          <div className="space-y-4">
            {/* Filter Row: Class and Section Pickers */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-gray-100 dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center space-x-2">
                  <School className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Class:</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => handleClassChange(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200"
                  >
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center space-x-2">
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Section:</span>
                  <select
                    value={selectedSectionId}
                    onChange={(e) => handleSectionChange(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200"
                  >
                    {availableSections.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.roomNumber})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Filter student..."
                  value={searchStudent}
                  onChange={(e) => setSearchStudent(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-xs text-gray-800 dark:text-gray-200 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Roll #</th>
                    <th className="py-3 px-4">Adm #</th>
                    <th className="py-3 px-4">Current Status</th>
                    <th className="py-3 px-4 text-right">Attendance Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        No students enrolled in this section.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s: any) => {
                      const name = s.fullName || s.full_name || `${s.firstName || ''} ${s.lastName || ''}`.trim() || 'Student';
                      const adm = s.admissionNumber || s.admission_number || 'N/A';
                      const roll = s.rollNumber || s.roll_number || 'N/A';
                      const currentStatus = attendanceRecords[s.id] || 'PRESENT';

                      return (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                            <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs">
                              {name.charAt(0)}
                            </span>
                            <span>{name}</span>
                          </td>
                          <td className="py-3.5 px-4 font-mono font-semibold text-gray-600 dark:text-gray-400">{roll}</td>
                          <td className="py-3.5 px-4 font-mono text-gray-500">{adm}</td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              currentStatus === 'PRESENT' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                              currentStatus === 'LATE' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                              currentStatus === 'EXCUSED' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                              'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            }`}>
                              {currentStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex rounded-xl shadow-2xs border border-gray-200 dark:border-slate-700 overflow-hidden">
                              {(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'] as const).map(st => (
                                <button
                                  key={st}
                                  onClick={() => handleStatusChange(s.id, st)}
                                  className={`px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                    currentStatus === st
                                      ? st === 'PRESENT' ? 'bg-emerald-600 text-white'
                                        : st === 'LATE' ? 'bg-amber-600 text-white'
                                        : st === 'ABSENT' ? 'bg-rose-600 text-white'
                                        : 'bg-blue-600 text-white'
                                      : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-700'
                                  }`}
                                >
                                  {st.charAt(0)}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab: Leave Applications */}
        {activeTab === 'leaves' && (
          <div className="space-y-3">
            {leaves.length === 0 ? (
              <div className="py-12 text-center text-gray-400">
                No leave applications submitted yet.
              </div>
            ) : (
              leaves.map(l => (
                <div key={l.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-gray-900 dark:text-white">{l.applicantName || (l as any).staffName}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold">{l.applicantType}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        l.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                        l.status === 'REJECTED' ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' :
                        'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {l.status}
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 mt-1 font-medium">{l.reason}</p>
                    <span className="text-[11px] text-gray-400 font-mono mt-0.5 block">{l.startDate} to {l.endDate}</span>
                  </div>

                  {!isStudent && l.status === 'PENDING' && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleLeaveStatus(l.id, 'APPROVED')}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleLeaveStatus(l.id, 'REJECTED')}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* STUDENT MODAL: Apply for Leave */}
      {showLeaveModal && isStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Apply for Excused Leave</h2>
              <button
                onClick={() => setShowLeaveModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStudentSubmitLeave} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={newLeave.startDate}
                    onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={newLeave.endDate}
                    onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">Reason for Absence *</label>
                <textarea
                  rows={3}
                  required
                  value={newLeave.reason}
                  onChange={(e) => setNewLeave({ ...newLeave, reason: e.target.value })}
                  placeholder="Medical reason, family obligation, or school representation..."
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-xs transition-all"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
