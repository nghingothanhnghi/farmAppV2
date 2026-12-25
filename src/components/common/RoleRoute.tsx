// src/components/common/RoleRoute.tsx
// Route guard by role name (e.g. Tenants list: super_admin only). The server stays the real gate.
import React from 'react';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { useAuth } from '../../contexts/authContext';
import AccessDenied from './AccessDenied';

const RoleRoute: React.FC<{ roles: string[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { loading } = useAuth();
  const allowed = useHasAnyRole(roles);
  if (loading) return null;
  if (!allowed) {
    return <AccessDenied/>;
  }
  return <>{children}</>;
};

export default RoleRoute;
