import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Role } from '../../types';
import LoadingSpinner from './LoadingSpinner';

interface Props { children: React.ReactNode; roles?: Role[]; }

export default function ProtectedRoute({ children, roles }: Props) {
  const { user, token, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-dark-900">
      <LoadingSpinner size="lg" text="Loading..." />
    </div>
  );

  if (!token || !user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
