import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { AdmissionApplication, AdmissionEnquiry } from '../../types/erp';
import { 
  UserPlus, 
  FileCheck, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search, 
  Plus, 
  Sparkles,
  Phone,
  Mail,
  GraduationCap
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const AdmissionsPage: React.FC = () => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState<'applications' | 'enquiries'>('applications');
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // New Application Modal
  const [showAppModal, setShowAppModal] = useState(false);
  const [newApp, setNewApp] = useState({
    studentName: '',
    gradeApplying: 'Grade 9',
    parentName: '',
    parentEmail: '',
    parentPhone: '',
    address: ''
  });

  // New Enquiry Modal
  const [showEnquiryModal, setShowEnquiryModal] = useState(false);
  const [newEnquiry, setNewEnquiry] = useState({
    studentName: '',
    gradeApplying: 'Grade 9',
    parentName: '',
    email: '',
    phone: '',
    notes: ''
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [apps, enqs] = await Promise.all([
        api.getAdmissionApplications().catch(() => []),
        api.getAdmissionEnquiries().catch(() => [])
      ]);
      setApplications(apps);
      setEnquiries(enqs);
    } catch (err: any) {
      addToast('Failed to load admission data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.updateApplicationStatus(id, status);
      addToast(`Application status updated to ${status}`, 'success');
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleEnroll = async (id: string) => {
    try {
      const res = await api.enrollApplication(id);
      addToast(`Enrolled successfully! Admission No: ${res.admission_number}`, 'success');
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAdmissionApplication(newApp);
      addToast('Application submitted successfully', 'success');
      setShowAppModal(false);
      setNewApp({ studentName: '', gradeApplying: 'Grade 9', parentName: '', parentEmail: '', parentPhone: '', address: '' });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createAdmissionEnquiry(newEnquiry);
      addToast('Admission enquiry logged', 'success');
      setShowEnquiryModal(false);
      setNewEnquiry({ studentName: '', gradeApplying: 'Grade 9', parentName: '', email: '', phone: '', notes: '' });
      fetchData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const filteredApps = applications.filter(a => 
    a.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.applicationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.parentName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredEnquiries = enquiries.filter(e =>
    e.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.parentName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#EAF2FF] text-[#0B3D91] dark:bg-blue-950 dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-800">
              Module 1: Admissions & Enrollment
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">Admissions Lifecycle Management</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Manage enquiries, review application documents, approve candidates and enroll students.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowEnquiryModal(true)}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl flex items-center space-x-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Admission Enquiry</span>
          </button>
          <button
            onClick={() => setShowAppModal(true)}
            className="px-4 py-2 bg-[#0B3D91] dark:bg-emerald-600 hover:bg-[#102A56] text-white text-xs font-semibold rounded-xl flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>New Application</span>
          </button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-gray-500 dark:text-gray-400">Total Applications</span>
          <p className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">{applications.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-amber-600 dark:text-amber-400">Under Review</span>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
            {applications.filter(a => a.status === 'UNDER_REVIEW' || a.status === 'SUBMITTED').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-emerald-600 dark:text-emerald-400">Approved for Enrollment</span>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {applications.filter(a => a.status === 'APPROVED').length}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-[#E2E8F0] dark:border-slate-800">
          <span className="text-xs text-blue-600 dark:text-blue-400">Fully Enrolled</span>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {applications.filter(a => a.status === 'ENROLLED').length}
          </p>
        </div>
      </div>

      {/* Main Tabs & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('applications')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'applications'
                  ? 'bg-[#0B3D91] text-white dark:bg-emerald-600'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              Applications Pipeline ({applications.length})
            </button>
            <button
              onClick={() => setActiveTab('enquiries')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'enquiries'
                  ? 'bg-[#0B3D91] text-white dark:bg-emerald-600'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              Admission Enquiries ({enquiries.length})
            </button>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, app #..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#0B3D91] dark:text-white"
            />
          </div>
        </div>

        {/* Applications View */}
        {activeTab === 'applications' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">App #</th>
                  <th className="py-3 px-4">Applicant Student</th>
                  <th className="py-3 px-4">Grade Applying</th>
                  <th className="py-3 px-4">Guardian Contact</th>
                  <th className="py-3 px-4">Docs Verified</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredApps.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-gray-400">
                      No applications found. Click "New Application" to submit one.
                    </td>
                  </tr>
                ) : (
                  filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-mono font-semibold text-gray-700 dark:text-gray-300">
                        {app.applicationNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-gray-900 dark:text-white">{app.studentName}</span>
                      </td>
                      <td className="py-3.5 px-4">{app.gradeApplying}</td>
                      <td className="py-3.5 px-4">
                        <div className="text-gray-800 dark:text-gray-200">{app.parentName}</div>
                        <div className="text-[10px] text-gray-400 flex items-center space-x-2 mt-0.5">
                          <span className="flex items-center"><Mail className="w-3 h-3 mr-1" />{app.parentEmail}</span>
                          <span className="flex items-center"><Phone className="w-3 h-3 mr-1" />{app.parentPhone}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        {app.documentsVerified ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <FileCheck className="w-3 h-3 mr-1" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <Clock className="w-3 h-3 mr-1" /> Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          app.status === 'ENROLLED' ? 'bg-[#EAF2FF] text-[#0B3D91] dark:bg-blue-950 dark:text-blue-300' :
                          app.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300' :
                          app.status === 'REJECTED' ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300' :
                          'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                        }`}>
                          {app.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          {app.status === 'SUBMITTED' && (
                            <button
                              onClick={() => handleUpdateStatus(app.id, 'DOCUMENTS_VERIFIED')}
                              className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[10px] font-semibold rounded border border-amber-200"
                            >
                              Verify Docs
                            </button>
                          )}
                          {app.status === 'DOCUMENTS_VERIFIED' && (
                            <>
                              <button
                                onClick={() => handleUpdateStatus(app.id, 'APPROVED')}
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[10px] font-semibold rounded border border-emerald-200"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(app.id, 'REJECTED')}
                                className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-900 text-[10px] font-semibold rounded border border-rose-200"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {app.status === 'APPROVED' && (
                            <button
                              onClick={() => handleEnroll(app.id)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold rounded flex items-center space-x-1 shadow-xs"
                            >
                              <GraduationCap className="w-3 h-3" />
                              <span>1-Click Enroll</span>
                            </button>
                          )}
                          {app.status === 'ENROLLED' && (
                            <span className="text-[10px] text-gray-400 font-mono">Enrolled: {app.enrolledStudentId?.substring(0, 8)}...</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Enquiries View */}
        {activeTab === 'enquiries' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Grade</th>
                  <th className="py-3 px-4">Guardian Contact</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredEnquiries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      No enquiries recorded. Click "Admission Enquiry" to add one.
                    </td>
                  </tr>
                ) : (
                  filteredEnquiries.map((enq) => (
                    <tr key={enq.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{enq.studentName}</td>
                      <td className="py-3.5 px-4">{enq.gradeApplying}</td>
                      <td className="py-3.5 px-4">
                        <div>{enq.parentName}</div>
                        <div className="text-[10px] text-gray-400">{enq.email} | {enq.phone}</div>
                      </td>
                      <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{enq.notes || '-'}</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300">
                          {enq.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: New Application */}
      {showAppModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Submit New Admission Application</h2>
            <form onSubmit={handleCreateApplication} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Student Full Name *</label>
                <input
                  required
                  type="text"
                  value={newApp.studentName}
                  onChange={(e) => setNewApp({ ...newApp, studentName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Leo Vance"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Grade Applying *</label>
                <select
                  value={newApp.gradeApplying}
                  onChange={(e) => setNewApp({ ...newApp, gradeApplying: e.target.value })}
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
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Parent/Guardian Name *</label>
                <input
                  required
                  type="text"
                  value={newApp.parentName}
                  onChange={(e) => setNewApp({ ...newApp, parentName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="e.g. Eleanor Vance"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={newApp.parentEmail}
                    onChange={(e) => setNewApp({ ...newApp, parentEmail: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="parent@example.com"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Phone *</label>
                  <input
                    required
                    type="tel"
                    value={newApp.parentPhone}
                    onChange={(e) => setNewApp({ ...newApp, parentPhone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="+1 555-0199"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Residential Address</label>
                <input
                  type="text"
                  value={newApp.address}
                  onChange={(e) => setNewApp({ ...newApp, address: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  placeholder="Street, City, Postal Code"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAppModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: New Enquiry */}
      {showEnquiryModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-md w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Log Admission Enquiry</h2>
            <form onSubmit={handleCreateEnquiry} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Student Name *</label>
                <input
                  required
                  type="text"
                  value={newEnquiry.studentName}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, studentName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Grade Applying *</label>
                <input
                  required
                  type="text"
                  value={newEnquiry.gradeApplying}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, gradeApplying: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Parent Name *</label>
                <input
                  required
                  type="text"
                  value={newEnquiry.parentName}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, parentName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={newEnquiry.email}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, email: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Phone *</label>
                  <input
                    required
                    type="tel"
                    value={newEnquiry.phone}
                    onChange={(e) => setNewEnquiry({ ...newEnquiry, phone: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Inquiry Notes</label>
                <textarea
                  rows={2}
                  value={newEnquiry.notes}
                  onChange={(e) => setNewEnquiry({ ...newEnquiry, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEnquiryModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Enquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdmissionsPage;

