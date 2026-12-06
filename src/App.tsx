import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/components/ui/toast';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

import { LandingPage } from '@/pages/public/LandingPage';
import { FeaturesPage } from '@/pages/public/FeaturesPage';
import { AboutPage } from '@/pages/public/AboutPage';

import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage';
import { NotFoundPage } from '@/pages/auth/NotFoundPage';

import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage';
import { StudentExamsPage } from '@/pages/student/StudentExamsPage';
import { StudentExamOverviewPage } from '@/pages/student/StudentExamOverviewPage';
import { StudentExamAttemptPage } from '@/pages/student/StudentExamAttemptPage';
import { StudentResultsPage } from '@/pages/student/StudentResultsPage';
import { StudentProfilePage } from '@/pages/student/StudentProfilePage';

import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminExamsPage } from '@/pages/admin/AdminExamsPage';
import { AdminExamWizardPage } from '@/pages/admin/AdminExamWizardPage';
import { AdminExamDetailsPage } from '@/pages/admin/AdminExamDetailsPage';
import { AdminQuestionBankPage } from '@/pages/admin/AdminQuestionBankPage';
import { AdminStudentsPage } from '@/pages/admin/AdminStudentsPage';
import { AdminResultsPage } from '@/pages/admin/AdminResultsPage';
import { AdminAnalyticsPage } from '@/pages/admin/AdminAnalyticsPage';
import { AdminDatabasePage } from '@/pages/admin/AdminDatabasePage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';

const RouteTitleUpdater: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'PROCTORA — Secure Assessments. Smarter Outcomes.',
      '/features': 'Features — PROCTORA',
      '/about': 'About — PROCTORA',
      '/login': 'Sign In — PROCTORA',
      '/register': 'Student Registration — PROCTORA',
      '/forgot-password': 'Reset Password — PROCTORA',
      '/student/dashboard': 'Student Dashboard — PROCTORA',
      '/student/exams': 'My Examinations — PROCTORA',
      '/student/results': 'My Results — PROCTORA',
      '/student/profile': 'Profile — PROCTORA',
      '/admin/dashboard': 'Admin Dashboard — PROCTORA',
      '/admin/exams': 'Examination Management — PROCTORA',
      '/admin/exams/create': 'Create Examination — PROCTORA',
      '/admin/questions': 'Question Bank — PROCTORA',
      '/admin/students': 'Student Management — PROCTORA',
      '/admin/results': 'Results Management — PROCTORA',
      '/admin/analytics': 'Analytics — PROCTORA',
      '/admin/database': 'Cloud Database Management — PROCTORA',
      '/admin/settings': 'Settings — PROCTORA',
      '/unauthorized': 'Unauthorized — PROCTORA',
    };
    document.title = titles[pathname] || 'PROCTORA — Online Examination Platform';

    if (hash) {
      const el = document.getElementById(hash.replace('#', ''));
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);

  return null;
};

export function App() {
  const baseUrl = import.meta.env.BASE_URL || '/';

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter basename={baseUrl}>
            <RouteTitleUpdater />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Student Protected Routes */}
              <Route element={<ProtectedRoute allowedRole="student" />}>
                <Route path="/student/dashboard" element={<StudentDashboardPage />} />
                <Route path="/student/exams" element={<StudentExamsPage />} />
                <Route path="/student/exams/:examId" element={<StudentExamOverviewPage />} />
                <Route path="/student/attempt/:attemptId" element={<StudentExamAttemptPage />} />
                <Route path="/student/results" element={<StudentResultsPage />} />
                <Route path="/student/profile" element={<StudentProfilePage />} />
              </Route>

              {/* Administrator Protected Routes */}
              <Route element={<ProtectedRoute allowedRole="admin" />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/exams" element={<AdminExamsPage />} />
                <Route path="/admin/exams/create" element={<AdminExamWizardPage />} />
                <Route path="/admin/exams/:examId" element={<AdminExamDetailsPage />} />
                <Route path="/admin/questions" element={<AdminQuestionBankPage />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
                <Route path="/admin/results" element={<AdminResultsPage />} />
                <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
                <Route path="/admin/database" element={<AdminDatabasePage />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />
              </Route>

              {/* 404 Fallback */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;
