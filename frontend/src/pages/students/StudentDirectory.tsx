import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { StudentProfile, Student360Data } from '../../types/erp';
import { 
  Users, 
  Search, 
  Filter, 
  GraduationCap, 
  HeartPulse, 
  AlertTriangle, 
  CreditCard, 
  Calendar, 
  X, 
  UserCheck,
  Shield,
  Phone,
  Mail,
  UserPlus
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const StudentDirectory: React.FC = () => {
  const { addToast } = useToast();
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);

  // Student 360 Modal
  const [active360Student, setActive360Student] = useState<Student360Data | null>(null);
  const [loading360, setLoading360] = useState(false);
  const [activeTab360, setActiveTab360] = useState<'profile' | 'guardians' | 'medical' | 'disciplinary'>('profile');

  // New Student Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStudent, setNewStudent] = useState({
    firstName: '',
    lastName: '',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Male',
    emergencyPhone: '',
    address: ''
  });

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const data = await api.getStudents();
      setStudents(data);
    } catch (err: any) {
      addToast('Failed to load students: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const openStudent360 = async (studentId: string) => {
    setLoading360(true);
    try {
      const data = await api.getStudent360(studentId);
      setActive360Student(data);
      setActiveTab360('profile');
    } catch (err: any) {
      addToast('Failed to load Student 360 profile: ' + err.message, 'error');
    } finally {
      setLoading360(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createStudent(newStudent);
      addToast(`Student created! Admission No: ${created.admissionNumber}`, 'success');
      setShowAddModal(false);
      setNewStudent({ firstName: '', lastName: '', classGrade: 'Grade 10', section: 'A', gender: 'Male', emergencyPhone: '', address: '' });
      fetchStudents();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const filtered = students.filter(s => {
    const fullName = `${s.firstName || ''} ${s.lastName || ''}`.trim() || (s as any).fullName || '';
    const matchesSearch = 
      fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.admissionNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.section || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((s as any).email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesGrade = selectedGrade === 'ALL' || s.classGrade === selectedGrade;
    return matchesSearch && matchesGrade;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Module 2: Student 360° Repository
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">Student 360° Management</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Complete academic profiles, attendance records, health notes, guardian linkage & disciplinary history.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add New Student</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search students by name, admission #, section..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91] dark:text-white"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-300"
            >
              <option value="ALL">All Grades</option>
              <option value="Grade 8">Grade 8</option>
              <option value="Grade 9">Grade 9</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 11">Grade 11</option>
              <option value="Grade 12">Grade 12</option>
            </select>
          </div>
        </div>

        {/* Students Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">Adm #</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Grade & Section</th>
                <th className="py-3 px-4">Roll #</th>
                <th className="py-3 px-4">Emergency Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No students match your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">
                      {s.admissionNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-gray-900 dark:text-white">
                        {s.firstName} {s.lastName}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-gray-700 dark:text-gray-300">
                      {s.classGrade} - {s.section}
                    </td>
                    <td className="py-3.5 px-4 font-mono">{s.rollNumber || '-'}</td>
                    <td className="py-3.5 px-4 text-gray-500">{s.emergencyPhone || '-'}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openStudent360(s.id)}
                        className="px-3 py-1 bg-[#0B3D91] text-white hover:bg-[#102A56] dark:bg-emerald-600 dark:hover:bg-emerald-700 rounded-lg text-[11px] font-semibold transition-all"
                      >
                        View 360°
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student 360° Modal */}
      {active360Student && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-emerald-900 to-[#0B3D91] text-white flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 rounded text-[10px] font-mono">
                    {active360Student.student.admissionNumber}
                  </span>
                  <span className="text-xs text-emerald-200">
                    {active360Student.student.classGrade} (Sec {active360Student.student.section})
                  </span>
                </div>
                <h2 className="text-xl font-bold mt-1">
                  {active360Student.student.firstName} {active360Student.student.lastName}
                </h2>
              </div>
              <button
                onClick={() => setActive360Student(null)}
                className="p-1 rounded-full hover:bg-white/10 text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics Bar in Modal */}
            <div className="grid grid-cols-2 bg-slate-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 p-4 text-center">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Attendance Ratio</span>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {active360Student.attendancePct}%
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">Pending Fee Dues</span>
                <p className={`text-lg font-bold ${active360Student.unpaidFees > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  ${active360Student.unpaidFees.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100 dark:border-slate-800 px-6 pt-2 bg-white dark:bg-slate-900 text-xs">
              <button
                onClick={() => setActiveTab360('profile')}
                className={`py-3 px-3 font-bold border-b-2 transition-all ${
                  activeTab360 === 'profile'
                    ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Profile & Bio
              </button>
              <button
                onClick={() => setActiveTab360('guardians')}
                className={`py-3 px-3 font-bold border-b-2 transition-all ${
                  activeTab360 === 'guardians'
                    ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Guardians ({active360Student.guardians.length})
              </button>
              <button
                onClick={() => setActiveTab360('medical')}
                className={`py-3 px-3 font-bold border-b-2 transition-all ${
                  activeTab360 === 'medical'
                    ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Medical Health
              </button>
              <button
                onClick={() => setActiveTab360('disciplinary')}
                className={`py-3 px-3 font-bold border-b-2 transition-all ${
                  activeTab360 === 'disciplinary'
                    ? 'border-[#0B3D91] text-[#0B3D91] dark:border-emerald-400 dark:text-emerald-400'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                Disciplinary
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {activeTab360 === 'profile' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-gray-400">Gender</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{active360Student.student.gender || 'Not specified'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Admission Date</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{active360Student.student.admissionDate}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Emergency Contact</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{active360Student.student.emergencyPhone || '-'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400">Residential Address</span>
                    <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{active360Student.student.address || '-'}</p>
                  </div>
                </div>
              )}

              {activeTab360 === 'guardians' && (
                <div className="space-y-3">
                  {active360Student.guardians.map((g) => (
                    <div key={g.id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 flex justify-between items-center">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-gray-900 dark:text-white">{g.guardianName}</span>
                          <span className="px-1.5 py-0.5 bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 rounded text-[10px]">
                            {g.relationship}
                          </span>
                          {g.isPrimary && (
                            <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded text-[10px] font-bold">
                              Primary
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-4 text-gray-500 mt-1">
                          <span className="flex items-center"><Phone className="w-3 h-3 mr-1" />{g.phone}</span>
                          {g.email && <span className="flex items-center"><Mail className="w-3 h-3 mr-1" />{g.email}</span>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab360 === 'medical' && (
                <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 rounded-2xl border border-rose-100 dark:border-rose-900/40 space-y-2">
                  <div className="flex items-center space-x-2 text-rose-700 dark:text-rose-400 font-bold">
                    <HeartPulse className="w-4 h-4" />
                    <span>Confidential Health Record</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <div>
                      <span className="text-gray-500">Blood Group</span>
                      <p className="font-bold text-gray-800 dark:text-gray-200">{active360Student.medicalRecord?.bloodGroup || 'O+'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Known Allergies</span>
                      <p className="font-bold text-gray-800 dark:text-gray-200">{active360Student.medicalRecord?.allergies || 'None recorded'}</p>
                    </div>
                  </div>
                  <div>
                    <span className="text-gray-500">Clinical Notes</span>
                    <p className="text-gray-700 dark:text-gray-300 mt-0.5">{active360Student.medicalRecord?.medicalNotes || 'Regular physical checkup completed.'}</p>
                  </div>
                </div>
              )}

              {activeTab360 === 'disciplinary' && (
                <div className="space-y-2">
                  {(!active360Student.disciplinaryRecords || active360Student.disciplinaryRecords.length === 0) ? (
                    <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 rounded-xl text-center">
                      <UserCheck className="w-5 h-5 mx-auto mb-1" />
                      Clean disciplinary record. No reported violations.
                    </div>
                  ) : (
                    active360Student.disciplinaryRecords.map((d) => (
                      <div key={d.id} className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 text-amber-950 dark:text-amber-200">
                        <div className="flex justify-between font-bold">
                          <span>{d.incidentType}</span>
                          <span className="text-[10px] text-gray-400">{d.date}</span>
                        </div>
                        <p className="mt-1">{d.description}</p>
                        <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-1 font-semibold">Action: {d.actionTaken}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Student */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Enroll New Student</h2>
            <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">First Name *</label>
                  <input
                    required
                    type="text"
                    value={newStudent.firstName}
                    onChange={(e) => setNewStudent({ ...newStudent, firstName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Last Name *</label>
                  <input
                    required
                    type="text"
                    value={newStudent.lastName}
                    onChange={(e) => setNewStudent({ ...newStudent, lastName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Grade *</label>
                  <select
                    value={newStudent.classGrade}
                    onChange={(e) => setNewStudent({ ...newStudent, classGrade: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="Grade 8">Grade 8</option>
                    <option value="Grade 9">Grade 9</option>
                    <option value="Grade 10">Grade 10</option>
                    <option value="Grade 11">Grade 11</option>
                    <option value="Grade 12">Grade 12</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Section *</label>
                  <select
                    value={newStudent.section}
                    onChange={(e) => setNewStudent({ ...newStudent, section: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Emergency Phone</label>
                <input
                  type="tel"
                  value={newStudent.emergencyPhone}
                  onChange={(e) => setNewStudent({ ...newStudent, emergencyPhone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="+1 555-0199"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Residential Address</label>
                <input
                  type="text"
                  value={newStudent.address}
                  onChange={(e) => setNewStudent({ ...newStudent, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Street, City"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Student
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default StudentDirectory;

