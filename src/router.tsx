import { lazy, Suspense } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { LoadingPage } from './pages/LoadingPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'

const HomePage = lazy(() => import('./pages/HomePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const SignupPage = lazy(() => import('./pages/SignupPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const DailyCheckInPage = lazy(() => import('./pages/DailyCheckInPage'))
const MoodHistoryPage = lazy(() => import('./pages/MoodHistoryPage'))
const MoodInsightsPage = lazy(() => import('./pages/MoodInsightsPage'))
const WellnessAssessmentPage = lazy(() => import('./pages/WellnessAssessmentPage'))
const JournalPage = lazy(() => import('./pages/JournalPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

function withLoading(Component: LazyExoticComponent<ComponentType>) {
  return (
    <Suspense fallback={<LoadingPage />}>
      <Component />
    </Suspense>
  )
}

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteErrorPage,
    children: [
      { index: true, element: withLoading(HomePage) },
      { path: 'login', element: withLoading(LoginPage) },
      { path: 'signup', element: withLoading(SignupPage) },
      { path: 'forgot-password', element: withLoading(ForgotPasswordPage) },
      { path: 'reset-password', element: withLoading(ResetPasswordPage) },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        ),
        children: [
          { index: true, element: withLoading(DashboardPage) },
          { path: 'check-in', element: withLoading(DailyCheckInPage) },
          { path: 'history', element: withLoading(MoodHistoryPage) },
          { path: 'insights', element: withLoading(MoodInsightsPage) },
          { path: 'assessment', element: withLoading(WellnessAssessmentPage) },
          { path: 'journal', element: withLoading(JournalPage) },
          { path: 'profile', element: withLoading(ProfilePage) },
          { path: 'settings', element: withLoading(SettingsPage) },
        ],
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
