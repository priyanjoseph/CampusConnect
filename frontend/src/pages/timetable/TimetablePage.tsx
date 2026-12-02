import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Timetable, TimetableSlot, SchoolClass, ClassSection, AcademicSubject, StaffMember } from '../../types/erp';
import { 
  Calendar, 
  Clock, 
  Cpu, 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Sparkles, 
  Layers, 
  MapPin, 
  User, 
  Check, 
  X, 
  Trash2, 
  Send,
  Grid,
  ListFilter,
  School
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const TimetablePage: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isSuperAdmin = Boolean(user?.roles?.includes('SUPER_ADMIN'));
  const isSchoolAdmin = Boolean(user?.roles?.some(r => ['SCHOOL_ADMIN', 'ADMIN'].includes(r)));
  const isTeacher = Boolean(user?.roles?.includes('TEACHER') && !isSuperAdmin && !isSchoolAdmin);
  const isStudent = Boolean(user?.roles?.includes('STUDENT') && !isSuperAdmin && !isSchoolAdmin && !isTeacher);

  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [sections, setSections] = useState<ClassSection[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [activeTimetable, setActiveTimetable] = useState<Timetable | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // View mode: Weekly Grid or Daily Schedule
  const [viewMode, setViewMode] = useState<'WEEKLY' | 'DAILY'>('WEEKLY');
  const [activeDay, setActiveDay] = useState<string>('MONDAY');

  // Add Slot Modal
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [clashWarning, setClashWarning] = useState<string | null>(null);
  const [isCheckingClash, setIsCheckingClash] = useState(false);
  const [newSlot, setNewSlot] = useState({
    dayOfWeek: 'MONDAY',
    periodNumber: 1,
    startTime: '08:30:00',
    endTime: '09:15:00',
    subjectId: '',
    teacherId: '',
    roomNumber: 'Room 201'
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cls, sec, sub, st] = await Promise.all([
        api.getSchoolClasses().catch(() => []),
        api.getClassSections().catch(() => []),
        api.getAcademicSubjects().catch(() => []),
        api.getStaff().catch(() => [])
      ]);
      setClasses(cls);
      setSections(sec);
      setSubjects(sub);
      setStaff(st);

      // Default selection
      const initialCid = cls.length > 0 ? cls[0].id : '';
      setSelectedClassId(initialCid);

      const availableSecs = initialCid ? sec.filter(s => s.schoolClassId === initialCid || (s as any).class_id === initialCid) : sec;
      const targetSecId = availableSecs.length > 0 ? availableSecs[0].id : (sec.length > 0 ? sec[0].id : 'sec-10a');
      setSelectedSectionId(targetSecId);

      if (sub.length > 0 && !newSlot.subjectId) {
        setNewSlot(prev => ({ ...prev, subjectId: sub[0].id }));
      }
      const teachers = st.filter(s => s.role === 'TEACHER' || (s as any).staff_type === 'TEACHING');
      if (teachers.length > 0 && !newSlot.teacherId) {
        setNewSlot(prev => ({ ...prev, teacherId: teachers[0].id }));
      }

      if (targetSecId) {
        await loadTimetableForSection(targetSecId);
      }
    } catch (err: any) {
      addToast('Failed to load timetable data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTimetableForSection = async (secId: string) => {
    try {
      const res = await api.getTimetable(secId);
      const tt = Array.isArray(res) ? res[0] : res;
      setActiveTimetable(tt || null);
    } catch (err) {
      setActiveTimetable(null);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClassChange = async (cid: string) => {
    setSelectedClassId(cid);
    const classSecs = sections.filter(s => s.schoolClassId === cid || (s as any).class_id === cid);
    if (classSecs.length > 0) {
      const firstSecId = classSecs[0].id;
      setSelectedSectionId(firstSecId);
      await loadTimetableForSection(firstSecId);
    }
  };

  const handleSectionChange = async (secId: string) => {
    setSelectedSectionId(secId);
    await loadTimetableForSection(secId);
  };

  const handleGenerateTimetable = async () => {
    if (!selectedSectionId) return;
    try {
      const res = await api.generateTimetable({
        section_id: selectedSectionId,
        academic_year_id: 'ay-2026',
        name: `Weekly Master Schedule (Sec ${selectedSectionId})`
      });
      setActiveTimetable(res);
      addToast('Intelligent Timetable generated with zero hard constraint violations!', 'success');
    } catch (err: any) {
      addToast('Generation failed: ' + err.message, 'error');
    }
  };

  const handlePublishTimetable = async () => {
    if (!selectedSectionId) return;
    try {
      const res = await api.publishTimetable(selectedSectionId, 'PUBLISHED');
      setActiveTimetable(res);
      addToast('Timetable published! It is now visible to enrolled students and faculty.', 'success');
    } catch (err: any) {
      addToast('Failed to publish timetable: ' + err.message, 'error');
    }
  };

  const handleCheckClash = async () => {
    setIsCheckingClash(true);
    setClashWarning(null);
    try {
      const res = await api.checkTimetableClash({
        dayOfWeek: newSlot.dayOfWeek,
        periodNumber: newSlot.periodNumber,
        teacherId: newSlot.teacherId,
        roomNumber: newSlot.roomNumber,
        sectionId: selectedSectionId
      } as any);
      if (res.clash) {
        setClashWarning(res.reason || 'Conflict detected! Hard constraint violation.');
      } else {
        addToast('No clashes detected! Slot is verified constraint-compliant.', 'info');
      }
    } catch (err: any) {
      setClashWarning('Error verifying clashes: ' + err.message);
    } finally {
      setIsCheckingClash(false);
    }
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTimetable) return;

    // Teacher authorization check: teacher cannot overwrite an admin slot without permission
    if (isTeacher) {
      const existing = activeTimetable.slots?.find(
        s => s.dayOfWeek === newSlot.dayOfWeek && s.periodNumber === newSlot.periodNumber
      );
      if (existing && (existing as any).created_by_role === 'SCHOOL_ADMIN') {
        addToast('Cannot overwrite a School Admin assigned period without administrator authorization.', 'error');
        return;
      }
    }

    try {
      await api.createTimetableSlot({
        ...newSlot,
        timetableId: activeTimetable.id,
        sectionId: selectedSectionId
      } as any);
      addToast('Slot scheduled successfully', 'success');
      setShowSlotModal(false);
      setClashWarning(null);
      await loadTimetableForSection(selectedSectionId);
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    try {
      await api.deleteTimetableSlot(slotId);
      addToast('Slot removed from schedule', 'info');
      await loadTimetableForSection(selectedSectionId);
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
  const periods = [1, 2, 3, 4, 5, 6];

  const getSlot = (day: string, period: number) => {
    return activeTimetable?.slots?.find(s => (s.dayOfWeek === day || (s as any).day === day) && (s.periodNumber === period || (s as any).period === period));
  };

  const currentAvailableSections = selectedClassId
    ? sections.filter(s => s.schoolClassId === selectedClassId || (s as any).class_id === selectedClassId)
    : sections;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-100 text-teal-900 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
              {isStudent ? 'Student Timetable Portal' : isTeacher ? 'Faculty Teaching Schedule' : 'Master Academic Scheduling'}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">
            {isStudent ? 'My Class Timetable' : 'Intelligent Timetable Management'}
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isStudent 
              ? 'View your weekly classroom periods, assigned teachers, and room numbers.' 
              : 'Enforced hard constraints: zero double-booking of teachers, classrooms, or section rosters.'}
          </p>
        </div>

        {/* Action Controls for Admin and Teacher */}
        {!isStudent && (
          <div className="flex flex-wrap items-center gap-2">
            {(isSchoolAdmin || isSuperAdmin) && (
              <>
                <button
                  onClick={handleGenerateTimetable}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <Cpu className="w-4 h-4" />
                  <span>Generate Schedule</span>
                </button>
                <button
                  onClick={handlePublishTimetable}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Publish Timetable</span>
                </button>
              </>
            )}

            <button
              onClick={() => {
                if (!activeTimetable) {
                  addToast('Generate or select a timetable first', 'warning');
                  return;
                }
                setShowSlotModal(true);
              }}
              className="px-3.5 py-2 bg-[#0B3D91] dark:bg-slate-800 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Slot</span>
            </button>
          </div>
        )}
      </div>

      {/* Constraints Indicator Banner */}
      {!isStudent && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 p-4 rounded-2xl flex items-center justify-between text-xs text-emerald-900 dark:text-emerald-300">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>
              <strong>Automated Conflict Engine:</strong> [1] No Teacher Double Booking &nbsp; [2] No Section Overlap &nbsp; [3] No Classroom Conflict
            </span>
          </div>
          <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-white dark:bg-slate-900 rounded border border-emerald-300 dark:border-emerald-800">
            RBAC Guard Active
          </span>
        </div>
      )}

      {/* Matrix Filter & Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Class Selector (Admin & Teacher) */}
            {!isStudent && (
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Class:</span>
                <select
                  value={selectedClassId}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Section Selector */}
            {!isStudent ? (
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Section:</span>
                <select
                  value={selectedSectionId}
                  onChange={(e) => handleSectionChange(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-800 dark:text-gray-200"
                >
                  {currentAvailableSections.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.roomNumber || 'Room 101'})</option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex items-center space-x-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
                <School className="w-4 h-4 text-emerald-600" />
                <span>Class: Grade 10 - Section A (Room 201)</span>
              </div>
            )}

            {/* View Mode Switcher */}
            <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-xs">
              <button
                onClick={() => setViewMode('WEEKLY')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  viewMode === 'WEEKLY' ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Weekly Matrix
              </button>
              <button
                onClick={() => setViewMode('DAILY')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  viewMode === 'DAILY' ? 'bg-white dark:bg-slate-900 text-gray-900 dark:text-white shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Daily Schedule
              </button>
            </div>
          </div>

          {activeTimetable && (
            <div className="flex items-center space-x-2">
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                activeTimetable.status === 'PUBLISHED' 
                  ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300' 
                  : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
              }`}>
                {activeTimetable.status === 'PUBLISHED' ? 'PUBLISHED TIMETABLE' : 'DRAFT SCHEDULE'}
              </span>
            </div>
          )}
        </div>

        {/* Student Draft Notice */}
        {isStudent && activeTimetable?.status !== 'PUBLISHED' && (
          <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>The timetable for your section is currently in draft mode and undergoing administrative review. Published classes will appear here shortly.</span>
          </div>
        )}

        {/* VIEW 1: Timetable Weekly Matrix */}
        {viewMode === 'WEEKLY' && (
          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-[11px] text-gray-400 font-semibold border-b border-gray-100 dark:border-slate-800">
                  <th className="py-3 px-3 text-left w-28">Day / Period</th>
                  {periods.map(p => (
                    <th key={p} className="py-3 px-2 border-l border-gray-100 dark:border-slate-800">
                      <div>Period {p}</div>
                      <div className="text-[10px] font-normal text-gray-400">
                        {p === 1 && '08:30 - 09:15'}
                        {p === 2 && '09:20 - 10:05'}
                        {p === 3 && '10:20 - 11:05'}
                        {p === 4 && '11:10 - 11:55'}
                        {p === 5 && '12:45 - 01:30'}
                        {p === 6 && '01:35 - 02:20'}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {days.map(day => (
                  <tr key={day} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-4 px-3 text-left font-bold text-gray-700 dark:text-gray-300 bg-slate-50/30 dark:bg-slate-800/20">
                      {day}
                    </td>
                    {periods.map(p => {
                      const slot = getSlot(day, p);
                      return (
                        <td key={p} className="py-3 px-2 border-l border-gray-100 dark:border-slate-800 min-w-36">
                          {slot ? (
                            <div className="p-2.5 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-left space-y-1 relative group">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-gray-900 dark:text-white block truncate">
                                  {slot.subjectName || slot.subjectId}
                                </span>
                                {!isStudent && (
                                  <button
                                    onClick={() => handleDeleteSlot(slot.id)}
                                    title="Delete slot"
                                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-rose-600 transition-opacity p-0.5"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <div className="text-[10px] text-gray-600 dark:text-gray-400 flex items-center">
                                <User className="w-3 h-3 mr-1 text-emerald-600" />
                                <span className="truncate">{slot.teacherName || slot.teacherId}</span>
                              </div>
                              <div className="text-[10px] text-gray-400 flex items-center justify-between">
                                <div className="flex items-center">
                                  <MapPin className="w-3 h-3 mr-1" />
                                  <span>{slot.roomNumber || (slot as any).room || 'Room 201'}</span>
                                </div>
                                <span className="text-[9px] font-mono text-emerald-700 dark:text-emerald-300">
                                  {(slot as any).created_by_role === 'TEACHER' ? 'Faculty' : 'Admin'}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 border border-dashed border-gray-200 dark:border-slate-800 rounded-xl text-[10px] text-gray-400">
                              Free Period
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW 2: Daily Schedule List */}
        {viewMode === 'DAILY' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-100 dark:border-slate-800 pb-3">
              {days.map(d => (
                <button
                  key={d}
                  onClick={() => setActiveDay(d)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    activeDay === d ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 hover:bg-slate-200'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {periods.map(p => {
                const slot = getSlot(activeDay, p);
                const periodTimeStr = 
                  p === 1 ? '08:30 - 09:15' :
                  p === 2 ? '09:20 - 10:05' :
                  p === 3 ? '10:20 - 11:05' :
                  p === 4 ? '11:10 - 11:55' :
                  p === 5 ? '12:45 - 01:30' : '01:35 - 02:20';

                return (
                  <div 
                    key={p} 
                    className={`p-4 rounded-2xl border transition-all ${
                      slot 
                        ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-xs' 
                        : 'bg-slate-50/60 dark:bg-slate-900/40 border-dashed border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] text-gray-400 font-semibold mb-2">
                      <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-md font-bold text-gray-700 dark:text-gray-300">
                        Period {p}
                      </span>
                      <span className="font-mono">{periodTimeStr}</span>
                    </div>

                    {slot ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate">
                            {slot.subjectName || slot.subjectId}
                          </h4>
                          {!isStudent && (
                            <button
                              onClick={() => handleDeleteSlot(slot.id)}
                              className="text-gray-400 hover:text-rose-600"
                              title="Delete slot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-300 flex items-center">
                          <User className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
                          <span>{slot.teacherName || slot.teacherId}</span>
                        </div>
                        <div className="text-[11px] text-gray-400 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700">
                          <div className="flex items-center">
                            <MapPin className="w-3 h-3 mr-1" />
                            <span>{slot.roomNumber || 'Room 201'}</span>
                          </div>
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            {(slot as any).created_by_role === 'TEACHER' ? 'Teacher Entry' : 'Admin Entry'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="py-4 text-center text-xs text-gray-400 italic">
                        No class scheduled for this period
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add Slot with Real-time Clash Check */}
      {showSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                {isTeacher ? 'Schedule Faculty Period' : 'Add Timetable Slot'}
              </h2>
              <button onClick={() => { setShowSlotModal(false); setClashWarning(null); }} className="text-gray-400 hover:text-gray-700 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            {clashWarning && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-xl flex items-start space-x-2 text-rose-800 dark:text-rose-300 text-xs">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <strong className="block font-bold">Hard Constraint Clash:</strong>
                  {clashWarning}
                </div>
              </div>
            )}

            <form onSubmit={handleAddSlot} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Day of Week *</label>
                  <select
                    value={newSlot.dayOfWeek}
                    onChange={(e) => setNewSlot({ ...newSlot, dayOfWeek: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {days.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Period Number *</label>
                  <select
                    value={newSlot.periodNumber}
                    onChange={(e) => setNewSlot({ ...newSlot, periodNumber: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    {periods.map(p => <option key={p} value={p}>Period {p}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Curriculum Subject *</label>
                <select
                  required
                  value={newSlot.subjectId}
                  onChange={(e) => setNewSlot({ ...newSlot, subjectId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  <option value="">Select a Subject</option>
                  {subjects.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Assigned Teacher *</label>
                <select
                  required
                  value={newSlot.teacherId}
                  onChange={(e) => setNewSlot({ ...newSlot, teacherId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                >
                  <option value="">Select Faculty Member</option>
                  {staff.filter(st => st.role === 'TEACHER' || (st as any).staff_type === 'TEACHING').map(t => (
                    <option key={t.id} value={t.id}>{t.firstName ? `${t.firstName} ${t.lastName}` : (t as any).full_name} ({(t as any).department_name || t.department || 'Academic'})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Classroom / Laboratory *</label>
                <input
                  required
                  type="text"
                  value={newSlot.roomNumber}
                  onChange={(e) => setNewSlot({ ...newSlot, roomNumber: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Room 201 or Science Lab A"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleCheckClash}
                  disabled={isCheckingClash}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold flex items-center space-x-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isCheckingClash ? 'Checking...' : 'Verify Clashes'}</span>
                </button>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => { setShowSlotModal(false); setClashWarning(null); }}
                    className="px-3 py-1.5 border rounded-xl dark:border-slate-700 dark:text-gray-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600 hover:bg-[#102A56] cursor-pointer"
                  >
                    Schedule Slot
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TimetablePage;