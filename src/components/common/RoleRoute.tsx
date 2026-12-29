// src/components/common/RoleRoute.tsx
// Route guard by permission in the selected tenant, or by role name for platform pages (super_admin).
// The server stays the real gate.
import React from 'react';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { useAuth } from '../../contexts/authContext';
import AccessDenied from './AccessDenied';

interface RoleRouteProps {
  roles?: string[];
  permission?: string;
  children: React.ReactNode;
}

const RoleRoute: React.FC<RoleRouteProps> = ({ roles = [], permission, children }) => {
  const { loading, can } = useAuth();
  const hasRole = useHasAnyRole(roles);
  const allowed = permission ? can(permission) : hasRole;
  if (loading) return null;
  if (!allowed) {
    return <AccessDenied/>;
  }
  return <>{children}</>;
};

export default RoleRoute;
