import { Navigate, Route, Routes } from "react-router-dom";
import CitizenPortal from "./pages/CitizenPortal";
import OfficerLogin from "./pages/OfficerLogin";
import OfficerDashboard from "./pages/OfficerDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<CitizenPortal />} />
      <Route path="/officer/login" element={<OfficerLogin />} />
      <Route
        path="/officer/dashboard"
        element={
          <ProtectedRoute>
            <OfficerDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
