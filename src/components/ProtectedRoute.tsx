import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "../store/auth";
import { FullPageLoader } from "./Loader";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuthStore();
  const location = useLocation();
  if (loading) return <FullPageLoader label="Signing you in…" />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <>{children}</>;
}
