import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import MyAppointmentsPage from './pages/MyAppointmentsPage';

// Lazy-load DoctorPanel so patients do not download doctor route code upfront
const DoctorPanel = lazy(() => import('./pages/DoctorPanel'));

export default function App() {
  const { role } = useAuth();

  return (
    <div>
      <NavBar />
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route
          path="/book"
          element={
            <ProtectedRoute>
              <BookAppointmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-appointments"
          element={
            <ProtectedRoute>
              <MyAppointmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor"
          element={
            <ProtectedRoute>
              {role !== 'doctor' ? (
                <Navigate to="/my-appointments" replace />
              ) : (
                <Suspense fallback={<div className="page-container">Loading doctor tools…</div>}>
                  <DoctorPanel />
                </Suspense>
              )}
            </ProtectedRoute>
          }
        />
      </Routes>
    </div>
  );
}
