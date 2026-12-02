import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Examination, 
  ExamSchedule, 
  ExamMark, 
  ReportCard, 
  StudentProfile, 
  AcademicSubject,
  ClassSection,
  SchoolClass
} from '../../types/erp';
import { 
  Award, 
  Calendar, 
  FileText, 
  CheckCircle, 
  Plus, 
  Search, 
  Printer, 
  Sparkles, 
  X, 
  Layers, 
  Clock, 
  MapPin, 
  GraduationCap, 
  AlertCircle 
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const ExaminationsPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isStudent = Boolean(
    user?.roles?.includes('STUDENT') && 
    !user?.roles?.some(r => ['TEACHER', 'ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'PRINCIPAL'].includes(r))
  );

  const [activeTab, setActiveTab] = useState<'exams' | 'schedules' | 'marks' | 'studentTimetable' | 'studentReportCard'>(
    isStudent ? 'studentTimetable' : 'exams'
  );
  
  const [exams, setExams] = useState<Examination[]>([]);
  const [schedules, setSchedules] = useState<ExamSchedule[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [marks, setMarks] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Student Specific State
  const [myReportCard, setMyReportCard] = useState<ReportCard | null>(null);
  const [loadingMyReport, setLoadingMyReport] = useState(false);

  // Teacher/Admin: Report Card Modal
  const [reportCard, setReportCard] = useState<ReportCard | null>(null);
  const [loadingReportCard, setLoadingReportCard] = useState(false);

  // Teacher/Admin: New Exam Modal
  const [showExamModal, setShowExamModal] = useState(false);
  const [newExam, setNewExam] = useState({
    name: 'Term 1 Midterm Examinations',
    examType: 'MID_TERM',
    startDate: '2026-10-01',
    endDate: '2026-10-10',
    academicYearId: 'ay-2026',
    isPublished: true
  });

  // Teacher/Admin: New Schedule Modal
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    examinationId: '',
    classId: '',
    sectionId: '',
    subjectId: '',
    examDate: '2026-10-12',
    startTime: '09:00:00',
    endTime: '12:00:00',
    roomNumber: 'Exam Hall A',
    maxMarks: 100,
    passingMarks: 40
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [exList, scList, stList, subList, secList, clsList] = await Promise.all([
        api.getExaminations().catch(() => []),
        api.getExamSchedules().catch(() => []),
        api.getStudents().catch(() => []),
        api.getAcademicSubjects().catch(() => []),
        api.getClassSections().catch(() => []),
        api.getSchoolClasses().catch(() => [])
      ]);
      setExams(exList);
      setSchedules(scList);
      setStudents(stList);
      setSubjects(subList);
      setSections(secList);
      setClasses(clsList);

      if (scList.length > 0) {
        setSelectedScheduleId(scList[0].id);
        await loadMarksForSchedule(scList[0].id);
      }

      if (exList.length > 0 && secList.length > 0 && subList.length > 0) {
        setNewSchedule(prev => ({
          ...prev,
          examinationId: prev.examinationId || exList[0].id,
          classId: prev.classId || (clsList[0]?.id || ''),
          sectionId: prev.sectionId || secList[0].id,
          subjectId: prev.subjectId || subList[0].id
        }));
      }

      // If student, load their own report card automatically
      if (isStudent && user) {
        const studentId = user.id || 'stu-aryan-01';
        try {
          const rc = await api.getReportCard(studentId);
          setMyReportCard(rc);
        } catch {
          // ignore
        }
      }
    } catch (err: any) {
      addToast('Failed to load examination data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMarksForSchedule = async (scheduleId: string) => {
    try {
      const mList = await api.getExamMarks(scheduleId);
      const mRecord: Record<string, number> = {};
      mList.forEach((m: any) => {
        const sId = m.studentId || m.student_id;
        const score = m.marksObtained !== undefined ? m.marksObtained : m.marks_obtained;
        mRecord[sId] = Number(score);
      });
      setMarks(mRecord);
    } catch (err) {
      // Empty
    }
  };

  useEffect(() => {
    loadData();
    if (isStudent) {
      setActiveTab('studentTimetable');
    }
  }, [isStudent, user?.id]);

  const handleScheduleChange = async (scheduleId: string) => {
    setSelectedScheduleId(scheduleId);
    await loadMarksForSchedule(scheduleId);
  };

  const handleSaveMarks = async () => {
    if (!selectedScheduleId) return;
    try {
      const marksPayload = Object.entries(marks).map(([student_id, marks_obtained]) => ({
        exam_schedule_id: selectedScheduleId,
        student_id,
        marks_obtained: Number(marks_obtained)
      }));
      await api.recordExamMarks(marksPayload);
      addToast(`Recorded examination marks for ${marksPayload.length} students!`, 'success');
      await loadMarksForSchedule(selectedScheduleId);
    } catch (err: any) {
      addToast('Failed to save marks: ' + err.message, 'error');
    }
  };

  const handleViewReportCard = async (studentId: string) => {
    setLoadingReportCard(true);
    try {
      const rc = await api.getReportCard(studentId);
      setReportCard(rc);
    } catch (err: any) {
      addToast('Failed to generate report card: ' + err.message, 'error');
    } finally {
      setLoadingReportCard(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newExam.endDate < newExam.startDate) {
      addToast('End date cannot precede the start date.', 'warning');
      return;
    }
    try {
      await api.createExamination(newExam);
      addToast('New examination cycle created successfully!', 'success');
      setShowExamModal(false);
      loadData();
    } catch (err: any) {
      addToast('Failed to create examination: ' + err.message, 'error');
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newSchedule.startTime >= newSchedule.endTime) {
      addToast('Exam start time must precede end time.', 'warning');
      return;
    }
    if (newSchedule.passingMarks > newSchedule.maxMarks) {
      addToast('Passing marks cannot exceed maximum marks.', 'warning');
      return;
    }
    try {
      const selectedSub = subjects.find(s => s.id === newSchedule.subjectId);
      const payload = {
        ...newSchedule,
        subjectName: selectedSub?.name || 'Academic Subject'
      };
      await api.createExamSchedule(payload);
      addToast('Exam slot successfully scheduled and added to timetable!', 'success');
      setShowScheduleModal(false);
      loadData();
    } catch (err: any) {
      addToast('Failed to schedule exam: ' + err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
              {isStudent ? 'Student Academic Record' : 'Module 8: Examinations & Grading Engine'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              {isStudent ? 'Grade 10 - Section A' : 'Academic Year 2026-2027'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isStudent ? 'Examinations & Performance Transcripts' : 'Examinations & Report Cards'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isStudent 
              ? 'View official published examination timetables, seat hall locations, subject evaluations, and verified transcripts.' 
              : 'Configure exam cycles, manage subject schedules, record test marks and generate official institutional report cards.'}
          </p>
        </div>

        {/* Action Buttons: Faculty / Admin Only */}
        {!isStudent && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowScheduleModal(true)}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition-all shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Exam</span>
            </button>
            <button
              onClick={() => setShowExamModal(true)}
              className="px-4 py-2.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <Award className="w-4 h-4" />
              <span>New Exam Cycle</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Tabs Container */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-5 shadow-xs">
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 border-b border-gray-100 dark:border-slate-800 pb-4 overflow-x-auto">
          {isStudent ? (
            <>
              <button
                onClick={() => setActiveTab('studentTimetable')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'studentTimetable' 
                    ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                Published Exam Timetable ({schedules.length})
              </button>
              <button
                onClick={() => setActiveTab('studentReportCard')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'studentReportCard' 
                    ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                My Report Card & Transcripts
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setActiveTab('exams')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'exams' 
                    ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                Exam Cycles ({exams.length})
              </button>
              <button
                onClick={() => setActiveTab('schedules')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'schedules' 
                    ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                Master Schedules ({schedules.length})
              </button>
              <button
                onClick={() => setActiveTab('marks')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  activeTab === 'marks' 
                    ? 'bg-[#0B3D91] text-white dark:bg-emerald-600 shadow-xs' 
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                Marks Recording & Grade Calculation
              </button>
            </>
          )}
        </div>

        {/* STUDENT TAB 1: Published Exam Timetable */}
        {isStudent && activeTab === 'studentTimetable' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 rounded-2xl text-xs text-blue-900 dark:text-blue-300">
              <span className="font-semibold flex items-center space-x-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>Active Timetable for Grade 10 - Section A (Mid-Term 2026)</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                Official Schedule
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Exam Date</th>
                    <th className="py-3 px-4">Time Slot</th>
                    <th className="py-3 px-4">Hall / Venue</th>
                    <th className="py-3 px-4">Max Marks</th>
                    <th className="py-3 px-4">Passing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {schedules.map((sc: any) => (
                    <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                        <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{sc.subjectName || sc.subject_name || sc.subjectId}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-gray-700 dark:text-gray-300">
                        {sc.examDate || sc.exam_date}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-gray-600 dark:text-gray-400">
                        {(sc.startTime || sc.start_time || '09:00:00').substring(0, 5)} - {(sc.endTime || sc.end_time || '12:00:00').substring(0, 5)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px] flex items-center space-x-1 w-fit">
                          <MapPin className="w-3 h-3 text-slate-500" />
                          <span>{sc.roomNumber || sc.room_number || 'Exam Hall A'}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-white">
                        {sc.maxMarks || sc.max_marks || 100}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                        {sc.passingMarks || sc.passing_marks || 40}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* STUDENT TAB 2: My Report Card */}
        {isStudent && activeTab === 'studentReportCard' && (
          <div className="space-y-5">
            {myReportCard ? (
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-3xl p-6 border border-gray-100 dark:border-slate-700 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-700 pb-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-600 font-bold">
                      Institutional Examination Transcript
                    </span>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">
                      {myReportCard.studentName}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Admission Number: <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">{myReportCard.admissionNumber}</span> • {myReportCard.classGrade} ({myReportCard.section})
                    </p>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="text-right">
                      <div className="text-xs text-gray-400">Cumulative GPA</div>
                      <div className="text-2xl font-bold font-mono text-[#0B3D91] dark:text-emerald-400">
                        {myReportCard.overallGpa} / 4.0
                      </div>
                    </div>
                    <div className="px-3.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-base font-mono">
                      {myReportCard.overallGrade}
                    </div>
                  </div>
                </div>

                {/* Marks Breakdown Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="py-2.5 px-3">Subject Name</th>
                        <th className="py-2.5 px-3">Score Obtained</th>
                        <th className="py-2.5 px-3">Max Score</th>
                        <th className="py-2.5 px-3">Letter Grade</th>
                        <th className="py-2.5 px-3">Subject GPA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                      {myReportCard.marks.map((m: any, idx: number) => (
                        <tr key={idx} className="hover:bg-white dark:hover:bg-slate-800">
                          <td className="py-3 px-3 font-bold text-gray-900 dark:text-white">{m.subjectName}</td>
                          <td className="py-3 px-3 font-mono font-bold text-blue-700 dark:text-blue-400">{m.marksObtained}</td>
                          <td className="py-3 px-3 font-mono text-gray-500">{m.maxMarks}</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded font-mono font-bold text-[11px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {m.grade}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-gray-700 dark:text-gray-300">{m.gpa.toFixed(1)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-gray-200 dark:border-slate-700 font-bold text-gray-900 dark:text-white">
                      <tr>
                        <td className="py-3 px-3">Total Aggregate</td>
                        <td className="py-3 px-3 font-mono text-emerald-600">{myReportCard.totalMarks}</td>
                        <td className="py-3 px-3 font-mono">{myReportCard.maxTotalMarks}</td>
                        <td className="py-3 px-3 text-emerald-600">{myReportCard.percentage}%</td>
                        <td className="py-3 px-3 font-mono">{myReportCard.overallGpa}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => addToast('Report card downloaded to device.', 'success')}
                    className="px-4 py-2 bg-[#0B3D91] hover:bg-[#102A56] text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-xs transition-all"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Official Report Card</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-gray-400">
                Generating your examination transcript...
              </div>
            )}
          </div>
        )}

        {/* TEACHER/ADMIN TAB 1: Exam Cycles */}
        {!isStudent && activeTab === 'exams' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map(e => (
              <div key={e.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded text-[10px] font-bold">
                    {e.examType}
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center">
                    <CheckCircle className="w-3 h-3 mr-1" /> Published
                  </span>
                </div>
                <h3 className="font-bold text-base text-gray-900 dark:text-white">{e.name}</h3>
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {e.startDate} to {e.endDate}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TEACHER/ADMIN TAB 2: Master Schedules */}
        {!isStudent && activeTab === 'schedules' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Class & Section</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Hall / Venue</th>
                  <th className="py-3 px-4">Max Marks</th>
                  <th className="py-3 px-4">Passing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {schedules.map((sc: any) => (
                  <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                      {sc.subjectName || sc.subject_name || sc.subjectId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-700 dark:text-gray-300">
                      {sc.class_name || 'Grade 10'} - {sc.section_name || 'Section A'}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {sc.examDate || sc.exam_date} ({(sc.startTime || sc.start_time || '09:00:00').substring(0, 5)} - {(sc.endTime || sc.end_time || '12:00:00').substring(0, 5)})
                    </td>
                    <td className="py-3.5 px-4">{sc.roomNumber || sc.room_number || 'Exam Hall A'}</td>
                    <td className="py-3.5 px-4 font-mono font-bold">{sc.maxMarks || sc.max_marks || 100}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-600 font-semibold">{sc.passingMarks || sc.passing_marks || 40}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TEACHER/ADMIN TAB 3: Marks Recording */}
        {!isStudent && activeTab === 'marks' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-gray-100 dark:border-slate-700">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Exam Schedule Slot:</span>
                <select
                  value={selectedScheduleId}
                  onChange={(e) => handleScheduleChange(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200"
                >
                  {schedules.map((sc: any) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.subjectName || sc.subject_name || sc.subjectId} ({sc.examDate || sc.exam_date} - {sc.roomNumber || sc.room_number})
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleSaveMarks}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs"
              >
                Save Marks
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Adm #</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Grade & Section</th>
                    <th className="py-3 px-4">Score (Max: 100)</th>
                    <th className="py-3 px-4">Calculated Grade</th>
                    <th className="py-3 px-4 text-right">Report Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {students.map(s => {
                    const currentMarks = marks[s.id] !== undefined ? marks[s.id] : 88;
                    const grade = currentMarks >= 90 ? 'A+' : currentMarks >= 80 ? 'A' : currentMarks >= 70 ? 'B+' : currentMarks >= 60 ? 'B' : currentMarks >= 50 ? 'C' : currentMarks >= 40 ? 'D' : 'F';
                    return (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{s.admissionNumber}</td>
                        <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">{s.firstName} {s.lastName}</td>
                        <td className="py-3 px-4">{s.classGrade} - {s.section}</td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={currentMarks}
                            onChange={(e) => setMarks({ ...marks, [s.id]: Number(e.target.value) })}
                            className="w-20 px-2 py-1 border rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white font-mono font-bold text-center"
                          />
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded font-bold font-mono text-[11px] ${
                            grade === 'A+' || grade === 'A' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                            grade === 'B+' || grade === 'B' ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' :
                            grade === 'C' || grade === 'D' ? 'bg-amber-100 text-amber-800' :
                            'bg-rose-100 text-rose-800'
                          }`}>
                            {grade}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleViewReportCard(s.id)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[11px] font-semibold"
                          >
                            Generate Card
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Report Card Modal for Teachers/Admins */}
      {reportCard && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-gray-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-emerald-600 font-bold">Official Performance Transcript</span>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-0.5">{reportCard.studentName}</h2>
                <p className="text-xs text-gray-500">Adm No: {reportCard.admissionNumber} | {reportCard.classGrade} ({reportCard.section})</p>
              </div>
              <button
                onClick={() => setReportCard(null)}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-gray-700 dark:text-gray-300">{reportCard.examinationName}</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[10px] uppercase text-gray-400 border-b dark:border-slate-800">
                    <tr>
                      <th className="py-2">Subject</th>
                      <th className="py-2">Score</th>
                      <th className="py-2">Grade</th>
                      <th className="py-2">GPA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {reportCard.marks.map((m: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2 font-medium text-gray-800 dark:text-gray-200">{m.subjectName}</td>
                        <td className="py-2 font-mono font-bold text-blue-600">{m.marksObtained}/{m.maxMarks}</td>
                        <td className="py-2 font-bold font-mono">{m.grade}</td>
                        <td className="py-2 font-mono">{m.gpa.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl flex items-center justify-between text-xs font-bold">
              <div>
                Total: <span className="text-blue-600 font-mono">{reportCard.totalMarks}/{reportCard.maxTotalMarks}</span> ({reportCard.percentage}%)
              </div>
              <div>
                Overall Grade: <span className="text-emerald-600 font-mono text-sm">{reportCard.overallGrade}</span>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => setReportCard(null)}
                className="px-4 py-2 border rounded-xl text-xs font-semibold dark:border-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => addToast('Report card sent to printer.', 'info')}
                className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl text-xs font-bold flex items-center space-x-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEACHER MODAL: New Exam Cycle */}
      {showExamModal && !isStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Examination Cycle</h2>
            <form onSubmit={handleCreateExam} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Cycle Title *</label>
                <input
                  required
                  type="text"
                  value={newExam.name}
                  onChange={(e) => setNewExam({ ...newExam, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Annual Final Examinations 2026-2027"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Exam Type *</label>
                <select
                  value={newExam.examType}
                  onChange={(e) => setNewExam({ ...newExam, examType: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  <option value="MID_TERM">MID_TERM</option>
                  <option value="FINAL">FINAL</option>
                  <option value="UNIT_TEST">UNIT_TEST</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Start Date *</label>
                  <input
                    required
                    type="date"
                    value={newExam.startDate}
                    onChange={(e) => setNewExam({ ...newExam, startDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">End Date *</label>
                  <input
                    required
                    type="date"
                    value={newExam.endDate}
                    onChange={(e) => setNewExam({ ...newExam, endDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowExamModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Create Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEACHER MODAL: Schedule Exam */}
      {showScheduleModal && !isStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Schedule Subject Exam</h2>
            <form onSubmit={handleCreateSchedule} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Exam Cycle *</label>
                <select
                  value={newSchedule.examinationId}
                  onChange={(e) => setNewSchedule({ ...newSchedule, examinationId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {exams.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class *</label>
                  <select
                    value={newSchedule.classId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      const avail = sections.filter(s => s.schoolClassId === cid || (s as any).class_id === cid);
                      setNewSchedule({
                        ...newSchedule,
                        classId: cid,
                        sectionId: avail.length > 0 ? avail[0].id : (sections[0]?.id || '')
                      });
                    }}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Section *</label>
                  <select
                    value={newSchedule.sectionId}
                    onChange={(e) => setNewSchedule({ ...newSchedule, sectionId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {sections
                      .filter(s => !newSchedule.classId || s.schoolClassId === newSchedule.classId || (s as any).class_id === newSchedule.classId)
                      .map(s => <option key={s.id} value={s.id}>{s.name} ({s.roomNumber})</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Subject *</label>
                <select
                  value={newSchedule.subjectId}
                  onChange={(e) => setNewSchedule({ ...newSchedule, subjectId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Date *</label>
                  <input
                    required
                    type="date"
                    value={newSchedule.examDate}
                    onChange={(e) => setNewSchedule({ ...newSchedule, examDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Hall / Venue *</label>
                  <input
                    required
                    type="text"
                    value={newSchedule.roomNumber}
                    onChange={(e) => setNewSchedule({ ...newSchedule, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="e.g. Exam Hall A"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Start Time *</label>
                  <input
                    required
                    type="time"
                    value={newSchedule.startTime}
                    onChange={(e) => setNewSchedule({ ...newSchedule, startTime: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">End Time *</label>
                  <input
                    required
                    type="time"
                    value={newSchedule.endTime}
                    onChange={(e) => setNewSchedule({ ...newSchedule, endTime: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Max Marks *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={newSchedule.maxMarks}
                    onChange={(e) => setNewSchedule({ ...newSchedule, maxMarks: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Passing Marks *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={newSchedule.passingMarks}
                    onChange={(e) => setNewSchedule({ ...newSchedule, passingMarks: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Schedule Exam
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExaminationsPage;
