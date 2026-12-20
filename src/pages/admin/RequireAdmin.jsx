import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../services/auth";
import { LoadingRegion, Skeleton } from "../../components/ui/States";

/**
 * Route guard for the admin console. This only controls what the browser
 * shows; Firestore rules enforce admin-only writes on the server.
 */
export default function RequireAdmin({ children }) {
  const { status, denied } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <LoadingRegion label="Checking your session" className="shell space-y-4 py-16">
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-40 w-full" />
      </LoadingRegion>
    );
  }
  if (status !== "signedIn" && denied) {
    return <Navigate to="/admin_error" replace />;
  }
  if (status !== "signedIn") {
    return <Navigate to="/admin_login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}
