import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import { Logo } from './components/ui'
import { useAuth } from './contexts/AuthContext'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import TripsPage from './pages/TripsPage'
import ExpensesPage from './pages/ExpensesPage'
import VehiclesPage from './pages/VehiclesPage'
import MaintenancePage from './pages/MaintenancePage'
import DocumentsPage from './pages/DocumentsPage'
import ReportsPage from './pages/ReportsPage'
import SettingsPage from './pages/SettingsPage'

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center bg-paper">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <span className="h-1 w-24 overflow-hidden rounded-full bg-paper-deep">
          <span className="block h-full w-1/2 animate-pulse rounded-full bg-brand" />
        </span>
      </div>
    </div>
  )
}

function ProtectedLayout() {
  const { user, loading } = useAuth()
  if (loading) return <Splash />
  if (!user) return <Navigate to="/login" replace />
  return <AppLayout />
}

export default function App() {
  const { loading } = useAuth()
  if (loading) return <Splash />

  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="/trips" element={<TripsPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/vehicles" element={<VehiclesPage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
