import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

/**
 * Protects admin routes: only users with role "admin" can access.
 * Redirects to /login if not authenticated, to / if authenticated but not admin.
 */
export default function AdminRoute() {
  const { isAuthenticated, role } = useSelector((state) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
