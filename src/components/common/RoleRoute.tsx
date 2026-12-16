// src/components/common/RoleRoute.tsx
// Route guard by role name (e.g. Tenants list: super_admin only). The server stays the real gate.
import React from 'react';
import { useTranslation } from 'react-i18next';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { useAuth } from '../../contexts/authContext';

const RoleRoute: React.FC<{ roles: string[]; children: React.ReactNode }> = ({ roles, children }) => {
  const { t } = useTranslation();
  const { loading } = useAuth();
  const allowed = useHasAnyRole(roles);
  if (loading) return null;
  if (!allowed) {
    return <div className="text-red-500 font-semibold text-center mt-10">{t('tenant.unauthorized')}</div>;
  }
  return <>{children}</>;
};

export default RoleRoute;
