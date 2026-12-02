export interface AdmissionEnquiry {
  id: string;
  campusId: string;
  studentName: string;
  gradeApplying: string;
  parentName: string;
  email: string;
  phone: string;
  status: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';
  notes?: string;
  createdAt: string;
}

export interface AdmissionApplication {
  id: string;
  campusId: string;
  applicationNumber: string;
  studentName: string;
  dateOfBirth?: string;
  gender?: string;
  gradeApplying: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  address?: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'DOCUMENTS_VERIFIED' | 'APPROVED' | 'REJECTED' | 'ENROLLED';
  documentsVerified: boolean;
  reviewNotes?: string;
  enrolledStudentId?: string;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  campusId: string;
  admissionNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string;
  classGrade: string;
  section: string;
  rollNumber?: number;
  status: 'ACTIVE' | 'INACTIVE' | 'TRANSFERRED' | 'SUSPENDED' | 'GRADUATED';
  admissionDate: string;
  emergencyPhone?: string;
  address?: string;
}

export interface StudentGuardian {
  id: string;
  studentId: string;
  guardianName: string;
  relationship: string;
  phone: string;
  email?: string;
  isPrimary: boolean;
}

export interface Student360Data {
  student: StudentProfile;
  guardians: StudentGuardian[];
  medicalRecord?: {
    bloodGroup?: string;
    allergies?: string;
    medicalNotes?: string;
  };
  disciplinaryRecords?: Array<{
    id: string;
    date: string;
    incidentType: string;
    description: string;
    actionTaken: string;
  }>;
  attendancePct: number;
  unpaidFees: number;
}

export interface StaffMember {
  id: string;
  campusId: string;
  campusName?: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  email: string;
  phone?: string;
  role: 'TEACHER' | 'ADMIN' | 'ACCOUNTANT' | 'PRINCIPAL' | 'NURSE' | 'SUPPORT';
  department: string;
  designation: string;
  qualification: string;
  employmentStatus: 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  joinDate: string;
  workloadPeriodsPerWeek: number;
}

export interface AcademicYear {
  id: string;
  campusId: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface SchoolClass {
  id: string;
  campusId: string;
  name: string;
  gradeLevel: number;
}

export interface ClassSection {
  id: string;
  schoolClassId: string;
  name: string;
  roomNumber: string;
  capacity: number;
}

export interface AcademicSubject {
  id: string;
  campusId: string;
  name: string;
  code: string;
  credits: number;
}

export interface SubjectAllocation {
  id: string;
  campusId: string;
  sectionId: string;
  subjectId: string;
  teacherId: string;
  periodsPerWeek: number;
  subjectName?: string;
  teacherName?: string;
  sectionName?: string;
}

export interface TimetableSlot {
  id: string;
  timetableId: string;
  dayOfWeek: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName?: string;
  teacherId: string;
  teacherName?: string;
  roomNumber: string;
}

export interface Timetable {
  id: string;
  campusId: string;
  sectionId: string;
  academicYearId: string;
  name: string;
  status: 'DRAFT' | 'PUBLISHED';
  slots?: TimetableSlot[];
}

export interface StudentAttendance {
  id: string;
  campusId: string;
  studentId: string;
  studentName?: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  remarks?: string;
}

export interface LeaveApplication {
  id: string;
  campusId: string;
  applicantType: 'STUDENT' | 'STAFF';
  applicantId: string;
  applicantName: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface Assignment {
  id: string;
  campusId: string;
  sectionId: string;
  subjectId: string;
  subjectName?: string;
  teacherId: string;
  teacherName?: string;
  title: string;
  description: string;
  maxMarks: number;
  dueDate: string;
  submissionCount?: number;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  submissionText?: string;
  fileUrl?: string;
  submittedAt: string;
  status: 'SUBMITTED' | 'GRADED' | 'LATE';
  marksAwarded?: number;
  feedback?: string;
  grade?: string;
}

export interface Examination {
  id: string;
  campusId: string;
  academicYearId: string;
  name: string;
  examType: string;
  startDate: string;
  endDate: string;
  isPublished: boolean;
}

export interface ExamSchedule {
  id: string;
  examinationId: string;
  sectionId: string;
  subjectId: string;
  subjectName?: string;
  examDate: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  maxMarks: number;
  passingMarks: number;
}

export interface ExamMark {
  id: string;
  examScheduleId: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  marksObtained: number;
  grade: string;
  remarks?: string;
}

export interface ReportCard {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  classGrade: string;
  section: string;
  examinationName: string;
  marks: Array<{
    subjectName: string;
    marksObtained: number;
    maxMarks: number;
    grade: string;
    gpa: number;
  }>;
  totalMarks: number;
  maxTotalMarks: number;
  percentage: number;
  overallGpa: number;
  overallGrade: string;
}

export interface FeeStructure {
  id: string;
  campusId: string;
  academicYearId: string;
  classGrade: string;
  feeCategory: string;
  amount: number;
  frequency: string;
}

export interface StudentInvoice {
  id: string;
  campusId: string;
  studentId: string;
  studentName?: string;
  admissionNumber?: string;
  className?: string;
  section?: string;
  invoiceNumber: string;
  title: string;
  amount: number;
  total?: number;
  subtotal?: number;
  discount?: number;
  paidAmount: number;
  balance?: number;
  invoiceDate?: string;
  dueDate: string;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdBy?: string;
  items?: Array<{ title: string; amount: number; feeCategory?: string }>;
  notes?: string;
  requires_approval?: boolean;
}

export interface FeePayment {
  id: string;
  campusId: string;
  invoiceId: string;
  invoiceNumber?: string;
  studentName?: string;
  transactionReference: string;
  amount: number;
  paymentMode: string;
  paymentDate: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  idempotencyKey: string;
  receiptUrl?: string;
}

export interface SalarySlip {
  id: string;
  campusId: string;
  staffId: string;
  staffName: string;
  employeeId: string;
  month: number;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'GENERATED' | 'PAID';
  paidDate?: string;
}

export interface LibraryBook {
  id: string;
  campusId: string;
  title: string;
  author: string;
  isbn: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
}

export interface TransportRoute {
  id: string;
  campusId: string;
  routeName: string;
  routeCode: string;
  startPoint: string;
  endPoint: string;
  pickupPointsJson?: string;
}

export interface TransportVehicle {
  id: string;
  campusId: string;
  vehicleNumber: string;
  vehicleType: string;
  capacity: number;
  driverName: string;
  driverPhone: string;
  status: 'ACTIVE' | 'MAINTENANCE' | 'INACTIVE';
}

export interface InventoryItem {
  id: string;
  campusId: string;
  itemName: string;
  itemCode: string;
  category: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  unitCost: number;
}

// ============================================================================
// PHASE 3: ENTERPRISE WORKFLOWS, COMMUNICATION, BI & AI INTELLIGENCE
// ============================================================================

export interface ApprovalRequestItem {
  id: string;
  campus_id: string;
  workflow_type: string;
  entity_id: string;
  entity_title: string;
  applicant_id: string;
  applicant_name: string;
  current_stage: number;
  total_stages: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'ESCALATED';
  approver_role: string;
  comments?: string;
  rejection_reason?: string;
  created_at: string;
  approver_id?: string;
  approver_name?: string;
  decided_at?: string;
  approval_timestamp?: string;
  rejection_timestamp?: string;
}

export interface SchoolAnnouncementItem {
  id: string;
  campus_id: string;
  title: string;
  content: string;
  target_role: string;
  priority: 'NORMAL' | 'IMPORTANT' | 'URGENT';
  published_by: string;
  published_date: string;
  created_at?: string;
  author_name?: string;
}

export interface DirectMessageItem {
  id: string;
  campus_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  recipient_id: string;
  recipient_name: string;
  subject: string;
  body: string;
  is_read: boolean;
  student_id?: string;
  created_at: string;
}

export interface AcademicReportData {
  report_title: string;
  campus_id: string;
  academic_year: string;
  summary: {
    total_students_assessed: number;
    average_school_percentage: number;
    pass_rate_pct: number;
    top_performing_subject: string;
    improvement_focus_subject?: string;
  };
  grade_distribution: Array<{
    grade: string;
    range: string;
    count: number;
    percentage: number;
  }>;
  subject_benchmarks: Array<{
    subject: string;
    average_score: number;
    pass_rate?: number;
  }>;
}

export interface FinancialReportData {
  report_title: string;
  campus_id: string;
  fiscal_period: string;
  totals: {
    gross_billed_fees: number;
    collected_to_date: number;
    outstanding_dues: number;
    scholarships_granted: number;
    collection_rate_pct: number;
  };
  fee_head_breakdown: Array<{
    category: string;
    billed: number;
    collected: number;
    rate: number;
  }>;
  operational_expenses: {
    budget_allocated: number;
    actual_incurred: number;
    favorable_variance: number;
    major_cost_centers: Array<{
      center: string;
      spent: number;
    }>;
  };
}

export interface AdmissionsReportData {
  report_title: string;
  campus_id: string;
  period: string;
  funnel: {
    enquiries_logged: number;
    applications_submitted: number;
    documents_verified: number;
    approved: number;
    enrolled: number;
    conversion_rate_pct: number;
  };
  grade_demand: Array<{
    grade: string;
    enquiries: number;
    enrolled: number;
    capacity: number;
  }>;
}

export interface EarlyWarningItem {
  id: string;
  student_id: string;
  student_name: string;
  class_grade: string;
  risk_level: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  risk_score: number;
  primary_factors: string[];
  suggested_action: string;
  confidence_score: number;
  evaluated_at: string;
}

export interface AcademicInterventionItem {
  id: string;
  student_id: string;
  student_name: string;
  assigned_by: string;
  intervention_type: string;
  target_subject?: string;
  notes: string;
  status: string;
  created_at: string;
}

export interface RAGChatResponse {
  answer: string;
  citations: Array<{
    document: string;
    section: string;
    chunk_id?: string;
  }>;
  confidence_score: number;
  role_scoped: boolean;
  conversation_id: string;
  latency_ms: number;
}

export interface OCRProcessResult {
  document_type: string;
  extracted_fields: Record<string, any>;
  confidence_score: number;
  ocr_raw_text: string;
  status: string;
  human_review_required: boolean;
}

export interface AIAdminStats {
  ai_service_uptime_pct: number;
  total_queries_processed_today: number;
  average_inference_latency_ms: number;
  rag_cache_hit_ratio_pct: number;
  token_usage: {
    prompt_tokens_mtd: number;
    completion_tokens_mtd: number;
    cost_estimate_usd: number;
  };
  model_distribution: {
    gemini_embeddings: string;
    llm_inference: string;
    ocr_vision: string;
  };
}

export interface AIAdminHealth {
  status: string;
  llm_provider: string;
  vector_database: string;
  ocr_engine: string;
  early_warning_model: string;
  timestamp: string;
}

