// src/components/common/ModuleRoute.tsx
// Route guard for tenant business modules (billiard, hydro, cms, ...). super_admin passes everything.
// Cosmetic only: the server enforces modules too and answers 403 (handled in the apiClient interceptor).
// Use as a layout route: <Route element={<ModuleRoute module="cms" />}> ...child routes... </Route>
import React from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../../contexts/authContext';
import ModuleNotEnabledPage from '../TenantPage/ModuleNotEnabledPage';

const ModuleRoute: React.FC<{ module: string; children?: React.ReactNode }> = ({ module, children }) => {
  const { hasModule, loading } = useAuth();
  if (loading) return null; // PrivateRoute shows the progress bar
  if (!hasModule(module)) return <ModuleNotEnabledPage />;
  return <>{children ?? <Outlet />}</>;
};

export default ModuleRoute;
