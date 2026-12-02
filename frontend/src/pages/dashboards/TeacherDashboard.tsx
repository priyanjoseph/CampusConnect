import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { TeacherDashboardData } from '../../types';
import { 
  GraduationCap, 
  Clock, 
  CheckSquare, 
  BookOpen, 
  CheckCircle2, 
  Calendar, 
  FileCheck,
  UserPlus,
  Users,
  Copy,
  Check,
  AlertCircle,
  X,
  FileText,
  Download,
  Award,
  Sparkles,
  RefreshCw,
  ExternalLink
} from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [markedClasses, setMarkedClasses] = useState<Record<string, boolean>>({
    'Grade 8-A': true,
    'Grade 9-B': false,
    'Grade 10-A': false,
  });
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // 1. Student Direct Account Creation Modal State
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentFullName, setStudentFullName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [studentClass, setStudentClass] = useState('Grade 10');
  const [studentSection, setStudentSection] = useState('Section A');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [isCreatingStudent, setIsCreatingStudent] = useState(false);
  const [studentSuccess, setStudentSuccess] = useState<any | null>(null);
  const [studentError, setStudentError] = useState<string | null>(null);

  // 2. LMS Submission Review & Grade Modal State
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<any | null>(null);
  const [marksAwarded, setMarksAwarded] = useState<number>(85);
  const [selectedGrade, setSelectedGrade] = useState<string>('A');
  const [teacherFeedback, setTeacherFeedback] = useState<string>('');
  const [submissionStatus, setSubmissionStatus] = useState<string>('GRADED');
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  // General utilities
  const [copied, setCopied] = useState(false);

  const loadData = async () => {
    try {
      const res = await api.getTeacherDashboard();
      setData(res);
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleAttendance = (classNameKey: string) => {
    const newState = !markedClasses[classNameKey];
    setMarkedClasses({ ...markedClasses, [classNameKey]: newState });
    setActionNotice(
      newState
        ? `Attendance successfully marked for ${classNameKey}!`
        : `Attendance reopened for ${classNameKey}.`
    );
    setTimeout(() => setActionNotice(null), 3500);
  };

  // Helper: auto calculate letter grade from marks
  const calculateGrade = (marks: number, max: number = 100): string => {
    const pct = max > 0 ? (marks / max) * 100 : 0;
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B+';
    if (pct >= 60) return 'B';
    if (pct >= 50) return 'C';
    if (pct >= 40) return 'D';
    return 'F';
  };

  const handleMarksChange = (val: number) => {
    setMarksAwarded(val);
    const max = selectedSubmission?.max_marks || 100;
    setSelectedGrade(calculateGrade(val, max));
  };

  // Handler: Open Review & Grade Modal
  const handleOpenReviewModal = (sub: any) => {
    setSelectedSubmission(sub);
    const max = sub.max_marks || 100;
    const initialMarks = sub.marks_awarded !== undefined && sub.marks_awarded !== null ? sub.marks_awarded : 88;
    setMarksAwarded(initialMarks);
    setSelectedGrade(sub.grade || calculateGrade(initialMarks, max));
    setTeacherFeedback(sub.feedback || 'Good comprehension of quadratic calculus principles and proofs.');
    setSubmissionStatus(sub.status || 'GRADED');
    setGradeError(null);
    setReviewModalOpen(true);
  };

  // Handler: Save Grade
  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubmission) return;

    const max = selectedSubmission.max_marks || 100;
    if (marksAwarded < 0 || marksAwarded > max) {
      setGradeError(`Marks must be between 0 and ${max}.`);
      return;
    }

    setIsSavingGrade(true);
    setGradeError(null);
    try {
      await api.gradeSubmission(
        selectedSubmission.id,
        marksAwarded,
        teacherFeedback.trim(),
        selectedGrade,
        submissionStatus
      );
      setActionNotice(`Submission for ${selectedSubmission.student_name} graded successfully (${marksAwarded}/${max} - ${selectedGrade})!`);
      setTimeout(() => setActionNotice(null), 4000);
      setReviewModalOpen(false);
      loadData();
    } catch (err: any) {
      setGradeError(err.message || 'Failed to save grade and feedback.');
    } finally {
      setIsSavingGrade(false);
    }
  };

  // Handler: Create Student Account
  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingStudent(true);
    setStudentError(null);

    try {
      const res = await api.createStudentUser({
        full_name: studentFullName.trim(),
        email: studentEmail.trim(),
        phone: studentPhone.trim() || undefined,
        admission_number: admissionNumber.trim().toUpperCase(),
        class_name: studentClass,
        section: studentSection,
        academic_year: academicYear,
        date_of_birth: dateOfBirth || undefined,
        password: studentPassword.trim() || undefined,
      });

      setStudentSuccess(res);
      // Reset form fields
      setStudentFullName('');
      setStudentEmail('');
      setStudentPhone('');
      setAdmissionNumber('');
      setStudentPassword('');
      setDateOfBirth('');
      loadData();
    } catch (err: any) {
      setStudentError(err.message || 'Failed to create student account.');
    } finally {
      setIsCreatingStudent(false);
    }
  };

  const copyCredentials = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-8 h-8 border-4 border-[#1D2B20] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Teacher Profile Banner */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              Faculty / Classroom Teacher
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1D2B20] dark:text-white mt-1">Teacher Dashboard</h1>
          <p className="text-xs text-gray-500 dark:text-slate-400">Manage your classes, student accounts, attendance, and LMS assignment evaluations.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Requirement 1: Create Student Account Button */}
          <button
            onClick={() => {
              setIsStudentModalOpen(true);
              setStudentSuccess(null);
              setStudentError(null);
              const randAdm = 'ADM-2026-' + Math.floor(1000 + Math.random() * 9000);
              setAdmissionNumber(randAdm);
              const randPwd = 'Cc!' + Math.random().toString(36).slice(-8) + '9';
              setStudentPassword(randPwd);
            }}
            className="px-4 py-2 bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center space-x-2 shadow-xs transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create Student Account</span>
          </button>

          <button
            onClick={loadData}
            title="Refresh dashboard"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-300 text-xs rounded-xl flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="font-bold text-gray-500 cursor-pointer">×</button>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Today's Class Schedule</span>
            <Clock className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-[#1D2B20] dark:text-white mt-2">
            {data?.today_classes_count} Lectures
          </div>
          <div className="text-[11px] text-gray-500 mt-1">4 Academic Periods Assigned</div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Pending LMS Submissions</span>
            <FileCheck className="w-4 h-4 text-amber-700 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-extrabold text-[#1D2B20] dark:text-white mt-2">
            {data?.pending_grading_count} To Grade
          </div>
          <div className="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-1">
            Quadratic Equations & Induction Lab
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Enrolled Classroom Scope</span>
            <GraduationCap className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-extrabold text-[#1D2B20] dark:text-white mt-2">
            {data?.assigned_classes.length} Classes
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            {data?.assigned_classes.join(' • ')}
          </div>
        </div>
      </div>

      {/* Main Content Grid: Attendance + LMS Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Management */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <CheckSquare className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
              <h2 className="text-sm font-bold text-[#1D2B20] dark:text-white">Daily Classroom Attendance</h2>
            </div>
            <span className="text-xs font-semibold text-gray-500">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
          </div>

          <div className="space-y-3">
            {data?.quick_attendance_classes.map((cls) => {
              const isMarked = markedClasses[cls.class_name] ?? cls.marked;
              return (
                <div key={cls.class_name} className="p-3.5 rounded-2xl border border-gray-100 dark:border-slate-800 bg-[#FAF7F0] dark:bg-slate-800/60 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-gray-900 dark:text-white">{cls.class_name}</div>
                    <div className="text-[11px] text-gray-500">Total Enrolled: {cls.total_students} Students</div>
                  </div>
                  <button
                    onClick={() => toggleAttendance(cls.class_name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isMarked
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                        : 'bg-[#1B4332] text-white hover:bg-[#143326]'
                    }`}
                  >
                    {isMarked ? '✓ Attendance Marked' : 'Mark Attendance'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Requirement 2: LMS Submissions Review & Grade */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-emerald-800 dark:text-emerald-400" />
              <h2 className="text-sm font-bold text-[#1D2B20] dark:text-white">Student LMS Submissions & Grading</h2>
            </div>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
              Live Evaluation
            </span>
          </div>

          <div className="space-y-3">
            {data?.recent_submissions && data.recent_submissions.length > 0 ? (
              data.recent_submissions.map((sub: any, idx: number) => {
                const isGraded = sub.status === 'GRADED';
                return (
                  <div key={sub.id || idx} className="p-3.5 rounded-2xl border border-gray-100 dark:border-slate-800 bg-[#FAF7F0] dark:bg-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-gray-900 dark:text-white">{sub.student_name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {sub.class}
                        </span>
                        {isGraded ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            {sub.marks_awarded} / {sub.max_marks || 100} ({sub.grade || 'A'})
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Pending Grade
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-600 dark:text-gray-300 font-medium">{sub.assignment}</div>
                      {sub.feedback && (
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-400 italic">
                          Feedback: "{sub.feedback}"
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2.5 sm:self-center self-end">
                      <span className="text-[10px] text-gray-400 font-medium">{sub.time}</span>
                      {/* Fully Functional Review & Grade Button */}
                      <button
                        onClick={() => handleOpenReviewModal(sub)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                          isGraded
                            ? 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200'
                            : 'bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {isGraded ? 'Review / Regrade' : 'Review & Grade'}
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-gray-400 text-xs">
                No assignment submissions pending evaluation.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Create Student Account Modal (Requirement 1)                      */}
      {/* ========================================================================= */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Create Student Account
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Provision direct database login credentials with classroom access.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsStudentModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {studentSuccess ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl">
                  <div className="flex items-center space-x-2 text-emerald-800 dark:text-emerald-300 font-bold text-xs mb-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Student Account Created Successfully!</span>
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 mb-3">
                    The student can now log in immediately at <span className="font-semibold underline">/login</span>. Temporary credentials:
                  </p>
                  
                  <div className="p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Student Name:</span>
                      <span className="text-xs font-bold text-slate-800 dark:text-white">{studentSuccess.student.full_name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Admission Number:</span>
                      <span className="text-xs font-mono font-bold text-slate-800 dark:text-white">{studentSuccess.admission_number}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Class & Section:</span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-white">{studentSuccess.class_name} ({studentSuccess.section})</span>
                    </div>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Login Email:</span>
                      <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">{studentSuccess.student.email}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-gray-400 uppercase font-bold">Temporary Password:</span>
                      <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">{studentSuccess.temp_password}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3">
                    * The student will be prompted to set a permanent password upon first login.
                  </p>
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => copyCredentials(`Student Login Credentials:\nEmail: ${studentSuccess.student.email}\nPassword: ${studentSuccess.temp_password}\nAdmission No: ${studentSuccess.admission_number}\nClass: ${studentSuccess.class_name} (${studentSuccess.section})`)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied to Clipboard!' : 'Copy Credentials'}</span>
                  </button>
                  <button
                    onClick={() => setIsStudentModalOpen(false)}
                    className="flex-1 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateStudent} className="space-y-3.5">
                {studentError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-xl text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span>{studentError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Student Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Leo Alexander"
                    value={studentFullName}
                    onChange={(e) => setStudentFullName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="student@campusconnect.edu"
                      value={studentEmail}
                      onChange={(e) => setStudentEmail(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Admission Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ADM-2026-0045"
                      value={admissionNumber}
                      onChange={(e) => setAdmissionNumber(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Assigned Class *
                    </label>
                    <select
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 8">Grade 8</option>
                      <option value="Grade 7">Grade 7</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Section *
                    </label>
                    <select
                      value={studentSection}
                      onChange={(e) => setStudentSection(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    >
                      <option value="Section A">Section A</option>
                      <option value="Section B">Section B</option>
                      <option value="Section C">Section C</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Academic Year
                    </label>
                    <input
                      type="text"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="+1 (555) 000-0000"
                      value={studentPhone}
                      onChange={(e) => setStudentPhone(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Date of Birth (Optional)
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Initial Password *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="Set initial password"
                      value={studentPassword}
                      onChange={(e) => setStudentPassword(e.target.value)}
                      className="w-full pl-3.5 pr-20 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const rand = 'Cc!' + Math.random().toString(36).slice(-8) + '9';
                        setStudentPassword(rand);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 transition-colors cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-gray-500">
                  * Passwords will be cryptographically hashed. Temporary password change will be enforced on first login.
                </p>

                <div className="flex space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsStudentModalOpen(false)}
                    className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingStudent}
                    className="flex-1 py-2.5 bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
                  >
                    {isCreatingStudent ? 'Provisioning...' : 'Provision Student Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: LMS Submission Review & Grade Modal (Requirement 2)               */}
      {/* ========================================================================= */}
      {reviewModalOpen && selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 border border-[#EFE8DC] dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-2xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    LMS Submission Review & Grade
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Evaluate student answers, assess coursework, and record feedback.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="text-gray-400 hover:text-gray-700 dark:hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Student & Assignment Metadata Card */}
            <div className="mt-4 p-4 rounded-2xl bg-[#FAF8F5] dark:bg-slate-800/80 border border-[#EFE8DC] dark:border-slate-700 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Assignment:</span>
                  <h4 className="text-sm font-bold text-[#1D2B20] dark:text-white">{selectedSubmission.assignment}</h4>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  selectedSubmission.status === 'GRADED'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}>
                  {selectedSubmission.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-gray-200/60 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-gray-400 block text-[10px] font-semibold">Student Name</span>
                  <span className="font-bold text-gray-800 dark:text-gray-200">{selectedSubmission.student_name}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] font-semibold">Admission / ID</span>
                  <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{selectedSubmission.admission_number || selectedSubmission.student_id}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] font-semibold">Class & Section</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedSubmission.class}</span>
                </div>
                <div>
                  <span className="text-gray-400 block text-[10px] font-semibold">Submission Time</span>
                  <span className="text-gray-700 dark:text-gray-300">{selectedSubmission.time || 'On Time'}</span>
                </div>
              </div>
            </div>

            {/* Submitted Answer & File Section */}
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Submitted Answer & Written Work:
                </label>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 leading-relaxed max-h-40 overflow-y-auto">
                  {selectedSubmission.submission_text || 'No written submission text provided. Please review attached file.'}
                </div>
              </div>

              {selectedSubmission.file_url && (
                <div className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <FileText className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                    <div>
                      <div className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                        {selectedSubmission.file_name || 'Student_Assignment_Submission.pdf'}
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400">PDF Document • Uploaded Attachment</span>
                    </div>
                  </div>
                  <a
                    href={selectedSubmission.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1 bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 rounded-lg text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 flex items-center space-x-1 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              )}
            </div>

            {/* Grading Form */}
            <form onSubmit={handleSaveGrade} className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
              {gradeError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 rounded-xl text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{gradeError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Marks Awarded (Max: {selectedSubmission.max_marks || 100}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={selectedSubmission.max_marks || 100}
                    value={marksAwarded}
                    onChange={(e) => handleMarksChange(Number(e.target.value))}
                    className="w-full px-3.5 py-2 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Grade Awarded *
                  </label>
                  <select
                    value={selectedGrade}
                    onChange={(e) => setSelectedGrade(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="A+">A+ (Outstanding)</option>
                    <option value="A">A (Excellent)</option>
                    <option value="B+">B+ (Very Good)</option>
                    <option value="B">B (Good)</option>
                    <option value="C">C (Satisfactory)</option>
                    <option value="D">D (Pass)</option>
                    <option value="F">F (Needs Improvement)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Submission Status
                  </label>
                  <select
                    value={submissionStatus}
                    onChange={(e) => setSubmissionStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  >
                    <option value="GRADED">GRADED (Approved)</option>
                    <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                    <option value="RETURNED">RETURNED (Needs Revision)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Teacher Feedback & Evaluation Remarks *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Provide constructive feedback for the student..."
                  value={teacherFeedback}
                  onChange={(e) => setTeacherFeedback(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingGrade}
                  className="flex-1 py-2.5 bg-[#1B4332] hover:bg-[#143326] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold rounded-xl disabled:opacity-50 transition-colors shadow-xs cursor-pointer"
                >
                  {isSavingGrade ? 'Saving Grade...' : 'Save Grade & Send Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
