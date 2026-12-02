import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  GraduationCap, 
  CalendarCheck, 
  BookOpen, 
  Award, 
  Clock, 
  FileText, 
  Sparkles, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle,
  Download,
  Calendar,
  MessageSquare
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'assignments' | 'timetable' | 'results'>('overview');
  const [studentSubmissions, setStudentSubmissions] = useState<any[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoadingSubmissions(true);
        // Student ID: fallback to student Aryan id or user id
        const studentId = user?.id || 'stu-aryan-01';
        const res = await api.getStudentSubmissions(studentId);
        if (Array.isArray(res)) {
          setStudentSubmissions(res);
        } else if ((res as any)?.data && Array.isArray((res as any).data)) {
          setStudentSubmissions((res as any).data);
        }
      } catch (err) {
        console.warn('Could not load student submissions from API:', err);
      } finally {
        setLoadingSubmissions(false);
      }
    };
    fetchSubmissions();
  }, [user]);

  const studentInfo = {
    name: user?.full_name || 'Aarav Sharma',
    grade: 'Grade 10-A',
    rollNo: '12',
    admissionNo: 'ADM-2026-0042',
    house: 'Einstein Green',
    attendancePercent: 95.4,
    currentAverage: '91.8%',
    rank: '3rd of 42',
  };

  const todaySlots = [
    { period: 'Period 1', time: '08:30 - 09:15', subject: 'Advanced Mathematics', room: 'Room 204', teacher: 'Dr. Sarah Jenkins', status: 'Completed' },
    { period: 'Period 2', time: '09:20 - 10:05', subject: 'Physics & Lab', room: 'Physics Lab 2', teacher: 'Prof. Miller', status: 'Active Now' },
    { period: 'Period 3', time: '10:20 - 11:05', subject: 'English Literature', room: 'Room 102', teacher: 'Ms. Vance', status: 'Upcoming' },
    { period: 'Period 4', time: '11:10 - 11:55', subject: 'Computer Science', room: 'Computer Lab A', teacher: 'Mr. David Chen', status: 'Upcoming' },
  ];

  const pendingAssignments = [
    { id: 'asgn-1', title: 'Quadratic Polynomial Applications', subject: 'Mathematics', dueDate: 'Tomorrow, 5:00 PM', status: 'Pending', priority: 'High' },
    { id: 'asgn-2', title: 'Newtonian Optics Lab Experiment Report', subject: 'Physics', dueDate: 'Friday, 11:59 PM', status: 'Drafting', priority: 'Medium' },
    { id: 'asgn-3', title: 'Shakespeare Hamlet Soliloquy Essay', subject: 'English', dueDate: 'Next Monday', status: 'Submitted', priority: 'Low' },
  ];

  const termGrades = [
    { subject: 'Advanced Mathematics', score: 94, max: 100, grade: 'A+', remarks: 'Outstanding analytical proofs' },
    { subject: 'Physics & Thermodynamics', score: 91, max: 100, grade: 'A', remarks: 'Strong experimental work' },
    { subject: 'Chemistry', score: 88, max: 100, grade: 'A', remarks: 'Good stoichiometry foundation' },
    { subject: 'English Literature', score: 92, max: 100, grade: 'A+', remarks: 'Exceptional rhetorical depth' },
    { subject: 'Computer Science', score: 96, max: 100, grade: 'A+', remarks: 'Superb algorithm design' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header (Phase 5: Main Heading + Short Description + Action Buttons) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800">
              {studentInfo.grade} • Roll #{studentInfo.rollNo}
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {studentInfo.admissionNo}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] dark:text-white mt-1">
            Student Learning Dashboard
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Access your class schedule, attendance, assignments, and examination results.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <Link
            to="/ai-hub"
            className="inline-flex items-center space-x-2 px-3.5 py-2 bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-100 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-xl text-xs font-semibold transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>AI Study Tutor</span>
          </Link>
          <Link
            to="/timetable"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-[#0B1F3A] hover:bg-[#123B65] text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Full Timetable</span>
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Attendance Rate</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2">{studentInfo.attendancePercent}%</div>
          <div className="flex items-center space-x-1 text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
            <CheckCircle2 className="w-3 h-3" />
            <span>Eligible for Final Examinations</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Academic Average</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2">{studentInfo.currentAverage}</div>
          <div className="text-[11px] text-blue-700 dark:text-blue-400 mt-1 font-medium">
            Class Rank: {studentInfo.rank}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Active Coursework</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2">2 Tasks</div>
          <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
            1 due tomorrow by 5:00 PM
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Next Examination</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#0B1F3A] dark:text-white mt-2">12 Days</div>
          <div className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-medium">
            Term 2 Mid-Term Assessments
          </div>
        </div>
      </div>

      {/* Main Grid: Today's Schedule & Active Homework */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">Today's Class Schedule</h2>
              <p className="text-xs text-gray-500">Live lecture timetable and room assignments</p>
            </div>
            <Link to="/timetable" className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline">
              View Week →
            </Link>
          </div>

          <div className="space-y-3">
            {todaySlots.map((slot, idx) => (
              <div
                key={idx}
                className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                  slot.status === 'Active Now'
                    ? 'bg-blue-50/70 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800'
                    : 'bg-[#FAF7F0]/60 dark:bg-slate-800/50 border-[#E9DDCC] dark:border-slate-800'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold ${
                    slot.status === 'Active Now'
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}>
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-gray-900 dark:text-white">{slot.subject}</h3>
                    <p className="text-[11px] text-gray-500">{slot.room} • {slot.teacher}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-medium text-gray-700 dark:text-gray-300">{slot.time}</span>
                  <div>
                    <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      slot.status === 'Active Now'
                        ? 'bg-blue-200 text-blue-900 font-bold'
                        : slot.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400'
                    }`}>
                      {slot.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Assignments & Homework */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">Assignments & Coursework</h2>
              <p className="text-xs text-gray-500">Upcoming deliverables and homework deadlines</p>
            </div>
            <Link to="/assignments" className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline">
              All Tasks →
            </Link>
          </div>

          <div className="space-y-3">
            {pendingAssignments.map((task) => (
              <div
                key={task.id}
                className="p-3.5 rounded-2xl border border-[#E9DDCC] dark:border-slate-800 bg-[#FAF7F0]/40 dark:bg-slate-800/40 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{task.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                      {task.subject}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">Due: {task.dueDate}</p>
                </div>
                <div>
                  <Link
                    to="/assignments"
                    className="px-3 py-1.5 bg-[#0B1F3A] hover:bg-[#123B65] text-white text-xs font-semibold rounded-lg shadow-xs transition-all"
                  >
                    Submit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* LMS Graded Submissions & Feedback */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                LMS Coursework
              </span>
              <span className="text-xs text-gray-400">• Real-time Teacher Review</span>
            </div>
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white mt-1">Assignment Submissions & Teacher Feedback</h2>
            <p className="text-xs text-gray-500">Live feedback, scores, and letter grades evaluated by your teachers</p>
          </div>
          <Link
            to="/assignments"
            className="text-xs font-semibold text-blue-800 dark:text-blue-400 hover:underline"
          >
            All Submissions →
          </Link>
        </div>

        {studentSubmissions.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-[#FAF7F0]/40 dark:bg-slate-800/40 rounded-2xl border border-dashed border-[#E9DDCC] dark:border-slate-800">
            <FileText className="w-8 h-8 mx-auto text-gray-400 mb-2" />
            <p className="text-xs font-medium">No graded submissions recorded yet.</p>
            <p className="text-[11px] text-gray-400 mt-0.5">When your teachers evaluate and grade your submissions, feedback and marks will appear here.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF7F0] dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 font-semibold border-b border-[#E9DDCC] dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-4 rounded-l-xl">Assignment</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4">Marks Awarded</th>
                  <th className="py-2.5 px-4">Grade</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 rounded-r-xl">Teacher Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {studentSubmissions.map((sub: any) => (
                  <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">
                      {sub.assignment_title}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-600 dark:text-gray-300">
                      {sub.subject}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-gray-800 dark:text-gray-200">
                      {sub.marks_awarded !== null && sub.marks_awarded !== undefined ? (
                        <span>{sub.marks_awarded} <span className="text-gray-400 font-normal">/ {sub.max_marks}</span></span>
                      ) : (
                        <span className="text-gray-400 italic">Not graded</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {sub.grade ? (
                        <span className="px-2 py-0.5 rounded font-bold text-[11px] bg-emerald-100 text-emerald-900 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300">
                          {sub.grade}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-[11px]">--</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        sub.status === 'GRADED'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : sub.status === 'UNDER_REVIEW'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {sub.feedback ? (
                        <div className="flex items-start space-x-1.5 text-gray-700 dark:text-gray-300">
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span className="text-[11px] italic">"{sub.feedback}"</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-[11px]">Pending evaluation</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Examination Grades & Performance */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E9DDCC] dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A] dark:text-white">Recent Examination Results</h2>
            <p className="text-xs text-gray-500">Term 1 Official Grade Sheet & Evaluation</p>
          </div>
          <Link
            to="/examinations"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Report Card</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F0] dark:bg-slate-800/80 text-gray-600 dark:text-gray-300 font-semibold border-b border-[#E9DDCC] dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 rounded-l-xl">Subject</th>
                <th className="py-2.5 px-4">Score</th>
                <th className="py-2.5 px-4">Grade</th>
                <th className="py-2.5 px-4 rounded-r-xl">Faculty Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {termGrades.map((g, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">{g.subject}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-gray-800 dark:text-gray-200">{g.score} / {g.max}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded font-bold text-[11px] bg-emerald-100 text-emerald-900 border border-emerald-200">
                      {g.grade}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">{g.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

