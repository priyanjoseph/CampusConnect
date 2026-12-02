import { LucideIcon } from 'lucide-react';
import { 
  Building2, 
  CheckSquare, 
  SlidersHorizontal, 
  UserPlus, 
  GraduationCap, 
  Users, 
  BookOpen, 
  Clock, 
  CheckCircle2, 
  FileText, 
  Award, 
  DollarSign, 
  CreditCard, 
  Package, 
  MessageSquare, 
  BarChart3, 
  Sparkles, 
  ShieldCheck, 
  Activity, 
  LayoutDashboard, 
  Home, 
  CalendarCheck,
  Calendar,
  Layers,
  User,
  FolderOpen
} from 'lucide-react';
import { UserRole } from '../types';

export interface NavItem {
  id: string;
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  category?: string;
  allowedRoles: UserRole[];
}

export interface NavCategory {
  title: string;
  items: NavItem[];
}

/**
 * Master Centralized Navigation Registry for CampusConnect School ERP
 * Every item is strictly mapped to authorized user roles.
 */
export const MASTER_NAVIGATION: Record<UserRole, NavCategory[]> = {
  SUPER_ADMIN: [
    {
      title: 'Executive Governance',
      items: [
        { id: 'sa-overview', name: 'Executive Overview', path: '/dashboard/super-admin', icon: Building2, allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-users', name: 'User Management', path: '/admin/users', icon: ShieldCheck, allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-approvals', name: 'Multi-Stage Approvals', path: '/approvals', icon: CheckSquare, badge: 'Workflow', allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-campuses', name: 'Campus Management', path: '/campuses', icon: SlidersHorizontal, allowedRoles: ['SUPER_ADMIN'] },
      ],
    },
    {
      title: 'Admissions & Students',
      items: [
        { id: 'sa-students', name: 'Student 360° Repository', path: '/students', icon: GraduationCap, allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-staff', name: 'Faculty & Staff', path: '/staff', icon: Users, allowedRoles: ['SUPER_ADMIN'] },
      ],
    },
    {
      title: 'Intelligence & Administration',
      items: [
        { id: 'sa-reports', name: 'Advanced BI Reports', path: '/reports', icon: BarChart3, allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-ai', name: 'AI Intelligence Hub', path: '/ai-hub', icon: Sparkles, badge: 'AI Gen', allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-audit', name: 'Security & Audit Logs', path: '/audit-logs', icon: ShieldCheck, allowedRoles: ['SUPER_ADMIN'] },
        { id: 'sa-settings', name: 'System Settings', path: '/settings', icon: SlidersHorizontal, allowedRoles: ['SUPER_ADMIN'] },
      ],
    },
  ],

  ADMIN: [
    {
      title: 'Administrative Control',
      items: [
        { id: 'adm-overview', name: 'Admin Dashboard', path: '/dashboard/admin', icon: Activity, allowedRoles: ['ADMIN'] },
        { id: 'adm-users', name: 'Staff Management', path: '/dashboard/admin', icon: ShieldCheck, allowedRoles: ['ADMIN'] },
        { id: 'adm-approvals', name: 'Multi-Stage Approvals', path: '/approvals', icon: CheckSquare, badge: 'Workflow', allowedRoles: ['ADMIN'] },
      ],
    },
    {
      title: 'Admissions & Roster',
      items: [
        { id: 'adm-admissions', name: 'Admissions', path: '/admissions', icon: UserPlus, allowedRoles: ['ADMIN'] },
        { id: 'adm-students', name: 'Student Management', path: '/students', icon: GraduationCap, allowedRoles: ['ADMIN'] },
        { id: 'adm-teachers', name: 'Faculty Management', path: '/staff', icon: Users, allowedRoles: ['ADMIN'] },
        { id: 'adm-staff', name: 'Staff & HR', path: '/hr', icon: CreditCard, allowedRoles: ['ADMIN'] },
      ],
    },
    {
      title: 'Campus & Resources',
      items: [
        { id: 'adm-fee', name: 'Fee Management', path: '/finance', icon: DollarSign, allowedRoles: ['ADMIN'] },
        { id: 'adm-operations', name: 'Campus Operations', path: '/operations', icon: Package, allowedRoles: ['ADMIN'] },
        { id: 'adm-communication', name: 'Communication', path: '/communication', icon: MessageSquare, allowedRoles: ['ADMIN'] },
        { id: 'adm-reports', name: 'Reports & Analytics', path: '/reports', icon: BarChart3, allowedRoles: ['ADMIN'] },
        { id: 'adm-ai', name: 'AI Intelligence Hub', path: '/ai-hub', icon: Sparkles, badge: 'AI Gen', allowedRoles: ['ADMIN'] },
        { id: 'adm-settings', name: 'System Settings', path: '/settings', icon: SlidersHorizontal, allowedRoles: ['ADMIN'] },
      ],
    },
  ],

  SCHOOL_ADMIN: [
    {
      title: 'School Administration',
      items: [
        { id: 'pa-overview', name: 'School Overview', path: '/dashboard/admin', icon: Activity, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-approvals', name: 'Multi-Stage Approvals', path: '/approvals', icon: CheckSquare, badge: 'Workflow', allowedRoles: ['SCHOOL_ADMIN'] },
      ],
    },
    {
      title: 'Admissions & Roster',
      items: [
        { id: 'pa-admissions', name: 'Admissions', path: '/admissions', icon: UserPlus, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-students', name: 'Student Management', path: '/students', icon: GraduationCap, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-teachers', name: 'Teacher Management', path: '/staff', icon: Users, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-staff', name: 'Staff Management', path: '/hr', icon: CreditCard, allowedRoles: ['SCHOOL_ADMIN'] },
      ],
    },
    {
      title: 'Academics & Classroom',
      items: [
        { id: 'pa-classes', name: 'Class & Section Management', path: '/academics', icon: BookOpen, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-timetable', name: 'Timetable Scheduling', path: '/timetable', icon: Clock, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-attendance', name: 'Attendance Management', path: '/attendance', icon: CalendarCheck, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-assignments', name: 'Assignments & Homework', path: '/assignments', icon: FileText, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-examinations', name: 'Examinations & Results', path: '/examinations', icon: Award, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-performance', name: 'Student Performance', path: '/student-performance', icon: BarChart3, allowedRoles: ['SCHOOL_ADMIN'] },
      ],
    },
    {
      title: 'Campus & Resources',
      items: [
        { id: 'pa-fee', name: 'Fee Management', path: '/finance', icon: DollarSign, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-operations', name: 'Campus Operations', path: '/operations', icon: Package, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-communication', name: 'Communication', path: '/communication', icon: MessageSquare, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-reports', name: 'Reports & Analytics', path: '/reports', icon: BarChart3, allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-ai', name: 'AI Intelligence Hub', path: '/ai-hub', icon: Sparkles, badge: 'AI Gen', allowedRoles: ['SCHOOL_ADMIN'] },
        { id: 'pa-settings', name: 'School Settings', path: '/settings', icon: SlidersHorizontal, allowedRoles: ['SCHOOL_ADMIN'] },
      ],
    },
  ],

  TEACHER: [
    {
      title: 'Faculty Portal',
      items: [
        { id: 'tc-dashboard', name: 'My Dashboard', path: '/dashboard/teacher', icon: LayoutDashboard, allowedRoles: ['TEACHER'] },
        { id: 'tc-classes', name: 'My Classes', path: '/academics', icon: BookOpen, allowedRoles: ['TEACHER'] },
        { id: 'tc-students', name: 'My Students', path: '/students', icon: Users, allowedRoles: ['TEACHER'] },
        { id: 'tc-plans', name: 'Lesson Plans', path: '/lesson-plans', icon: Layers, allowedRoles: ['TEACHER'] },
        { id: 'tc-performance', name: 'Student Performance', path: '/student-performance', icon: BarChart3, allowedRoles: ['TEACHER'] },
      ],
    },
    {
      title: 'Daily Instruction',
      items: [
        { id: 'tc-timetable', name: 'My Timetable', path: '/timetable', icon: Clock, allowedRoles: ['TEACHER'] },
        { id: 'tc-attendance', name: 'Daily Attendance', path: '/attendance', icon: CalendarCheck, allowedRoles: ['TEACHER'] },
        { id: 'tc-assignments', name: 'Assignments & Homework', path: '/assignments', icon: FileText, allowedRoles: ['TEACHER'] },
        { id: 'tc-examinations', name: 'Marks & Grading', path: '/examinations', icon: Award, allowedRoles: ['TEACHER'] },
      ],
    },
    {
      title: 'Requests & Profile',
      items: [
        { id: 'tc-approvals', name: 'Leave & Approvals', path: '/approvals', icon: CheckSquare, allowedRoles: ['TEACHER'] },
        { id: 'tc-communication', name: 'Announcements & Messages', path: '/communication', icon: MessageSquare, allowedRoles: ['TEACHER'] },
        { id: 'tc-ai', name: 'AI Cognitive Assistant', path: '/ai-hub', icon: Sparkles, badge: 'Copilot', allowedRoles: ['TEACHER'] },
        { id: 'tc-profile', name: 'My Profile', path: '/profile', icon: User, allowedRoles: ['TEACHER'] },
      ],
    },
  ],

  STUDENT: [
    {
      title: 'Student Learning',
      items: [
        { id: 'st-dashboard', name: 'My Dashboard', path: '/dashboard/student', icon: LayoutDashboard, allowedRoles: ['STUDENT'] },
        { id: 'st-classes', name: 'My Classes & Subjects', path: '/academics', icon: BookOpen, allowedRoles: ['STUDENT'] },
        { id: 'st-timetable', name: 'My Timetable', path: '/timetable', icon: Clock, allowedRoles: ['STUDENT'] },
        { id: 'st-documents', name: 'Digital Documents', path: '/documents', icon: FolderOpen, allowedRoles: ['STUDENT'] },
      ],
    },
    {
      title: 'Academic Progress',
      items: [
        { id: 'st-attendance', name: 'My Attendance', path: '/attendance', icon: CalendarCheck, allowedRoles: ['STUDENT'] },
        { id: 'st-assignments', name: 'Assignments & Homework', path: '/assignments', icon: FileText, allowedRoles: ['STUDENT'] },
        { id: 'st-examinations', name: 'Examinations & Results', path: '/examinations', icon: Award, allowedRoles: ['STUDENT'] },
      ],
    },
    {
      title: 'School Life & Profile',
      items: [
        { id: 'st-communication', name: 'Announcements', path: '/communication', icon: MessageSquare, allowedRoles: ['STUDENT'] },
        { id: 'st-ai', name: 'School AI Tutor', path: '/ai-hub', icon: Sparkles, badge: 'Tutor', allowedRoles: ['STUDENT'] },
        { id: 'st-profile', name: 'My Profile', path: '/profile', icon: User, allowedRoles: ['STUDENT'] },
      ],
    },
  ],

  ACCOUNTANT: [
    {
      title: 'Financial Management',
      items: [
        { id: 'ac-dashboard', name: 'Finance Control Center', path: '/dashboard/finance', icon: LayoutDashboard, allowedRoles: ['ACCOUNTANT'] },
        { id: 'ac-finance', name: 'Fee Ledger & Billing', path: '/finance', icon: DollarSign, allowedRoles: ['ACCOUNTANT'] },
        { id: 'ac-approvals', name: 'Multi-Stage Approvals', path: '/approvals', icon: CheckSquare, badge: 'Workflow', allowedRoles: ['ACCOUNTANT'] },
      ],
    },
    {
      title: 'Operations & Payroll',
      items: [
        { id: 'ac-hr', name: 'Staff HR & Payroll', path: '/hr', icon: CreditCard, allowedRoles: ['ACCOUNTANT'] },
        { id: 'ac-reports', name: 'Financial BI Reports', path: '/reports', icon: BarChart3, allowedRoles: ['ACCOUNTANT'] },
        { id: 'ac-communication', name: 'Official Bulletins', path: '/communication', icon: MessageSquare, allowedRoles: ['ACCOUNTANT'] },
        { id: 'ac-profile', name: 'My Profile', path: '/profile', icon: User, allowedRoles: ['ACCOUNTANT'] },
      ],
    },
  ],
};

/**
 * Returns the navigation categories configured for a given user role.
 * If user has multiple roles, the primary role is prioritized.
 */
export function getNavigationForRole(role?: UserRole): NavCategory[] {
  if (!role || !MASTER_NAVIGATION[role]) {
    return MASTER_NAVIGATION.SUPER_ADMIN;
  }
  return MASTER_NAVIGATION[role];
}
