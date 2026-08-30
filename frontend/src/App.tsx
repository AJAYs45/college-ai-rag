import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { queryClient } from '@/api/queryClient';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { ToastProvider } from '@/context/ToastContext';
import { AuthLayout } from '@/layouts/AuthLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage';
import { AssignmentDetailPage } from '@/pages/assignments/AssignmentDetailPage';
import { AssignmentsPage } from '@/pages/assignments/AssignmentsPage';
import { AssistantPage } from '@/pages/assistant/AssistantPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { DocumentsPage } from '@/pages/documents/DocumentsPage';
import { GrievanceDetailPage } from '@/pages/grievances/GrievanceDetailPage';
import { GrievancesPage } from '@/pages/grievances/GrievancesPage';
import { HostelPage } from '@/pages/hostel/HostelPage';
import { LectureDetailPage } from '@/pages/lectures/LectureDetailPage';
import { LecturesPage } from '@/pages/lectures/LecturesPage';
import { NotificationsPage } from '@/pages/notifications/NotificationsPage';
import { PlacementsPage } from '@/pages/placements/PlacementsPage';
import { ProfilePage } from '@/pages/profile/ProfilePage';
import { QuizDetailPage } from '@/pages/quizzes/QuizDetailPage';
import { QuizzesPage } from '@/pages/quizzes/QuizzesPage';
import { VivaDetailPage } from '@/pages/viva/VivaDetailPage';
import { VivaPage } from '@/pages/viva/VivaPage';
import { ProtectedRoute, PublicOnlyRoute } from '@/routes/ProtectedRoute';
import { RoleRoute } from '@/routes/RoleRoute';
import { paths } from '@/routes/paths';

/**
 * Provider order matters:
 *   ThemeProvider  – paints tokens before anything renders
 *   QueryClient    – AuthProvider reads/writes the /auth/me cache entry
 *   ToastProvider  – AuthProvider announces expired sessions through it
 *   AuthProvider   – everything below can call useAuth()
 *   BrowserRouter  – routing last, so guards already know the session
 */
export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* ------------------------- public ------------------------- */}
                <Route element={<PublicOnlyRoute />}>
                  <Route element={<AuthLayout />}>
                    <Route path={paths.login} element={<LoginPage />} />
                    <Route path={paths.register} element={<RegisterPage />} />
                  </Route>
                </Route>

                {/* ------------------------ protected ----------------------- */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<DashboardLayout />}>
                    <Route index element={<DashboardPage />} />
                    <Route path={paths.assistant} element={<AssistantPage />} />

                    <Route path={paths.lectures} element={<LecturesPage />} />
                    <Route
                      path={paths.lectureDetail()}
                      element={<LectureDetailPage />}
                    />

                    <Route path={paths.assignments} element={<AssignmentsPage />} />
                    <Route
                      path={paths.assignmentDetail()}
                      element={<AssignmentDetailPage />}
                    />

                    <Route path={paths.quizzes} element={<QuizzesPage />} />
                    <Route path={paths.quizDetail()} element={<QuizDetailPage />} />

                    <Route path={paths.viva} element={<VivaPage />} />
                    <Route path={paths.vivaDetail()} element={<VivaDetailPage />} />

                    <Route path={paths.placements} element={<PlacementsPage />} />
                    <Route path={paths.hostel} element={<HostelPage />} />

                    <Route path={paths.grievances} element={<GrievancesPage />} />
                    <Route
                      path={paths.grievanceDetail()}
                      element={<GrievanceDetailPage />}
                    />

                    <Route path={paths.documents} element={<DocumentsPage />} />

                    {/* GET /analytics/dashboard is require_role(ADMIN) */}
                    <Route element={<RoleRoute allow={['admin']} />}>
                      <Route path={paths.analytics} element={<AnalyticsPage />} />
                    </Route>

                    <Route
                      path={paths.notifications}
                      element={<NotificationsPage />}
                    />
                    <Route path={paths.profile} element={<ProfilePage />} />

                    {/*
                      Catch-all lives inside the protected shell on purpose: an
                      unknown path for a signed-out visitor should hit the login
                      gate first, and only then resolve to "not found".
                    */}
                    <Route path={paths.notFound} element={<NotFoundPage />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
