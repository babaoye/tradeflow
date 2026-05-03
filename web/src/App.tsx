import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import TwoFactorPage from './pages/auth/TwoFactorPage';
import BusinessProfilePage from './pages/settings/BusinessProfilePage';
import TradeConfigPage from './pages/settings/TradeConfigPage';
import NotificationSettingsPage from './pages/settings/NotificationSettingsPage';
import BookingConfigPage from './pages/settings/BookingConfigPage';
import SettingsPage from './pages/settings/SettingsPage';
import CalendarPage from './pages/schedule/CalendarPage';
import DispatchPage from './pages/schedule/DispatchPage';
import TimeTrackingPage from './pages/schedule/TimeTrackingPage';
import GpsHistoryPage from './pages/schedule/GpsHistoryPage';

import CustomersPage from './pages/customers/CustomersPage';
import JobsPage from './pages/jobs/JobsPage';
import QuotesPage from './pages/quotes/QuotesPage';
import InvoicesPage from './pages/invoices/InvoicesPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import TeamPage from './pages/team/TeamPage';
import AuditLogPage from './pages/team/AuditLogPage';
import SuperAdminDashboard from './pages/admin/SuperAdminDashboard';
import CustomerPortalPage from './pages/portal/CustomerPortalPage';
import PublicBookingPage from './pages/booking/PublicBookingPage';
import MainLayout from './components/layout/MainLayout';



import BillingPage from './pages/settings/BillingPage';
import LocationsPage from './pages/settings/LocationsPage';
import ReportsPage from './pages/reports/ReportsPage';
import LandingPage from './pages/landing/LandingPage';

const SettingsLayout = () => (
  <div className="p-6 max-w-5xl mx-auto">
    <SettingsPage />
  </div>
);

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <MainLayout>{children}</MainLayout>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/two-factor" element={<TwoFactorPage />} />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/jobs"
          element={
            <ProtectedRoute>
              <JobsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/customers"
          element={
            <ProtectedRoute>
              <CustomersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/quotes"
          element={
            <ProtectedRoute>
              <QuotesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <ProtectedRoute>
              <InvoicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/schedule"
          element={
            <ProtectedRoute>
              <CalendarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsLayout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/profile"
          element={
            <ProtectedRoute>
              <BusinessProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/trade-config"
          element={
            <ProtectedRoute>
              <TradeConfigPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/notifications"
          element={
            <ProtectedRoute>
              <NotificationSettingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/locations"
          element={
            <ProtectedRoute>
              <LocationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/billing"
          element={
            <ProtectedRoute>
              <BillingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/booking"
          element={
            <ProtectedRoute>
              <BookingConfigPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dispatch"
          element={
            <ProtectedRoute>
              <DispatchPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/time-tracking"
          element={
            <ProtectedRoute>
              <TimeTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/gps-history"
          element={
            <ProtectedRoute>
              <GpsHistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/team"
          element={
            <ProtectedRoute>
              <TeamPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/team/audit-log"
          element={
            <ProtectedRoute>
              <AuditLogPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <SuperAdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route path="/portal/:token" element={<CustomerPortalPage />} />
        <Route path="/book" element={<PublicBookingPage />} />
      </Routes>
    </BrowserRouter>
  );
}