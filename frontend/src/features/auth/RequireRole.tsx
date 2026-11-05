import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuthStore } from '@/stores/authStore';
import { homeFor } from '@/api/auth';
import { PageLoader } from '@/components/ui/Spinner';
import type { Role } from '@/types/api';

/**
 * Client-side route guard. This is purely for UX — every endpoint enforces the same roles on the server.
 */
export function RequireRole({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, bootstrapping } = useAuthStore();
  const location = useLocation();

  if (bootstrapping) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}

/** Keeps signed-in users away from the login/sign-up screens. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { user, bootstrapping } = useAuthStore();
  if (bootstrapping) return <PageLoader />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}
