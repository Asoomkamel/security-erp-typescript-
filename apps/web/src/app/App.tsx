import { type ReactNode, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuthStore } from '../stores/auth-store';
import { useUiStore } from '../stores/ui-store';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ClientsPage } from '../pages/ClientsPage';
import { WorkersPage } from '../pages/WorkersPage';
import { QuotationsPage } from '../pages/QuotationsPage';
import { ContractsPage } from '../pages/ContractsPage';
import { SchedulesPage } from '../pages/SchedulesPage';
import { AttendancePage } from '../pages/AttendancePage';
import { IncidentsPage } from '../pages/IncidentsPage';
import { ReportsPage } from '../pages/ReportsPage';
import { SettingsPage } from '../pages/SettingsPage';
import { ServiceConfirmationsPage } from '../pages/ServiceConfirmationsPage';
import { InvoicesPage } from '../pages/InvoicesPage';
import { SettlementsPage } from '../pages/SettlementsPage';
import { ProvidersPage } from '../pages/ProvidersPage';
import { BranchesPage } from '../pages/BranchesPage';
import { UsersPage } from '../pages/UsersPage';
import { AmendmentsPage } from '../pages/AmendmentsPage';
import { EvaluationsPage } from '../pages/EvaluationsPage';


function AdminOnly({ children }: { children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  return ['SUPER_ADMIN', 'ADMIN'].includes(user?.role ?? '') ? children : <Navigate to="/" replace />;
}

function ProtectedLayout() {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  const location = useLocation();
  if (!initialized) return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <AdminLayout />;
}

export function App() {
  const setUser = useAuthStore((state) => state.setUser);
  const setInitialized = useAuthStore((state) => state.setInitialized);
  const setCsrfToken = useAuthStore((state) => state.setCsrfToken);
  const hydratePreferences = useUiStore((state) => state.hydrate);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await api
          .get('/auth/me')
          .catch(() => api.post('/auth/refresh'));

        setUser(response.data.user);
        setCsrfToken(response.data.csrfToken ?? null);
        const preferences = await api
          .get('/settings/preferences')
          .then((settingsResponse) => settingsResponse.data)
          .catch(() => null);
        if (preferences) hydratePreferences(preferences);
      } catch {
        setUser(null);
        setCsrfToken(null);
      } finally {
        setInitialized(true);
      }
    };

    void restoreSession();
  }, [hydratePreferences, setCsrfToken, setInitialized, setUser]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="workers" element={<WorkersPage />} />
        <Route path="evaluations" element={<EvaluationsPage />} />
        <Route path="quotations" element={<QuotationsPage />} />
        <Route path="contracts" element={<ContractsPage />} />
        <Route path="amendments" element={<AmendmentsPage />} />
        <Route path="schedules" element={<SchedulesPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="confirmations" element={<ServiceConfirmationsPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="settlements" element={<SettlementsPage />} />
        <Route path="providers" element={<ProvidersPage />} />
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="branches" element={<AdminOnly><BranchesPage /></AdminOnly>} />
        <Route path="users" element={<AdminOnly><UsersPage /></AdminOnly>} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
