import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  Assignment, 
  AssignmentSubmission, 
  SchoolClass, 
  ClassSection, 
  AcademicSubject 
} from '../../types/erp';
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  Plus, 
  FileText, 
  CheckCircle, 
  Award, 
  Upload, 
  Send, 
  FileCheck2, 
  Layers, 
  AlertCircle,
  X 
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const AssignmentsPage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isStudent = Boolean(
    user?.roles?.includes('STUDENT') && 
    !user?.roles?.some(r => ['TEACHER', 'ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'PRINCIPAL'].includes(r))
  );

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [studentSubmissions, setStudentSubmissions] = useState<Record<string, AssignmentSubmission>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Teacher: Submissions Review Modal
  const [activeAssignment, setActiveAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  // Teacher: Grading Modal
  const [gradingSubmission, setGradingSubmission] = useState<AssignmentSubmission | null>(null);
  const [marksAwarded, setMarksAwarded] = useState<number>(0);
  const [gradingFeedback, setGradingFeedback] = useState<string>('');

  // Teacher: Create Assignment Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAssignment, setNewAssignment] = useState({
    classId: '',
    sectionId: '',
    subjectId: '',
    title: '',
    description: '',
    maxMarks: 100,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    status: 'PUBLISHED'
  });

  // Student: Submit Work Modal
  const [submitAssignmentModal, setSubmitAssignmentModal] = useState<Assignment | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [asg, cls, sec, sub] = await Promise.all([
        api.getAssignments().catch(() => []),
        api.getSchoolClasses().catch(() => []),
        api.getClassSections().catch(() => []),
        api.getAcademicSubjects().catch(() => [])
      ]);
      setAssignments(asg);
      setClasses(cls);
      setSections(sec);
      setSubjects(sub);

      if (cls.length > 0 && sec.length > 0 && sub.length > 0 && !newAssignment.sectionId) {
        setNewAssignment(prev => ({
          ...prev,
          classId: cls[0].id,
          sectionId: sec[0].id,
          subjectId: sub[0].id
        }));
      }

      if (isStudent && user) {
        const studentId = user.id || 'stu-aryan-01';
        const mySubs = await api.getStudentSubmissions(studentId).catch(() => []);
        const map: Record<string, AssignmentSubmission> = {};
        mySubs.forEach((s: AssignmentSubmission) => {
          map[s.assignmentId] = s;
        });
        setStudentSubmissions(map);
      }
    } catch (err: any) {
      addToast('Failed to load assignments: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isStudent, user?.id]);

  const handleClassChangeInModal = (clsId: string) => {
    const available = sections.filter(s => s.schoolClassId === clsId || (s as any).class_id === clsId);
    setNewAssignment(prev => ({
      ...prev,
      classId: clsId,
      sectionId: available.length > 0 ? available[0].id : (sections[0]?.id || '')
    }));
  };

  const handleOpenSubmissions = async (asg: Assignment) => {
    setActiveAssignment(asg);
    setLoadingSubmissions(true);
    try {
      const subs = await api.getAssignmentSubmissions(asg.id);
      setSubmissions(subs);
    } catch (err: any) {
      addToast('Failed to load submissions: ' + err.message, 'error');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handlePublishNow = async (asgId: string) => {
    try {
      await api.publishAssignment(asgId);
      addToast('Assignment published to classroom successfully!', 'success');
      loadData();
    } catch (err: any) {
      addToast('Failed to publish assignment: ' + err.message, 'error');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignment.title.trim()) {
      addToast('Assignment title is required.', 'warning');
      return;
    }
    try {
      const selectedSub = subjects.find(s => s.id === newAssignment.subjectId);
      const payload = {
        ...newAssignment,
        subjectName: selectedSub?.name || 'Academic Subject'
      };
      await api.createAssignment(payload);
      addToast(`Assignment created as ${newAssignment.status}!`, 'success');
      setShowCreateModal(false);
      setNewAssignment(prev => ({ ...prev, title: '', description: '', status: 'PUBLISHED' }));
      loadData();
    } catch (err: any) {
      addToast('Failed to create assignment: ' + err.message, 'error');
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSubmission) return;
    try {
      await api.gradeSubmission(gradingSubmission.id, marksAwarded, gradingFeedback);
      addToast('Submission graded and feedback recorded.', 'success');
      setGradingSubmission(null);
      if (activeAssignment) {
        const subs = await api.getAssignmentSubmissions(activeAssignment.id);
        setSubmissions(subs);
      }
    } catch (err: any) {
      addToast('Failed to grade submission: ' + err.message, 'error');
    }
  };

  // Student: File Selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 10 * 1024 * 1024) {
        addToast('File size exceeds maximum permitted limit of 10MB.', 'error');
        return;
      }
      setFileName(file.name);
    }
  };

  // Student: Submit Work Handler
  const handleStudentSubmitWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitAssignmentModal) return;
    if (!submissionText.trim() && !fileName) {
      addToast('Please provide your solution notes or attach a submission file.', 'warning');
      return;
    }

    setIsSubmittingWork(true);
    try {
      const studentId = user?.id || 'stu-aryan-01';
      await api.submitAssignment(submitAssignmentModal.id, {
        student_id: studentId,
        submission_text: submissionText,
        file_url: fileName ? `https://campusconnect.edu/docs/submissions/${fileName}` : undefined
      });
      addToast('Your coursework submission has been uploaded successfully!', 'success');
      setSubmitAssignmentModal(null);
      setSubmissionText('');
      setFileName('');
      loadData();
    } catch (err: any) {
      addToast('Failed to submit coursework: ' + err.message, 'error');
    } finally {
      setIsSubmittingWork(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              {isStudent ? 'Student Workspace' : 'Faculty Coursework Hub'}
            </span>
            <span className="text-xs text-gray-400">•</span>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              {isStudent ? 'Grade 10 - Section A' : 'Academic Year 2026-2027'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isStudent ? 'My Coursework & Assignments' : 'Assignments & Homework'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isStudent 
              ? 'View assigned class tasks, review instructions, submit coursework files and inspect grading feedback.' 
              : 'Create syllabus homework, publish assignments to assigned classes, review submissions and award marks.'}
          </p>
        </div>

        {/* New Assignment button: Faculty/Admin only */}
        {!isStudent && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-2 shadow-sm self-start sm:self-auto transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Assignment</span>
          </button>
        )}
      </div>

      {/* Assignments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {isLoading ? (
          <div className="col-span-full py-12 text-center text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            Loading coursework assignments...
          </div>
        ) : assignments.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
            {isStudent 
              ? 'No active homework or assignments published for your class right now.' 
              : 'No coursework assignments created yet. Click "New Assignment" to post one.'}
          </div>
        ) : (
          assignments.map((asg) => {
            const mySubmission = isStudent ? studentSubmissions[asg.id] : null;
            const isSubmitted = Boolean(mySubmission);
            const isGraded = mySubmission?.status === 'GRADED';
            const asgStatus = (asg as any).status || 'PUBLISHED';

            return (
              <div 
                key={asg.id} 
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 space-y-3 flex flex-col justify-between hover:border-blue-500/40 dark:hover:border-blue-500/40 transition-all shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 rounded-md text-[10px] font-bold border border-blue-200 dark:border-blue-800">
                      {(asg as any).subject_name || asg.subjectName || 'Academic Subject'}
                    </span>
                    <div className="flex items-center space-x-2">
                      {!isStudent && (
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          asgStatus === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {asgStatus}
                        </span>
                      )}
                      <span className="text-[11px] font-mono font-bold text-gray-600 dark:text-gray-400">
                        Max: {(asg as any).max_marks || asg.maxMarks} pts
                      </span>
                    </div>
                  </div>

                  <h3 className="font-bold text-base text-gray-900 dark:text-white mt-1">
                    {asg.title}
                  </h3>
                  <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 leading-relaxed">
                    {asg.description}
                  </p>

                  <div className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center space-x-1 pt-1">
                    <Layers className="w-3.5 h-3.5 text-gray-400" />
                    <span>Target: {(asg as any).section_name || (asg as any).sectionName || 'Grade 10 - Section A'}</span>
                  </div>

                  {/* Student Submission Status Badge */}
                  {isStudent && (
                    <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                      {isGraded && mySubmission ? (
                        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                          <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-300">
                            <span className="flex items-center space-x-1">
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Graded ({mySubmission.grade || 'A+'})</span>
                            </span>
                            <span className="font-mono text-sm">
                              {mySubmission.marksAwarded} / {(asg as any).max_marks || asg.maxMarks}
                            </span>
                          </div>
                          {mySubmission.feedback && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 italic">
                              "{mySubmission.feedback}"
                            </p>
                          )}
                        </div>
                      ) : isSubmitted && mySubmission ? (
                        <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs flex items-center justify-between text-blue-800 dark:text-blue-300">
                          <span className="flex items-center space-x-1 font-semibold">
                            <FileCheck2 className="w-3.5 h-3.5" />
                            <span>Submitted • Pending Grading</span>
                          </span>
                          <span className="text-[10px] text-blue-600 dark:text-blue-400">
                            {mySubmission.submittedAt?.split('T')[0] || 'Recently'}
                          </span>
                        </div>
                      ) : (
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs flex items-center space-x-1.5 text-amber-800 dark:text-amber-300">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Not submitted yet</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Actions Footer */}
                <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <div className="text-gray-400 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Due: {((asg as any).due_date || asg.dueDate || '').split('T')[0]}</span>
                  </div>

                  {/* Actions for Student vs Teacher */}
                  {isStudent ? (
                    <button
                      onClick={() => {
                        setSubmitAssignmentModal(asg);
                        setSubmissionText(mySubmission?.submissionText || '');
                        setFileName(mySubmission?.fileUrl?.split('/').pop() || '');
                      }}
                      className="px-3.5 py-1.5 bg-[#0B3D91] hover:bg-[#102A56] dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs flex items-center space-x-1.5 transition-all shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{isSubmitted ? 'Resubmit Work' : 'Submit Assignment'}</span>
                    </button>
                  ) : (
                    <div className="flex items-center space-x-2">
                      {asgStatus === 'DRAFT' && (
                        <button
                          onClick={() => handlePublishNow(asg.id)}
                          className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-all shadow-xs"
                        >
                          Publish
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenSubmissions(asg)}
                        className="px-3 py-1.5 bg-[#0B3D91] dark:bg-blue-600 text-white font-semibold rounded-lg text-xs hover:bg-[#102A56] transition-all shadow-xs"
                      >
                        Submissions ({(asg as any).submission_count ?? asg.submissionCount ?? 0})
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* STUDENT MODAL: Submit Coursework */}
      {submitAssignmentModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col">
            <div className="p-6 bg-[#0B3D91] text-white flex items-center justify-between">
              <div>
                <span className="text-xs text-blue-200">Submit Coursework Work</span>
                <h2 className="text-lg font-bold">{submitAssignmentModal.title}</h2>
              </div>
              <button
                onClick={() => setSubmitAssignmentModal(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStudentSubmitWork} className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300">
                <span className="font-bold text-gray-900 dark:text-white">Teacher Instructions:</span>
                <p className="mt-1 leading-relaxed">{submitAssignmentModal.description}</p>
                <p className="mt-2 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                  Maximum Evaluation: {(submitAssignmentModal as any).max_marks || submitAssignmentModal.maxMarks} marks
                </p>
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Submission Notes / Written Answers *
                </label>
                <textarea
                  rows={4}
                  required
                  value={submissionText}
                  onChange={(e) => setSubmissionText(e.target.value)}
                  placeholder="Enter your homework answers, equations, or summary notes here..."
                  className="w-full px-3 py-2.5 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Upload Attachment (PDF, Word, or ZIP up to 10MB)
                </label>
                <input
                  type="file"
                  onChange={handleFileSelect}
                  accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white text-xs file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-blue-50 file:text-blue-700 dark:file:bg-blue-950 dark:file:text-blue-300"
                />
                {fileName && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold flex items-center space-x-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>Selected file: {fileName}</span>
                  </p>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSubmitAssignmentModal(null)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWork}
                  className="px-5 py-2 bg-[#0B3D91] hover:bg-[#102A56] text-white rounded-xl font-bold flex items-center space-x-1.5 shadow-sm transition-all disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingWork ? 'Uploading...' : 'Submit to Teacher'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEACHER MODAL: View Submissions */}
      {activeAssignment && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-400">Student Submissions For:</span>
                <h2 className="text-lg font-bold">{activeAssignment.title}</h2>
              </div>
              <button
                onClick={() => setActiveAssignment(null)}
                className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {loadingSubmissions ? (
                <div className="py-8 text-center text-gray-400">Loading submissions...</div>
              ) : submissions.length === 0 ? (
                <div className="py-8 text-center text-gray-400">No student submissions recorded yet.</div>
              ) : (
                submissions.map((sub) => (
                  <div key={sub.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 flex items-center justify-between text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-gray-900 dark:text-white text-sm">{sub.studentName}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sub.status === 'GRADED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                          'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {sub.status}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300">{sub.submissionText || 'Submission text attached.'}</p>
                      {sub.fileUrl && (
                        <p className="text-[11px] text-blue-600 dark:text-blue-400 font-mono">
                          Attachment: {sub.fileUrl.split('/').pop()}
                        </p>
                      )}
                      {sub.feedback && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1">
                          Teacher Feedback: "{sub.feedback}"
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 ml-4">
                      {sub.marksAwarded !== undefined && sub.marksAwarded !== null ? (
                        <div className="font-mono font-bold text-base text-emerald-600">
                          {sub.marksAwarded} / {(activeAssignment as any).max_marks || activeAssignment.maxMarks}
                        </div>
                      ) : null}
                      <button
                        onClick={() => {
                          setGradingSubmission(sub);
                          setMarksAwarded(sub.marksAwarded || 85);
                          setGradingFeedback(sub.feedback || 'Good work! Accurate analysis.');
                        }}
                        className="mt-1 px-3 py-1 bg-[#0B3D91] text-white dark:bg-emerald-600 rounded-lg text-[11px] font-semibold hover:bg-[#102A56] transition-all"
                      >
                        {sub.status === 'GRADED' ? 'Regrade' : 'Grade'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TEACHER MODAL: Grade Submission */}
      {gradingSubmission && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Grade Student Submission</h2>
            <form onSubmit={handleSaveGrade} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">
                  Marks Awarded (Max: {(activeAssignment as any)?.max_marks || activeAssignment?.maxMarks || 100}) *
                </label>
                <input
                  required
                  type="number"
                  max={(activeAssignment as any)?.max_marks || activeAssignment?.maxMarks || 100}
                  min={0}
                  value={marksAwarded}
                  onChange={(e) => setMarksAwarded(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Feedback Comments</label>
                <textarea
                  rows={3}
                  value={gradingFeedback}
                  onChange={(e) => setGradingFeedback(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Provide constructive feedback..."
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setGradingSubmission(null)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Grade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEACHER MODAL: Create Assignment */}
      {showCreateModal && !isStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Coursework Assignment</h2>
            <form onSubmit={handleCreateAssignment} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Assignment Title *</label>
                <input
                  required
                  type="text"
                  value={newAssignment.title}
                  onChange={(e) => setNewAssignment({ ...newAssignment, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Electromagnetic Induction Lab Report"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class *</label>
                  <select
                    value={newAssignment.classId}
                    onChange={(e) => handleClassChangeInModal(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Section *</label>
                  <select
                    value={newAssignment.sectionId}
                    onChange={(e) => setNewAssignment({ ...newAssignment, sectionId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {sections
                      .filter(s => !newAssignment.classId || s.schoolClassId === newAssignment.classId || (s as any).class_id === newAssignment.classId)
                      .map(s => <option key={s.id} value={s.id}>{s.name} ({s.roomNumber})</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Subject *</label>
                  <select
                    value={newAssignment.subjectId}
                    onChange={(e) => setNewAssignment({ ...newAssignment, subjectId: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {subjects.map(sub => <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Max Marks *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={newAssignment.maxMarks}
                    onChange={(e) => setNewAssignment({ ...newAssignment, maxMarks: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Due Date *</label>
                  <input
                    required
                    type="date"
                    value={newAssignment.dueDate}
                    onChange={(e) => setNewAssignment({ ...newAssignment, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Publishing Status *</label>
                  <select
                    value={newAssignment.status}
                    onChange={(e) => setNewAssignment({ ...newAssignment, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white font-semibold"
                  >
                    <option value="PUBLISHED">Publish Immediately</option>
                    <option value="DRAFT">Save as Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Instructions / Description</label>
                <textarea
                  rows={3}
                  value={newAssignment.description}
                  onChange={(e) => setNewAssignment({ ...newAssignment, description: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Instructions, problem set numbers, reference links..."
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] hover:bg-[#102A56] text-white rounded-xl font-bold dark:bg-emerald-600 transition-all shadow-sm"
                >
                  {newAssignment.status === 'DRAFT' ? 'Save Draft' : 'Publish Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentsPage;
