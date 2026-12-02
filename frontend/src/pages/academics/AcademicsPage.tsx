import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  AcademicYear, 
  SchoolClass, 
  ClassSection, 
  AcademicSubject, 
  SubjectAllocation,
  StaffMember
} from '../../types/erp';
import { 
  BookOpen, 
  Calendar, 
  Layers, 
  Plus, 
  Check, 
  UserCheck, 
  School,
  Sparkles,
  Edit2,
  X,
  Users
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const AcademicsPage: React.FC = () => {
  const { user } = useAuth();
  const isTeacher = Boolean(
    user?.roles?.includes('TEACHER') && 
    !user?.roles?.some(r => ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN'].includes(r))
  );
  const isStudent = Boolean(
    user?.roles?.includes('STUDENT') && 
    !user?.roles?.some(r => ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER'].includes(r))
  );
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'years' | 'classes' | 'subjects' | 'allocations'>('classes');
  
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [allocations, setAllocations] = useState<SubjectAllocation[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [showYearModal, setShowYearModal] = useState(false);
  const [showClassModal, setShowClassModal] = useState(false);
  const [showEditClassModal, setShowEditClassModal] = useState(false);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showEditSectionModal, setShowEditSectionModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showAllocModal, setShowAllocModal] = useState(false);

  // Editing state
  const [editingClass, setEditingClass] = useState<SchoolClass | null>(null);
  const [editingSection, setEditingSection] = useState<ClassSection | null>(null);

  // Forms
  const [newYear, setNewYear] = useState({ name: '2026-2027', startDate: '2026-08-01', endDate: '2027-06-30', isCurrent: true });
  const [newClass, setNewClass] = useState({ name: '', gradeLevel: 10 });
  const [newSection, setNewSection] = useState({ schoolClassId: '', name: '', roomNumber: 'Room 201', capacity: 40 });
  const [newSubject, setNewSubject] = useState({ name: '', code: '', credits: 4 });
  const [newAlloc, setNewAlloc] = useState({ sectionId: '', subjectId: '', teacherId: '', periodsPerWeek: 5 });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [y, c, s, sub, a, st] = await Promise.all([
        api.getAcademicYears().catch(() => []),
        api.getSchoolClasses().catch(() => []),
        api.getClassSections().catch(() => []),
        api.getAcademicSubjects().catch(() => []),
        api.getSubjectAllocations().catch(() => []),
        api.getStaff().catch(() => [])
      ]);
      setYears(y);
      setClasses(c);
      setSections(s);
      setSubjects(sub);
      setAllocations(a);
      setStaff(st);

      if (c.length > 0 && !newSection.schoolClassId) {
        setNewSection(prev => ({ ...prev, schoolClassId: c[0].id }));
      }
      if (s.length > 0 && sub.length > 0 && st.length > 0 && !newAlloc.sectionId) {
        setNewAlloc(prev => ({
          ...prev,
          sectionId: s[0].id,
          subjectId: sub[0].id,
          teacherId: st[0].id
        }));
      }
    } catch (err: any) {
      addToast('Failed to load academic config: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Ensure teacher never stays on hidden subjects tab
  useEffect(() => {
    if (isTeacher && (activeTab === 'subjects' || activeTab === 'allocations' || activeTab === 'years')) {
      setActiveTab('classes');
    }
  }, [isTeacher, activeTab]);

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAcademicYear(newYear);
      addToast('Academic Year configured', 'success');
      setShowYearModal(false);
      setNewYear({ name: '', startDate: '2026-08-01', endDate: '2027-06-30', isCurrent: true });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClass.name.trim()) {
      addToast('Please enter a valid class name', 'error');
      return;
    }
    try {
      await api.createSchoolClass(newClass);
      addToast(`School class '${newClass.name}' created successfully`, 'success');
      setShowClassModal(false);
      setNewClass({ name: '', gradeLevel: 10 });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleEditClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass || !editingClass.name.trim()) return;
    try {
      await api.updateSchoolClass(editingClass.id, editingClass);
      addToast(`Class '${editingClass.name}' updated successfully`, 'success');
      setShowEditClassModal(false);
      setEditingClass(null);
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSection.name.trim()) {
      addToast('Please enter a valid section name (e.g. A, B)', 'error');
      return;
    }
    if (!newSection.schoolClassId) {
      addToast('Please select a target class', 'error');
      return;
    }
    try {
      await api.createClassSection(newSection);
      addToast(`Section '${newSection.name}' added successfully`, 'success');
      setShowSectionModal(false);
      setNewSection({ schoolClassId: classes[0]?.id || '', name: '', roomNumber: 'Room 201', capacity: 40 });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleEditSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection || !editingSection.name.trim()) return;
    try {
      await api.updateClassSection(editingSection.id, editingSection);
      addToast(`Section '${editingSection.name}' updated successfully`, 'success');
      setShowEditSectionModal(false);
      setEditingSection(null);
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.name.trim()) {
      addToast('Please enter subject name', 'error');
      return;
    }
    try {
      await api.createAcademicSubject(newSubject);
      addToast('Academic Subject added', 'success');
      setShowSubjectModal(false);
      setNewSubject({ name: '', code: '', credits: 4 });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createSubjectAllocation(newAlloc);
      addToast('Subject teacher allocation saved', 'success');
      setShowAllocModal(false);
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  // Dedicated Student View: Assigned Class & Curriculum Subjects
  if (isStudent) {
    const studentClass = classes.find(c => c.name.toLowerCase().includes('10')) || classes[0] || { name: 'Grade 10', gradeLevel: 10 };
    const studentSection = sections.find(s => s.name.toLowerCase().includes('a')) || sections[0] || { name: 'Section A', roomNumber: 'Room 201', classTeacherName: 'Dr. Sarah Jenkins' };
    const currentYear = years.find(y => y.isCurrent) || { name: '2026-2027', code: 'AY26-27' };

    return (
      <div className="space-y-6">
        {/* Banner */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                Enrolled Academic Roster
              </span>
              <span className="text-xs text-gray-400">•</span>
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                Academic Year {currentYear.name}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1 flex items-center space-x-2">
              <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              <span>My Class & Curriculum Subjects</span>
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Your official assigned classroom, homeroom faculty advisor, and curriculum subjects for {currentYear.name}.
            </p>
          </div>

          <div className="px-4 py-3 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-100 dark:border-blue-900/40 flex items-center space-x-3 self-start sm:self-auto">
            <School className="w-8 h-8 text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <div className="text-[11px] text-blue-700 dark:text-blue-300 font-semibold uppercase">Assigned Section</div>
              <div className="text-base font-bold text-gray-900 dark:text-white">
                {studentClass.name} - {studentSection.name}
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Classroom Information Card */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs space-y-1">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Enrolled Class</span>
            <div className="text-lg font-bold text-gray-900 dark:text-white">{studentClass.name}</div>
            <p className="text-[11px] text-gray-500">Secondary Senior High Division</p>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs space-y-1">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Classroom Section</span>
            <div className="text-lg font-bold text-blue-600 dark:text-blue-400">{studentSection.name}</div>
            <p className="text-[11px] text-gray-500">Assigned Cohort Group</p>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs space-y-1">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Homeroom Venue</span>
            <div className="text-lg font-bold text-gray-900 dark:text-white">{studentSection.roomNumber || 'Room 201'}</div>
            <p className="text-[11px] text-gray-500">Academic Wing West</p>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs space-y-1">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Class Teacher</span>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {(studentSection as any).class_teacher_name || (studentSection as any).classTeacherName || 'Dr. Sarah Jenkins'}
            </div>
            <p className="text-[11px] text-gray-500">Lead Faculty Advisor</p>
          </div>
        </div>

        {/* Curriculum Subjects Table */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-[#E2E8F0] dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center space-x-2">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Configured Curriculum Subjects ({subjects.length})</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                All approved academic curriculum subjects and faculty allocations for your class section.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Active Curriculum
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Subject Name</th>
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Assigned Faculty</th>
                  <th className="py-3 px-4">Credit Hours</th>
                  <th className="py-3 px-4">Weekly Sessions</th>
                  <th className="py-3 px-4">Passing Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {subjects.map((sub) => {
                  const alloc = allocations.find(a => (a.subjectId === sub.id || (a as any).subject_id === sub.id));
                  const teacher = alloc 
                    ? (alloc.teacherName || staff.find(st => st.id === alloc.teacherId)?.fullName)
                    : (sub.name.includes('Math') || sub.name.includes('Phys') ? 'Dr. Sarah Jenkins' : 'Prof. Robert Miller');

                  return (
                    <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                        <span>{sub.name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-blue-600 dark:text-blue-400">
                        {sub.code}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-800 dark:text-gray-200">
                        {teacher}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                        {(sub as any).credit_hours || (sub as any).credits || 4.0} hrs
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {alloc?.periodsPerWeek || 5} periods/wk
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                        {(sub as any).pass_marks || 40} / {(sub as any).max_marks || 100}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Module 4: Academic Architecture
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isTeacher ? 'My Assigned Classes & Sections' : 'Academic Configuration'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isTeacher 
              ? 'View assigned classroom sections and class student rosters.' 
              : 'Configure academic years, class levels, classroom sections, and faculty allocations.'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('classes')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'classes' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              Classes & Sections ({classes.length})
            </button>
            
            {/* Curriculum Subjects tab completely hidden for Teachers */}
            {!isTeacher && (
              <>
                <button
                  onClick={() => setActiveTab('subjects')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'subjects' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Curriculum Subjects ({subjects.length})
                </button>
                <button
                  onClick={() => setActiveTab('allocations')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'allocations' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Teacher Allocations ({allocations.length})
                </button>
                <button
                  onClick={() => setActiveTab('years')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    activeTab === 'years' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Academic Years ({years.length})
                </button>
              </>
            )}
          </div>

          <div>
            {activeTab === 'classes' && !isTeacher && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (classes.length > 0) {
                      setNewSection(prev => ({ ...prev, schoolClassId: classes[0].id }));
                    }
                    setShowSectionModal(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1 cursor-pointer transition-colors shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Section</span>
                </button>
                <button
                  onClick={() => setShowClassModal(true)}
                  className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1 cursor-pointer transition-colors shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Class</span>
                </button>
              </div>
            )}
            {activeTab === 'subjects' && !isTeacher && (
              <button
                onClick={() => setShowSubjectModal(true)}
                className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Subject</span>
              </button>
            )}
            {!isTeacher && activeTab === 'allocations' && (
              <button
                onClick={() => setShowAllocModal(true)}
                className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Assign Subject Teacher</span>
              </button>
            )}
            {!isTeacher && activeTab === 'years' && (
              <button
                onClick={() => setShowYearModal(true)}
                className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Year</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Classes & Sections */}
        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((c) => {
              const classSections = sections.filter(s => s.schoolClassId === c.id || (s as any).class_id === c.id);
              return (
                <div key={c.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-gray-900 dark:text-white flex items-center space-x-2">
                      <School className="w-4 h-4 text-emerald-600" />
                      <span>{c.name}</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded font-bold">
                        Grade {c.gradeLevel}
                      </span>
                      {!isTeacher && (
                        <button
                          onClick={() => {
                            setEditingClass(c);
                            setShowEditClassModal(true);
                          }}
                          title="Edit class"
                          className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white rounded hover:bg-white dark:hover:bg-slate-700 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Classroom Sections ({classSections.length}):</span>
                      {!isTeacher && (
                        <button
                          onClick={() => {
                            setNewSection(prev => ({ ...prev, schoolClassId: c.id }));
                            setShowSectionModal(true);
                          }}
                          className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold hover:underline flex items-center space-x-0.5"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {classSections.map(sec => (
                        <div 
                          key={sec.id} 
                          className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-bold text-gray-900 dark:text-white">{sec.name}</span>
                            <div className="text-[10px] text-gray-400">
                              {sec.roomNumber || 'Room 101'} • Capacity: {sec.capacity || 35}
                            </div>
                          </div>
                          {!isTeacher && (
                            <button
                              onClick={() => {
                                setEditingSection(sec);
                                setShowEditSectionModal(true);
                              }}
                              className="p-1 text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                              title="Edit section"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}

                      {classSections.length === 0 && (
                        <div className="text-[11px] text-gray-400 italic p-2 bg-white/60 dark:bg-slate-900/40 rounded-xl">
                          No sections configured yet. {!isTeacher && 'Click Add to configure Section A.'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab 2: Subjects (Admin only) */}
        {!isTeacher && activeTab === 'subjects' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Subject Name</th>
                  <th className="py-3 px-4">Credits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {subjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{sub.code}</td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{sub.name}</td>
                    <td className="py-3.5 px-4">{sub.credits || (sub as any).credit_hours || 4} Units</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Allocations (Admin only) */}
        {!isTeacher && activeTab === 'allocations' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Class Section</th>
                  <th className="py-3 px-4">Assigned Subject</th>
                  <th className="py-3 px-4">Assigned Faculty</th>
                  <th className="py-3 px-4">Periods/Week</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {allocations.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{a.sectionName || a.sectionId}</td>
                    <td className="py-3.5 px-4 text-gray-800 dark:text-gray-200">{a.subjectName || a.subjectId}</td>
                    <td className="py-3.5 px-4 font-semibold text-emerald-700 dark:text-emerald-400">{a.teacherName || a.teacherId}</td>
                    <td className="py-3.5 px-4 font-mono">{a.periodsPerWeek}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 4: Academic Years (Admin only) */}
        {!isTeacher && activeTab === 'years' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {years.map((y) => (
              <div key={y.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-base text-gray-900 dark:text-white">{y.name}</span>
                  {y.isCurrent && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded text-[10px] font-bold">
                      CURRENT
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-500 mt-2">
                  Duration: {y.startDate || (y as any).start_date} to {y.endDate || (y as any).end_date}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Add Class */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Add Class Level</h2>
              <button onClick={() => setShowClassModal(false)} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateClass} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class Name *</label>
                <input
                  required
                  type="text"
                  value={newClass.name}
                  onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Grade 11 or Class 12"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Grade Level (Number) *</label>
                <input
                  required
                  type="number"
                  min="1"
                  max="12"
                  value={newClass.gradeLevel}
                  onChange={(e) => setNewClass({ ...newClass, gradeLevel: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClassModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Create Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Class */}
      {showEditClassModal && editingClass && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Edit Class Details</h2>
              <button onClick={() => setShowEditClassModal(false)} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditClass} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class Name *</label>
                <input
                  required
                  type="text"
                  value={editingClass.name}
                  onChange={(e) => setEditingClass({ ...editingClass, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Grade Level *</label>
                <input
                  required
                  type="number"
                  min="1"
                  max="12"
                  value={editingClass.gradeLevel}
                  onChange={(e) => setEditingClass({ ...editingClass, gradeLevel: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditClassModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Section */}
      {showSectionModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Add Classroom Section</h2>
              <button onClick={() => setShowSectionModal(false)} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSection} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Target Class *</label>
                <select
                  required
                  value={newSection.schoolClassId}
                  onChange={(e) => setNewSection({ ...newSection, schoolClassId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name} (Grade {c.gradeLevel})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Section Name *</label>
                <input
                  required
                  type="text"
                  value={newSection.name}
                  onChange={(e) => setNewSection({ ...newSection, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. A or Section B"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Room Number</label>
                  <input
                    type="text"
                    value={newSection.roomNumber}
                    onChange={(e) => setNewSection({ ...newSection, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="Room 201"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Capacity</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={newSection.capacity}
                    onChange={(e) => setNewSection({ ...newSection, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSectionModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700"
                >
                  Create Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Section */}
      {showEditSectionModal && editingSection && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Edit Section Details</h2>
              <button onClick={() => setShowEditSectionModal(false)} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleEditSection} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Section Name *</label>
                <input
                  required
                  type="text"
                  value={editingSection.name}
                  onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Room Number</label>
                  <input
                    type="text"
                    value={editingSection.roomNumber}
                    onChange={(e) => setEditingSection({ ...editingSection, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Capacity</label>
                  <input
                    type="number"
                    min="5"
                    max="100"
                    value={editingSection.capacity}
                    onChange={(e) => setEditingSection({ ...editingSection, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditSectionModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700"
                >
                  Save Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Subject */}
      {showSubjectModal && !isTeacher && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Curriculum Subject</h2>
            <form onSubmit={handleCreateSubject} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Subject Name *</label>
                <input
                  required
                  type="text"
                  value={newSubject.name}
                  onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Biology"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Subject Code *</label>
                  <input
                    required
                    type="text"
                    value={newSubject.code}
                    onChange={(e) => setNewSubject({ ...newSubject, code: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="BIO-10"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Credits</label>
                  <input
                    type="number"
                    value={newSubject.credits}
                    onChange={(e) => setNewSubject({ ...newSubject, credits: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Subject Allocation */}
      {!isTeacher && showAllocModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Assign Subject Teacher</h2>
            <form onSubmit={handleCreateAllocation} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Class Section *</label>
                <select
                  value={newAlloc.sectionId}
                  onChange={(e) => setNewAlloc({ ...newAlloc, sectionId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {sections.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.roomNumber})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Subject *</label>
                <select
                  value={newAlloc.subjectId}
                  onChange={(e) => setNewAlloc({ ...newAlloc, subjectId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {subjects.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Teacher *</label>
                <select
                  value={newAlloc.teacherId}
                  onChange={(e) => setNewAlloc({ ...newAlloc, teacherId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  {staff.filter(st => st.role === 'TEACHER' || (st as any).staff_type === 'TEACHING').map(t => (
                    <option key={t.id} value={t.id}>{t.firstName ? `${t.firstName} ${t.lastName}` : (t as any).full_name} ({(t as any).department_name || t.department || 'Academic'})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Periods/Week</label>
                <input
                  type="number"
                  value={newAlloc.periodsPerWeek}
                  onChange={(e) => setNewAlloc({ ...newAlloc, periodsPerWeek: Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllocModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Academic Year */}
      {!isTeacher && showYearModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Configure Academic Year</h2>
              <button onClick={() => setShowYearModal(false)} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateYear} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Academic Year Name *</label>
                <input
                  required
                  type="text"
                  value={newYear.name}
                  onChange={(e) => setNewYear({ ...newYear, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. 2026-2027"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Start Date</label>
                  <input
                    type="date"
                    value={newYear.startDate}
                    onChange={(e) => setNewYear({ ...newYear, startDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">End Date</label>
                  <input
                    type="date"
                    value={newYear.endDate}
                    onChange={(e) => setNewYear({ ...newYear, endDate: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowYearModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicsPage;