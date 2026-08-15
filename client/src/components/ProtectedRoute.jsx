import { Navigate } from "react-router-dom";
import { getOfficerToken } from "../api";

export default function ProtectedRoute({ children }) {
  const token = getOfficerToken();

  if (!token) {
    return <Navigate to="/officer/login" replace />;
  }

  return children;
}
