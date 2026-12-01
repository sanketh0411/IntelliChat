
import { Navigate } from "react-router-dom";

export default function ProtectedRoute({
  children,
  requireAdmin = false
}) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    const payload = token.split(".")[1];
    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    user = JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split("")
          .map((char) =>
            "%" + char.charCodeAt(0).toString(16).padStart(2, "0")
          )
          .join("")
      )
    );

    // Check token expiration
    if (user.exp && user.exp * 1000 < Date.now()) {
      sessionStorage.removeItem("token");
      return <Navigate to="/login" replace />;
    }

  } catch (error) {
    sessionStorage.removeItem("token");
    return <Navigate to="/login" replace />;
  }

  // Admin-only page protection
  if (requireAdmin && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}
