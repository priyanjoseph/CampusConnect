import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/ui/Toast';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { DashboardLayout } from './components/layout/DashboardLayout';

import { LoginPage } from './pages/LoginPage';
import { LandingPage } from './pages/public/LandingPage';
import { SuperAdminDashboard } from './pages/dashboards/SuperAdminDashboard';
import { SchoolAdminDashboard } from './pages/dashboards/SchoolAdminDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { TeacherDashboard } from './pages/dashboards/TeacherDashboard';
import { StudentDashboard } from './pages/dashboards/StudentDashboard';
import { AccountantDashboard } from './pages/dashboards/AccountantDashboard';
import { ChangePasswordPage } from './pages/auth/ChangePasswordPage';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy-loaded auxiliary modules & operational pages for optimal bundle splitting
const AdminUsersPage = React.lazy(() => import('./pages/admin/AdminUsersPage').then(m => ({ default: m.AdminUsersPage })));
const CampusManagement = React.lazy(() => import('./pages/campuses/CampusManagement').then(m => ({ default: m.CampusManagement })));
const AuditLogsPage = React.lazy(() => import('./pages/audit/AuditLogsPage').then(m => ({ default: m.AuditLogsPage })));
const AdmissionsPage = React.lazy(() => import('./pages/admissions/AdmissionsPage').then(m => ({ default: m.AdmissionsPage })));
const StudentDirectory = React.lazy(() => import('./pages/students/StudentDirectory').then(m => ({ default: m.StudentDirectory })));
const StaffDirectory = React.lazy(() => import('./pages/staff/StaffDirectory').then(m => ({ default: m.StaffDirectory })));
const AcademicsPage = React.lazy(() => import('./pages/academics/AcademicsPage').then(m => ({ default: m.AcademicsPage })));
const TimetablePage = React.lazy(() => import('./pages/timetable/TimetablePage').then(m => ({ default: m.TimetablePage })));
const AttendancePage = React.lazy(() => import('./pages/attendance/AttendancePage').then(m => ({ default: m.AttendancePage })));
const AssignmentsPage = React.lazy(() => import('./pages/assignments/AssignmentsPage').then(m => ({ default: m.AssignmentsPage })));
const ExaminationsPage = React.lazy(() => import('./pages/examinations/ExaminationsPage').then(m => ({ default: m.ExaminationsPage })));
const FinancePage = React.lazy(() => import('./pages/finance/FinancePage').then(m => ({ default: m.FinancePage })));
const HrPayrollPage = React.lazy(() => import('./pages/hr/HrPayrollPage').then(m => ({ default: m.HrPayrollPage })));
const CampusOperationsPage = React.lazy(() => import('./pages/operations/CampusOperationsPage').then(m => ({ default: m.CampusOperationsPage })));
const ApprovalsPage = React.lazy(() => import('./pages/workflows/ApprovalsPage').then(m => ({ default: m.ApprovalsPage })));
const CommunicationPage = React.lazy(() => import('./pages/communication/CommunicationPage').then(m => ({ default: m.CommunicationPage })));
const ReportsCenterPage = React.lazy(() => import('./pages/reports/ReportsCenterPage').then(m => ({ default: m.ReportsCenterPage })));
const AiHubPage = React.lazy(() => import('./pages/ai/AiHubPage').then(m => ({ default: m.AiHubPage })));
const SettingsPage = React.lazy(() => import('./pages/settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const UserProfilePage = React.lazy(() => import('./pages/profile/UserProfilePage').then(m => ({ default: m.UserProfilePage })));
const StudentDocumentsPage = React.lazy(() => import('./pages/documents/StudentDocumentsPage').then(m => ({ default: m.StudentDocumentsPage })));
const LessonPlansPage = React.lazy(() => import('./pages/academics/LessonPlansPage').then(m => ({ default: m.LessonPlansPage })));
const StudentPerformancePage = React.lazy(() => import('./pages/students/StudentPerformancePage').then(m => ({ default: m.StudentPerformancePage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Smart Home Redirection component based on active role
const HomeRedirect: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F0] dark:bg-slate-950">
        <div className="w-8 h-8 border-4 border-[#1D2B20] dark:border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  const role = user.roles[0];
  switch (role) {
    case 'SUPER_ADMIN':
      return <Navigate to="/dashboard/super-admin" replace />;
    case 'ADMIN':
    case 'SCHOOL_ADMIN':
      return <Navigate to="/dashboard/admin" replace />;
    case 'TEACHER':
      return <Navigate to="/dashboard/teacher" replace />;
    case 'STUDENT':
      return <Navigate to="/dashboard/student" replace />;
    case 'ACCOUNTANT':
      return <Navigate to="/dashboard/finance" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <React.Suspense fallback={
                <div className="flex h-screen w-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
                </div>
              }>
                <Routes>
                {/* Public Landing Page */}
                <Route path="/" element={<LandingPage />} />

                {/* Unified Login Route */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/teacher/login" element={<LoginPage />} />
                <Route path="/student/login" element={<LoginPage />} />
                <Route path="/accountant/login" element={<LoginPage />} />

                {/* Legacy redirect routes */}
                <Route path="/principal/login" element={<Navigate to="/login" replace />} />
                <Route path="/parent/login" element={<Navigate to="/login" replace />} />
                <Route path="/hr/login" element={<Navigate to="/login" replace />} />

                {/* Dedicated Separate Admin Login Portal — now redirects to unified /login */}
                <Route path="/admin/login" element={<Navigate to="/login" replace />} />
                <Route path="/admin" element={<Navigate to="/dashboard/super-admin" replace />} />
                <Route path="/admin/dashboard" element={<Navigate to="/dashboard/super-admin" replace />} />

                {/* Admin User Management Routes */}
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN']}>
                      <DashboardLayout>
                        <AdminUsersPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users/create"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN']}>
                      <DashboardLayout>
                        <AdminUsersPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Password Change Route (for temporary passwords) */}
                <Route path="/change-password" element={<ChangePasswordPage />} />

                {/* 1. Super Admin Dashboard */}
                <Route
                  path="/dashboard/super-admin"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <DashboardLayout>
                        <SuperAdminDashboard />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* 2. Admin Dashboard */}
                <Route
                  path="/dashboard/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN', 'SCHOOL_ADMIN', 'SUPER_ADMIN']}>
                      <DashboardLayout>
                        <AdminDashboard />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Legacy redirect for decommissioned principal and school-admin routes */}
                <Route path="/dashboard/principal" element={<Navigate to="/dashboard/admin" replace />} />
                <Route path="/dashboard/school-admin" element={<Navigate to="/dashboard/admin" replace />} />

                {/* 3. Teacher Dashboard */}
                <Route
                  path="/dashboard/teacher"
                  element={
                    <ProtectedRoute allowedRoles={['TEACHER', 'SUPER_ADMIN']}>
                      <DashboardLayout>
                        <TeacherDashboard />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* 4. Student Dashboard */}
                <Route
                  path="/dashboard/student"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN']}>
                      <DashboardLayout>
                        <StudentDashboard />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* 5. Accountant Dashboard */}
                <Route
                  path="/dashboard/finance"
                  element={
                    <ProtectedRoute allowedRoles={['ACCOUNTANT', 'SUPER_ADMIN']}>
                      <DashboardLayout><AccountantDashboard /></DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Decommissioned parent and hr dashboard routes redirect */}
                <Route path="/dashboard/parent" element={<Navigate to="/login" replace />} />
                <Route path="/dashboard/hr" element={<Navigate to="/dashboard/finance" replace />} />

                {/* Campuses Directory */}
                <Route
                  path="/campuses"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <DashboardLayout>
                        <CampusManagement />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Audit Logs */}
                <Route
                  path="/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                      <DashboardLayout>
                        <AuditLogsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 1: Admissions */}
                <Route
                  path="/admissions"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN']}>
                      <DashboardLayout>
                        <AdmissionsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 2: Student 360 */}
                <Route
                  path="/students"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER']}>
                      <DashboardLayout>
                        <StudentDirectory />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 3: Faculty & Staff */}
                <Route
                  path="/staff"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN']}>
                      <DashboardLayout>
                        <StaffDirectory />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 4: Academic Configuration */}
                <Route
                  path="/academics"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
                      <DashboardLayout>
                        <AcademicsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 5: Timetable Engine */}
                <Route
                  path="/timetable"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
                      <DashboardLayout>
                        <TimetablePage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 6: Attendance Register */}
                <Route
                  path="/attendance"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
                      <DashboardLayout>
                        <AttendancePage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 7: Coursework & LMS */}
                <Route
                  path="/assignments"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
                      <DashboardLayout>
                        <AssignmentsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 8: Examinations & Report Cards */}
                <Route
                  path="/examinations"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT']}>
                      <DashboardLayout>
                        <ExaminationsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 9: Fee Ledger & Billing */}
                <Route
                  path="/finance"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <FinancePage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 10: Staff HR & Payroll */}
                <Route
                  path="/hr"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <HrPayrollPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 11: Campus Operations */}
                <Route
                  path="/operations"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN']}>
                      <DashboardLayout>
                        <CampusOperationsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Phase 3 Enterprise & AI Intelligence Modules */}
                {/* Module 12: Multi-Stage Workflows & Approvals */}
                <Route
                  path="/approvals"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <ApprovalsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 13: Omnichannel Communication & Direct Messaging */}
                <Route
                  path="/communication"
                  element={
                    <ProtectedRoute allowedRoles={['SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <CommunicationPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 14: Advanced BI & Operational Reports */}
                <Route
                  path="/reports"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <ReportsCenterPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Module 15: AI Intelligence Hub */}
                <Route
                  path="/ai-hub"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <AiHubPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* System & Institution Settings */}
                <Route
                  path="/settings"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN']}>
                      <DashboardLayout>
                        <SettingsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* User Profile & Security Center */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN', 'TEACHER', 'STUDENT', 'ACCOUNTANT']}>
                      <DashboardLayout>
                        <UserProfilePage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Student Digital Documents Locker */}
                <Route
                  path="/documents"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'SUPER_ADMIN', 'SCHOOL_ADMIN', 'ADMIN']}>
                      <DashboardLayout>
                        <StudentDocumentsPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Lesson Plans & Curriculum Coverage */}
                <Route
                  path="/lesson-plans"
                  element={
                    <ProtectedRoute allowedRoles={['TEACHER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']}>
                      <DashboardLayout>
                        <LessonPlansPage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Student Performance & Early Warning Analytics */}
                <Route
                  path="/student-performance"
                  element={
                    <ProtectedRoute allowedRoles={['TEACHER', 'SCHOOL_ADMIN', 'SUPER_ADMIN']}>
                      <DashboardLayout>
                        <StudentPerformancePage />
                      </DashboardLayout>
                    </ProtectedRoute>
                  }
                />

                {/* 404 Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
              </React.Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
