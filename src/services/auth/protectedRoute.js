import { Navigate } from "react-router-dom";
import {
  getAdminDashboardPath,
  getUser,
  getUserRole,
  isAdminRole,
  isLoggedIn,
  normalizeRole,
} from "./authHelper";

export const UserAreaRoute = ({ children }) => {
  const token = isLoggedIn();
  const user = getUser();

  if (token && user) {
    const userRole = getUserRole(user);

    if (isAdminRole(userRole)) {
      return <Navigate to={getAdminDashboardPath(userRole)} replace />;
    }
  }

  return children;
};

const ProtectedRoute = ({ children, role }) => {
  const token = isLoggedIn();
  const user = getUser();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (role) {
    const requiredRole = normalizeRole(role);
    const userRole = getUserRole(user);

    if (!user || userRole !== requiredRole) {
      if (isAdminRole(userRole)) {
        return <Navigate to={getAdminDashboardPath(userRole)} replace />;
      }

      return <Navigate to="/" replace />;
    }

    return children;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = getUserRole(user);

  if (isAdminRole(userRole)) {
    return <Navigate to={getAdminDashboardPath(userRole)} replace />;
  }

  return children;
};

export default ProtectedRoute;
