import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

// Pages
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import TransactionPage from './pages/TransactionPage'
import SummaryPage from './pages/SummaryPage'
import AddAccountPage from './pages/AddAccountPage'
import UploadPage from './pages/UploadPage'

// Route guard
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  const { isLoggedIn } = useAuth()

  return (
    <BrowserRouter>
      <Routes>

        {/* Public route — redirect to dashboard if already logged in */}
        <Route
          path="/login"
          element={
            isLoggedIn
              ? <Navigate to="/dashboard" replace />
              : <LoginPage />
          }
        />

        {/* Protected routes — redirect to /login if not logged in */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/transactions/:type"
          element={
            <ProtectedRoute>
              <TransactionPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/summary"
          element={
            <ProtectedRoute>
              <SummaryPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/accounts/add"
          element={
            <ProtectedRoute>
              <AddAccountPage />
            </ProtectedRoute>
          }
        />
        {/* Upload SMS XML file */}
        <Route
          path="/upload"
          element={
            <ProtectedRoute>
              <UploadPage />
            </ProtectedRoute>
          }
        />
        {/* Catch-all — anything unknown goes to dashboard */}
        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />

      </Routes>
    </BrowserRouter>
  )
}

export default App