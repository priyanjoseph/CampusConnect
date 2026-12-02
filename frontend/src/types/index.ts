export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'ACCOUNTANT';

export interface CampusBrief {
  id: string;
  name: string;
  code: string;
  city: string;
  status: string;
  timezone?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  status: string;
  roles: UserRole[];
  permissions: string[];
  default_campus_id?: string;
  active_campus_id?: string;
  campuses: CampusBrief[];
  must_change_password?: boolean;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfile;
}

export interface UserRecord {
  id: string;
  organization_id: string;
  email: string;
  full_name: string;
  phone?: string;
  status: string;
  default_campus_id?: string;
  roles: string[];
  campus_ids: string[];
  created_at: string;
}

export interface UserCreatePayload {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  organization_id?: string;
  default_campus_id?: string;
  role_names: string[];
  campus_ids: string[];
}

export interface Campus {
  id: string;
  organization_id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  timezone: string;
  status: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  campus_id?: string;
  user_id?: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  ip_address?: string;
  user_agent?: string;
  changes?: Record<string, any>;
  created_at: string;
}

// Stakeholder Dashboard Types

// 1. Super Admin Dashboard
export interface SuperAdminCampusSummary {
  id: string;
  name: string;
  code: string;
  city: string;
  status: string;
  student_count: number;
  staff_count: number;
  collection_rate_pct: number;
}

export interface SuperAdminDashboardData {
  total_campuses: number;
  total_students: number;
  total_faculty: number;
  total_revenue_ytd: number;
  system_health_status: string;
  campuses: SuperAdminCampusSummary[];
  recent_audits: Array<{
    id: number;
    action: string;
    entity_type: string;
    ip_address?: string;
    timestamp: string;
  }>;
}

// 2. School Admin Dashboard
export interface SchoolAdminDashboardData {
  campus_id: string;
  campus_name: string;
  student_count: number;
  staff_count: number;
  staff_on_duty: number;
  today_attendance_pct: number;
  pending_admissions: number;
  open_tickets: number;
  attendance_trends: Array<{ day: string; rate: number }>;
  announcements: Array<{ id: string; title: string; date: string; priority: string }>;
  urgent_alerts: Array<{ id: string; message: string; type: string }>;
}

// 3. Teacher Dashboard
export interface TimetableSlot {
  period: number;
  time_slot: string;
  subject: string;
  class_name: string;
  section: string;
  room_number: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'UPCOMING';
}

export interface TeacherDashboardData {
  teacher_id: string;
  teacher_name: string;
  assigned_classes: string[];
  today_classes_count: number;
  pending_grading_count: number;
  today_timetable: TimetableSlot[];
  recent_submissions: Array<{ student_name: string; class: string; assignment: string; time: string }>;
  quick_attendance_classes: Array<{ class_name: string; total_students: number; marked: boolean; present: number; absent: number }>;
}

// 4. Parent Portal (CRITICAL: EMBEDDED CHILD LEARNING VIEW)
export interface ChildProfile {
  id: string;
  full_name: string;
  admission_number: string;
  grade_level: string;
  section: string;
  roll_number: number;
  attendance_pct: number;
  avatar_color: string;
}

export interface ChildSubjectGrade {
  subject: string;
  score: number;
  max_score: number;
  grade: string;
  trend: 'UP' | 'STABLE' | 'DOWN';
  teacher_comment: string;
}

export interface ChildHomeworkItem {
  id: string;
  title: string;
  subject: string;
  due_date: string;
  status: 'PENDING' | 'SUBMITTED' | 'GRADED';
  grade?: string;
}

export interface ChildFeeStatus {
  total_annual_fee: number;
  paid_amount: number;
  pending_amount: number;
  next_installment_due: string;
  next_installment_amount: number;
  invoices: Array<{ invoice_no: string; title: string; amount: number; status: string; date: string }>;
}

export interface ChildLearningView {
  child_id: string;
  child_name: string;
  attendance: {
    overall_percentage: number;
    total_working_days: number;
    present_days: number;
    absent_days: number;
    late_days: number;
    recent_history: Array<{ date: string; status: string; session: string }>;
  };
  today_schedule: TimetableSlot[];
  academics: ChildSubjectGrade[];
  homework: ChildHomeworkItem[];
  fees: ChildFeeStatus;
  teacher_remarks: Array<{ teacher: string; date: string; text: string }>;
}

export interface ParentDashboardData {
  parent_id: string;
  parent_name: string;
  children: ChildProfile[];
  selected_child_id: string;
  child_view: ChildLearningView;
  school_announcements: Array<{ title: string; date: string; category: string }>;
}

// 5. Accountant Dashboard
export interface FeeTransaction {
  receipt_no: string;
  student_name: string;
  admission_no: string;
  amount: number;
  payment_mode: string;
  date: string;
  status: string;
}

export interface AccountantDashboardData {
  campus_name: string;
  total_fee_collected_mtd: number;
  total_pending_dues: number;
  collection_rate_pct: number;
  staff_payroll_processed_pct: number;
  upcoming_payroll_date: string;
  recent_transactions: FeeTransaction[];
  fee_heads_summary: Array<{ category: string; collected: number; target: number }>;
  expense_summary: {
    monthly_budget: number;
    actual_spent: number;
    variance: number;
    major_cost_center: string;
  };
}
