import { 
  AuthResponse, 
  UserProfile, 
  Campus, 
  AuditLog,
  SuperAdminDashboardData,
  SchoolAdminDashboardData,
  TeacherDashboardData,
  ParentDashboardData,
  AccountantDashboardData,
  UserRecord,
  UserCreatePayload
} from '../types';

import {
  AdmissionEnquiry,
  AdmissionApplication,
  StudentProfile,
  Student360Data,
  StaffMember,
  AcademicYear,
  SchoolClass,
  ClassSection,
  AcademicSubject,
  SubjectAllocation,
  Timetable,
  TimetableSlot,
  StudentAttendance,
  LeaveApplication,
  Assignment,
  AssignmentSubmission,
  Examination,
  ExamSchedule,
  ExamMark,
  ReportCard,
  FeeStructure,
  StudentInvoice,
  FeePayment,
  SalarySlip,
  LibraryBook,
  TransportRoute,
  TransportVehicle,
  InventoryItem,
  ApprovalRequestItem,
  SchoolAnnouncementItem,
  DirectMessageItem,
  AcademicReportData,
  FinancialReportData,
  AdmissionsReportData,
  EarlyWarningItem,
  AcademicInterventionItem,
  RAGChatResponse,
  OCRProcessResult,
  AIAdminStats,
  AIAdminHealth
} from '../types/erp';

const rawApiBase = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const API_BASE = (rawApiBase.startsWith('http') && !rawApiBase.endsWith('/api/v1'))
  ? `${rawApiBase}/api/v1`
  : rawApiBase;

class ApiService {
  private getHeaders(): HeadersInit {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = localStorage.getItem('campusconnect_access_token') || localStorage.getItem('nuvox_access_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const campusId = localStorage.getItem('campusconnect_active_campus_id') || localStorage.getItem('nuvox_active_campus_id');
    if (campusId) {
      headers['X-Campus-Id'] = campusId;
    }
    return headers;
  }

  private async fetchEndpoint(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const url = `${API_BASE}${endpoint}`;
    const headers = { ...this.getHeaders(), ...(options.headers as Record<string, string>) };

    let res: Response;
    try {
      res = await fetch(url, { ...options, headers });
    } catch (netErr: any) {
      console.error('[Network Error on fetch]:', url, netErr);
      throw new Error('Unable to connect to the school server. Please verify backend availability.');
    }

    if (res.status === 401) {
      const existingToken = localStorage.getItem('campusconnect_access_token') || localStorage.getItem('nuvox_access_token');
      if (existingToken && endpoint === '/auth/me') {
        localStorage.removeItem('campusconnect_access_token');
        localStorage.removeItem('campusconnect_refresh_token');
        localStorage.removeItem('nuvox_access_token');
        localStorage.removeItem('nuvox_refresh_token');
        window.location.href = '/login';
      }
    }

    if (!res.ok) {
      let errorMsg = '';
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        errorMsg = 'Unable to connect to the school server. Please try again.';
      } else if (res.status === 401) {
        errorMsg = 'Invalid email or password.';
      } else if (res.status === 403) {
        errorMsg = 'Access denied. Your account is inactive or lacks authorization.';
      } else if (res.status >= 500) {
        errorMsg = 'Something went wrong. Please try again later.';
      } else {
        errorMsg = `Request failed with status ${res.status}`;
      }

      try {
        const errorJson = await res.json();
        // If server provided a specific friendly detail message, use it
        if (errorJson.detail && typeof errorJson.detail === 'string') {
          errorMsg = errorJson.detail;
        } else if (errorJson.error?.message) {
          errorMsg = errorJson.error.message;
        }
      } catch {
        // Fallback to human-readable errorMsg above
      }
      throw new Error(errorMsg);
    }

    return res;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const res = await this.fetchEndpoint(endpoint, options);
    const result = await res.json();
    if (result && typeof result === 'object' && 'data' in result && result.success === true) {
      return result.data as T;
    }
    return result as T;
  }

  // Auth APIs
  async login(email: string, password: string, remember_me = false): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me })
    });
  }

  async adminLogin(email: string, password: string, remember_me = false): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me })
    });
  }

  async register(full_name: string, email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password })
    });
  }

  async changePassword(current_password: string, new_password: string, confirm_password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password, confirm_password })
    });
  }

  async directCreateUser(payload: { email: string; full_name: string; role_name: string; phone?: string; campus_id?: string; password?: string }): Promise<{ user: UserRecord; temp_password: string; message: string }> {
    return this.request<{ user: UserRecord; temp_password: string; message: string }>('/users/create', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async provisionStudentParent(payload: {
    parent_email: string;
    parent_name: string;
    parent_phone?: string;
    parent_password?: string;
    student_email: string;
    student_name: string;
    admission_number?: string;
    class_name?: string;
    section?: string;
    student_phone?: string;
    student_password?: string;
    campus_id?: string;
  }): Promise<{ parent: UserRecord; parent_temp_password: string; student: UserRecord; student_temp_password: string; message: string }> {
    return this.request('/users/provision-student-parent', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async createStudentUser(payload: {
    full_name: string;
    email: string;
    admission_number: string;
    class_name: string;
    section: string;
    academic_year?: string;
    date_of_birth?: string;
    phone?: string;
    campus_id?: string;
    password?: string;
  }): Promise<{
    student: UserRecord;
    temp_password: string;
    admission_number: string;
    class_name: string;
    section: string;
    academic_year: string;
    message: string;
  }> {
    return this.request('/users/create-student', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async adminResetPassword(userId: string, new_password?: string): Promise<{ success: boolean; message: string; temp_password: string }> {
    return this.request(`/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ new_password })
    });
  }

  async getOAuthStatus(): Promise<{ google_configured: boolean; facebook_configured: boolean; google_client_id: string | null }> {
    return this.request('/auth/oauth/status');
  }

  async getMe(): Promise<UserProfile> {
    return this.request<UserProfile>('/auth/me');
  }

  async switchCampus(campusId: string): Promise<UserProfile> {
    return this.request<UserProfile>('/auth/switch-campus', {
      method: 'POST',
      body: JSON.stringify({ campus_id: campusId })
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      localStorage.removeItem('campusconnect_access_token');
      localStorage.removeItem('campusconnect_refresh_token');
      localStorage.removeItem('campusconnect_active_campus_id');
      localStorage.removeItem('nuvox_access_token');
      localStorage.removeItem('nuvox_refresh_token');
      localStorage.removeItem('nuvox_active_campus_id');
    }
  }

  // Campuses
  async getCampuses(): Promise<Campus[]> {
    return this.request<Campus[]>('/campuses');
  }

  async createCampus(campus: Partial<Campus>): Promise<Campus> {
    return this.request<Campus>('/campuses', {
      method: 'POST',
      body: JSON.stringify(campus)
    });
  }

  // User Management
  async getUsers(role?: string, campusId?: string): Promise<UserRecord[]> {
    const params = new URLSearchParams();
    if (role) params.append('role', role);
    if (campusId) params.append('campus_id', campusId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<UserRecord[]>(`/users${qs}`);
  }

  async createUser(data: UserCreatePayload): Promise<UserRecord> {
    return this.request<UserRecord>('/users', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async updateUserStatus(userId: string, status: string): Promise<UserRecord> {
    return this.request<UserRecord>(`/users/${userId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }

  async resendUserInvitation(userId: string): Promise<{ success: boolean; message: string; invitation_token: string }> {
    return this.request(`/users/${userId}/resend-invitation`, {
      method: 'POST'
    });
  }

  // Audit Logs
  async getAuditLogs(limit = 50, campusId?: string): Promise<AuditLog[]> {
    const query = campusId ? `?limit=${limit}&campus_id=${campusId}` : `?limit=${limit}`;
    return this.request<AuditLog[]>(`/audit-logs${query}`);
  }

  // Dashboards
  async getSuperAdminDashboard(): Promise<SuperAdminDashboardData> {
    return this.request<SuperAdminDashboardData>('/dashboard/super-admin');
  }

  async getSchoolAdminDashboard(): Promise<SchoolAdminDashboardData> {
    return this.request<SchoolAdminDashboardData>('/dashboard/school-admin');
  }

  async getTeacherDashboard(): Promise<TeacherDashboardData> {
    return this.request<TeacherDashboardData>('/dashboard/teacher');
  }

  async getParentDashboard(childId?: string): Promise<ParentDashboardData> {
    const query = childId ? `?child_id=${childId}` : '';
    return this.request<ParentDashboardData>(`/dashboard/parent${query}`);
  }

  async getAccountantDashboard(): Promise<AccountantDashboardData> {
    return this.request<AccountantDashboardData>('/dashboard/finance-hr');
  }

  // Health
  async getHealth(): Promise<{ status: string; database: string }> {
    return this.request<{ status: string; database: string }>('/health');
  }

  // ----------------------------------------------------
  // PHASE 2 CORE SCHOOL MANAGEMENT ERP APIs
  // ----------------------------------------------------

  // 1. Admissions
  async getAdmissionEnquiries(): Promise<AdmissionEnquiry[]> {
    return this.request<AdmissionEnquiry[]>('/core/admissions/enquiries');
  }

  async createAdmissionEnquiry(enquiry: Partial<AdmissionEnquiry>): Promise<AdmissionEnquiry> {
    return this.request<AdmissionEnquiry>('/core/admissions/enquiries', {
      method: 'POST',
      body: JSON.stringify(enquiry)
    });
  }

  async getAdmissionApplications(): Promise<AdmissionApplication[]> {
    return this.request<AdmissionApplication[]>('/core/admissions/applications');
  }

  async createAdmissionApplication(app: Partial<AdmissionApplication>): Promise<AdmissionApplication> {
    return this.request<AdmissionApplication>('/core/admissions/applications', {
      method: 'POST',
      body: JSON.stringify(app)
    });
  }

  async updateApplicationStatus(id: string, status: string, notes?: string): Promise<AdmissionApplication> {
    return this.request<AdmissionApplication>(`/core/admissions/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, notes })
    });
  }

  async enrollApplication(id: string): Promise<{ message: string; student_id: string; admission_number: string }> {
    return this.request<{ message: string; student_id: string; admission_number: string }>(`/core/admissions/applications/${id}/enroll`, {
      method: 'POST'
    });
  }

  // 2. Student 360° Management
  async getStudents(query?: string): Promise<StudentProfile[]> {
    const q = query ? `?q=${encodeURIComponent(query)}` : '';
    return this.request<StudentProfile[]>(`/core/students${q}`);
  }

  async createStudent(student: Partial<StudentProfile>): Promise<StudentProfile> {
    return this.request<StudentProfile>('/core/students', {
      method: 'POST',
      body: JSON.stringify(student)
    });
  }

  async getStudent360(studentId: string): Promise<Student360Data> {
    return this.request<Student360Data>(`/core/students/${studentId}/360`);
  }

  // 3. Staff & Faculty
  async getStaff(): Promise<StaffMember[]> {
    return this.request<StaffMember[]>('/core/staff');
  }

  async createStaff(staff: Partial<StaffMember>): Promise<StaffMember> {
    return this.request<StaffMember>('/core/staff', {
      method: 'POST',
      body: JSON.stringify(staff)
    });
  }

  // 4. Academic Configuration
  async getAcademicYears(): Promise<AcademicYear[]> {
    return this.request<AcademicYear[]>('/core/academics/years');
  }

  async createAcademicYear(year: Partial<AcademicYear>): Promise<AcademicYear> {
    return this.request<AcademicYear>('/core/academics/years', {
      method: 'POST',
      body: JSON.stringify(year)
    });
  }

  async getSchoolClasses(): Promise<SchoolClass[]> {
    return this.request<SchoolClass[]>('/core/academics/classes');
  }

  async createSchoolClass(schoolClass: Partial<SchoolClass>): Promise<SchoolClass> {
    return this.request<SchoolClass>('/core/academics/classes', {
      method: 'POST',
      body: JSON.stringify(schoolClass)
    });
  }

  async updateSchoolClass(id: string, schoolClass: Partial<SchoolClass>): Promise<SchoolClass> {
    return this.request<SchoolClass>(`/core/academics/classes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(schoolClass)
    });
  }

  async getClassSections(classId?: string): Promise<ClassSection[]> {
    const q = classId ? `?class_id=${classId}` : '';
    return this.request<ClassSection[]>(`/core/academics/sections${q}`);
  }

  async createClassSection(section: Partial<ClassSection>): Promise<ClassSection> {
    return this.request<ClassSection>('/core/academics/sections', {
      method: 'POST',
      body: JSON.stringify(section)
    });
  }

  async updateClassSection(id: string, section: Partial<ClassSection>): Promise<ClassSection> {
    return this.request<ClassSection>(`/core/academics/sections/${id}`, {
      method: 'PUT',
      body: JSON.stringify(section)
    });
  }

  async getAcademicSubjects(): Promise<AcademicSubject[]> {
    return this.request<AcademicSubject[]>('/core/academics/subjects');
  }

  async createAcademicSubject(subject: Partial<AcademicSubject>): Promise<AcademicSubject> {
    return this.request<AcademicSubject>('/core/academics/subjects', {
      method: 'POST',
      body: JSON.stringify(subject)
    });
  }

  async getSubjectAllocations(): Promise<SubjectAllocation[]> {
    return this.request<SubjectAllocation[]>('/core/academics/allocations');
  }

  async createSubjectAllocation(allocation: Partial<SubjectAllocation>): Promise<SubjectAllocation> {
    return this.request<SubjectAllocation>('/core/academics/allocations', {
      method: 'POST',
      body: JSON.stringify(allocation)
    });
  }

  // 5. Timetable Engine
  async getTimetable(sectionId?: string): Promise<Timetable | Timetable[]> {
    const q = sectionId ? `?section_id=${sectionId}` : '';
    return this.request<Timetable | Timetable[]>(`/core/timetable${q}`);
  }

  async generateTimetable(payload: { section_id: string; academic_year_id: string; name: string }): Promise<Timetable> {
    return this.request<Timetable>('/core/timetable/generate', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async createTimetableSlot(slot: Partial<TimetableSlot>): Promise<TimetableSlot> {
    return this.request<TimetableSlot>('/core/timetable/slots', {
      method: 'POST',
      body: JSON.stringify(slot)
    });
  }

  async checkTimetableClash(slot: Partial<TimetableSlot>): Promise<{ clash: boolean; reason?: string }> {
    return this.request<{ clash: boolean; reason?: string }>('/core/timetable/check-clash', {
      method: 'POST',
      body: JSON.stringify(slot)
    });
  }

  async publishTimetable(sectionId: string, status = 'PUBLISHED'): Promise<Timetable> {
    return this.request<Timetable>('/core/timetable/publish', {
      method: 'POST',
      body: JSON.stringify({ section_id: sectionId, status })
    });
  }

  async deleteTimetableSlot(slotId: string): Promise<any> {
    return this.request(`/core/timetable/slots/${slotId}`, {
      method: 'DELETE'
    });
  }

  // 6. Attendance Management
  async getStudentAttendance(date?: string, sectionId?: string, classId?: string): Promise<any[]> {
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (sectionId) params.append('section_id', sectionId);
    if (classId) params.append('class_id', classId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<any[]>(`/core/attendance/students${qs}`);
  }

  async recordBulkAttendance(date: string, records: Array<{ student_id: string; status: string; remarks?: string }>, sectionId?: string): Promise<any> {
    return this.request('/core/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify({ date, records, section_id: sectionId })
    });
  }

  // Student Performance Report
  async getStudentPerformanceReport(studentId: string): Promise<any> {
    return this.request(`/core/students/${studentId}/performance-report`);
  }

  async getLeaves(): Promise<LeaveApplication[]> {
    return this.request<LeaveApplication[]>('/core/attendance/leaves');
  }

  async submitLeave(leave: Partial<LeaveApplication>): Promise<LeaveApplication> {
    return this.request<LeaveApplication>('/core/attendance/leaves', {
      method: 'POST',
      body: JSON.stringify(leave)
    });
  }

  async updateLeaveStatus(id: string, status: string): Promise<LeaveApplication> {
    return this.request<LeaveApplication>(`/core/attendance/leaves/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  }

  // 7. Assignments & LMS
  async getAssignments(sectionId?: string): Promise<Assignment[]> {
    const q = sectionId ? `?section_id=${sectionId}` : '';
    return this.request<Assignment[]>(`/core/assignments${q}`);
  }

  async createAssignment(assignment: Partial<Assignment> & Record<string, any>): Promise<Assignment> {
    return this.request<Assignment>('/core/assignments', {
      method: 'POST',
      body: JSON.stringify(assignment)
    });
  }

  async publishAssignment(assignmentId: string): Promise<Assignment> {
    return this.request<Assignment>(`/core/assignments/${assignmentId}/publish`, {
      method: 'PUT'
    });
  }

  async getAssignmentSubmissions(assignmentId: string): Promise<AssignmentSubmission[]> {
    return this.request<AssignmentSubmission[]>(`/core/assignments/${assignmentId}/submissions`);
  }

  async submitAssignment(assignmentId: string, submission: { student_id: string; submission_text: string; file_url?: string }): Promise<AssignmentSubmission> {
    return this.request<AssignmentSubmission>(`/core/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify(submission)
    });
  }

  async gradeSubmission(submissionId: string, marks: number, feedback?: string, grade?: string, status = 'GRADED'): Promise<AssignmentSubmission> {
    return this.request<AssignmentSubmission>(`/core/assignments/submissions/${submissionId}/grade`, {
      method: 'POST',
      body: JSON.stringify({ marks_awarded: marks, feedback, grade, status })
    });
  }

  async getAllSubmissions(params?: { assignmentId?: string; studentId?: string; status?: string }): Promise<AssignmentSubmission[]> {
    const query = new URLSearchParams();
    if (params?.assignmentId) query.append('assignment_id', params.assignmentId);
    if (params?.studentId) query.append('student_id', params.studentId);
    if (params?.status) query.append('status', params.status);
    const qs = query.toString() ? `?${query.toString()}` : '';
    return this.request<AssignmentSubmission[]>(`/core/assignments/submissions${qs}`);
  }

  async getStudentSubmissions(studentId: string): Promise<AssignmentSubmission[]> {
    return this.request<AssignmentSubmission[]>(`/core/students/${studentId}/submissions`);
  }

  // 8. Examinations & Results
  async getExaminations(): Promise<Examination[]> {
    return this.request<Examination[]>('/core/examinations');
  }

  async createExamination(exam: Partial<Examination>): Promise<Examination> {
    return this.request<Examination>('/core/examinations', {
      method: 'POST',
      body: JSON.stringify(exam)
    });
  }

  async getExamSchedules(examinationId?: string): Promise<ExamSchedule[]> {
    const q = examinationId ? `?examination_id=${examinationId}` : '';
    return this.request<ExamSchedule[]>(`/core/examinations/schedules${q}`);
  }

  async createExamSchedule(schedule: Partial<ExamSchedule>): Promise<ExamSchedule> {
    return this.request<ExamSchedule>('/core/examinations/schedules', {
      method: 'POST',
      body: JSON.stringify(schedule)
    });
  }

  async getExamMarks(scheduleId?: string): Promise<ExamMark[]> {
    const q = scheduleId ? `?schedule_id=${scheduleId}` : '';
    return this.request<ExamMark[]>(`/core/examinations/marks${q}`);
  }

  async recordExamMarks(marks: Array<{ exam_schedule_id: string; student_id: string; marks_obtained: number; remarks?: string }>): Promise<{ recorded: number }> {
    return this.request<{ recorded: number }>('/core/examinations/marks', {
      method: 'POST',
      body: JSON.stringify({ marks })
    });
  }

  async getReportCard(studentId: string, examinationId?: string): Promise<ReportCard> {
    const q = examinationId ? `?examination_id=${examinationId}` : '';
    return this.request<ReportCard>(`/core/examinations/report-card/${studentId}${q}`);
  }

  // 9. Fees & Finance
  async getFeeStructures(): Promise<FeeStructure[]> {
    return this.request<FeeStructure[]>('/core/finance/fee-structures');
  }

  async createFeeStructure(fee: Partial<FeeStructure>): Promise<FeeStructure> {
    return this.request<FeeStructure>('/core/finance/fee-structures', {
      method: 'POST',
      body: JSON.stringify(fee)
    });
  }

  async getInvoices(studentId?: string): Promise<StudentInvoice[]> {
    const q = studentId ? `?student_id=${studentId}` : '';
    return this.request<StudentInvoice[]>(`/core/finance/invoices${q}`);
  }

  async getInvoice(invoiceId: string): Promise<StudentInvoice> {
    return this.request<StudentInvoice>(`/core/finance/invoices/${invoiceId}`);
  }

  async createInvoice(invoice: Partial<StudentInvoice>): Promise<StudentInvoice> {
    return this.request<StudentInvoice>('/core/finance/invoices', {
      method: 'POST',
      body: JSON.stringify(invoice)
    });
  }

  async getPayments(): Promise<FeePayment[]> {
    return this.request<FeePayment[]>('/core/finance/payments');
  }

  async recordPayment(payment: { invoice_id: string; amount: number; payment_mode: string; idempotency_key: string }): Promise<FeePayment> {
    return this.request<FeePayment>('/core/finance/payments', {
      method: 'POST',
      body: JSON.stringify(payment)
    });
  }

  async getFinanceReconciliation(): Promise<{ total_collected: number; total_invoices: number; total_pending: number; collection_rate_pct: number; transaction_count: number }> {
    return this.request<{ total_collected: number; total_invoices: number; total_pending: number; collection_rate_pct: number; transaction_count: number }>('/core/finance/reconcile');
  }

  // 10. HR & Payroll
  async getSalarySlips(): Promise<SalarySlip[]> {
    return this.request<SalarySlip[]>('/core/hr/salary-slips');
  }

  async getPayrollPreview(month: number, year: number): Promise<{
    period: string;
    month: number;
    year: number;
    eligible_staff_count: number;
    total_payout: number;
    is_duplicate: boolean;
    staff_preview: Array<{
      staff_id: string;
      employee_id: string;
      staff_name: string;
      department: string;
      basic_pay: number;
      allowances: number;
      deductions: number;
      net_salary: number;
    }>;
  }> {
    return this.request(`/core/hr/payroll/preview?month=${month}&year=${year}`);
  }

  async generatePayroll(month: number, year: number): Promise<{ generated_count: number; total_payout: number }> {
    return this.request<{ generated_count: number; total_payout: number }>('/core/hr/generate-payroll', {
      method: 'POST',
      body: JSON.stringify({ month, year })
    });
  }

  // 11. Campus Operations
  async getLibraryBooks(): Promise<LibraryBook[]> {
    return this.request<LibraryBook[]>('/core/operations/library/books');
  }

  async createLibraryBook(book: Partial<LibraryBook>): Promise<LibraryBook> {
    return this.request<LibraryBook>('/core/operations/library/books', {
      method: 'POST',
      body: JSON.stringify(book)
    });
  }

  async getTransportRoutes(): Promise<TransportRoute[]> {
    return this.request<TransportRoute[]>('/core/operations/transport/routes');
  }

  async createTransportRoute(route: Partial<TransportRoute>): Promise<TransportRoute> {
    return this.request<TransportRoute>('/core/operations/transport/routes', {
      method: 'POST',
      body: JSON.stringify(route)
    });
  }

  async getTransportVehicles(): Promise<TransportVehicle[]> {
    return this.request<TransportVehicle[]>('/core/operations/transport/vehicles');
  }

  async createTransportVehicle(vehicle: Partial<TransportVehicle>): Promise<TransportVehicle> {
    return this.request<TransportVehicle>('/core/operations/transport/vehicles', {
      method: 'POST',
      body: JSON.stringify(vehicle)
    });
  }

  async getInventoryItems(): Promise<InventoryItem[]> {
    return this.request<InventoryItem[]>('/core/operations/inventory/items');
  }

  async createInventoryItem(item: Partial<InventoryItem>): Promise<InventoryItem> {
    return this.request<InventoryItem>('/core/operations/inventory/items', {
      method: 'POST',
      body: JSON.stringify(item)
    });
  }

  // ----------------------------------------------------
  // PHASE 3: WORKFLOWS, COMMUNICATION, BI & AI METHODS
  // ----------------------------------------------------

  // 12. Enterprise Approvals Engine
  async getPendingApprovals(workflowType?: string, status?: string): Promise<ApprovalRequestItem[]> {
    const params = new URLSearchParams();
    if (workflowType) params.append('workflow_type', workflowType);
    if (status) params.append('status', status);
    const q = params.toString() ? `?${params.toString()}` : '';
    return this.request<ApprovalRequestItem[]>(`/workflows/requests${q}`);
  }

  async getApprovalRequests(status?: string, workflowType?: string): Promise<ApprovalRequestItem[]> {
    return this.getPendingApprovals(workflowType, status);
  }

  async submitApprovalRequest(payload: { workflow_type: string; entity_id: string; entity_title: string; approver_role?: string; comments?: string }): Promise<ApprovalRequestItem> {
    return this.request<ApprovalRequestItem>('/workflows/submit', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async executeApprovalAction(approvalId: string, action: string, comments?: string, rejection_reason?: string): Promise<ApprovalRequestItem> {
    return this.request<ApprovalRequestItem>(`/workflows/${approvalId}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, comments, rejection_reason })
    });
  }

  // 13. Omnichannel Communication & Messaging
  async getAnnouncements(): Promise<SchoolAnnouncementItem[]> {
    return this.request<SchoolAnnouncementItem[]>('/communication/announcements');
  }

  async publishAnnouncement(payload: { title: string; content: string; target_role?: string; priority?: string; published_date?: string }): Promise<SchoolAnnouncementItem> {
    return this.request<SchoolAnnouncementItem>('/communication/announcements', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async getMessages(): Promise<DirectMessageItem[]> {
    return this.request<DirectMessageItem[]>('/communication/messages');
  }

  async sendMessage(payload: { recipient_id: string; subject: string; body: string; student_id?: string }): Promise<DirectMessageItem> {
    return this.request<DirectMessageItem>('/communication/messages', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async markMessageRead(messageId: string): Promise<void> {
    return this.request<void>(`/communication/messages/${messageId}/read`, { method: 'PUT' });
  }

  async getInAppNotifications(): Promise<Array<{ id: string; category: string; title: string; message: string; is_read: boolean; timestamp: string }>> {
    return this.request<Array<{ id: string; category: string; title: string; message: string; is_read: boolean; timestamp: string }>>('/communication/notifications');
  }

  // 14. Advanced BI Reports
  async getReportsAnalytics(classGrade?: string, sectionId?: string): Promise<any> {
    const params = new URLSearchParams();
    if (classGrade && classGrade !== 'ALL') params.append('class_grade', classGrade);
    if (sectionId && sectionId !== 'ALL') params.append('section_id', sectionId);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request<any>(`/reports/analytics${qs}`);
  }

  async getAcademicReport(): Promise<AcademicReportData> {
    return this.request<AcademicReportData>('/reports/academic');
  }

  async getAdmissionsReport(): Promise<AdmissionsReportData> {
    return this.request<AdmissionsReportData>('/reports/admissions');
  }

  async getFinancialReport(): Promise<FinancialReportData> {
    return this.request<FinancialReportData>('/reports/financial');
  }

  async exportReportsCsv(reportType: string, campusId?: string): Promise<Blob> {
    const params = new URLSearchParams({ report_type: reportType });
    const res = await this.fetchEndpoint(
      `/reports/export/csv?${params.toString()}`,
      campusId ? { headers: { 'X-Campus-Id': campusId } } : {}
    );
    return res.blob();
  }

  // 15. RAG AI School Assistant
  async queryAiAssistant(query: string, conversationId?: string): Promise<RAGChatResponse> {
    return this.request<RAGChatResponse>('/ai/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ query, conversation_id: conversationId })
    });
  }

  async getAiDocuments(): Promise<Array<{ title: string; section: string; accessible: boolean; target_roles: string[] }>> {
    return this.request<Array<{ title: string; section: string; accessible: boolean; target_roles: string[] }>>('/ai/assistant/documents');
  }

  // 16. Academic Early Warning & Interventions
  async getEarlyWarningIndicators(riskLevel?: string): Promise<EarlyWarningItem[]> {
    const q = riskLevel ? `?risk_level=${riskLevel}` : '';
    return this.request<EarlyWarningItem[]>(`/ai/early-warning${q}`);
  }

  async assignIntervention(payload: { student_id: string; intervention_type: string; target_subject?: string; notes: string }): Promise<AcademicInterventionItem> {
    return this.request<AcademicInterventionItem>('/ai/interventions', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async getInterventions(): Promise<AcademicInterventionItem[]> {
    return this.request<AcademicInterventionItem[]>('/ai/interventions');
  }

  // 17. OCR Document Intelligence
  async processDocumentOcr(documentType = 'BIRTH_CERTIFICATE'): Promise<OCRProcessResult> {
    return this.request<OCRProcessResult>(`/ai/ocr/process?document_type=${documentType}`, {
      method: 'POST'
    });
  }

  async verifyDocumentOcr(payload: { document_id: string; corrected_fields: any; approval_decision: string; verifier_notes?: string }): Promise<any> {
    return this.request<any>('/ai/ocr/verify', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  // 18. Predictive Analytics
  async predictAdmissions(): Promise<any> {
    return this.request<any>('/ai/predict/admissions');
  }

  async predictFinance(): Promise<any> {
    return this.request<any>('/ai/predict/finance');
  }

  // 19. AI Governance & Monitoring
  async getAiAdminStats(): Promise<AIAdminStats> {
    return this.request<AIAdminStats>('/ai/admin/stats');
  }

  async getAiAdminHealth(): Promise<AIAdminHealth> {
    return this.request<AIAdminHealth>('/ai/admin/health');
  }

  // 20. Attendance Personal History
  async getStudentAttendanceHistory(studentId?: string): Promise<any> {
    const q = studentId ? `?student_id=${studentId}` : '';
    return this.request<any>(`/core/attendance/student-history${q}`);
  }

  // 21. Digital Documents Locker
  async getStudentDocuments(studentId?: string): Promise<any[]> {
    const q = studentId ? `?student_id=${studentId}` : '';
    return this.request<any[]>(`/core/documents${q}`);
  }

  async uploadStudentDocument(payload: { title: string; category: string; file_size?: string; file_url?: string; student_id?: string }): Promise<any> {
    return this.request<any>('/core/documents/upload', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }

  async downloadSignedDocument(documentId: string): Promise<any> {
    return this.request<any>(`/core/documents/${documentId}/download-signed`);
  }

  async downloadOriginalDocument(documentId: string): Promise<any> {
    return this.request<any>(`/core/documents/${documentId}/download`);
  }

  async deleteStudentDocument(documentId: string): Promise<any> {
    return this.request<any>(`/core/documents/${documentId}`, {
      method: 'DELETE'
    });
  }
}

export const api = new ApiService();
