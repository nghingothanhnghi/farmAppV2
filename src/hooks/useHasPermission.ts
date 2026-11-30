// src/hooks/useHasPermission.ts
// UI-only check for a backend permission such as `billiard.billing_review.resolve`.
// The server enforces it: a 403 can still happen (role changed while the app is open).
import { useAuth } from '../contexts/authContext';

// Managers and admins hold the billing-review permissions by default; super_admin always passes.
const MANAGER_ROLES = ['super_admin', 'admin', 'manager'];

const useHasPermission = (permission: string): boolean => {
  const { roles } = useAuth();
  if (!roles || !Array.isArray(roles)) return false;

  return roles.some((role) => {
    if (role?.name && MANAGER_ROLES.includes(role.name.toLowerCase())) return true;
    return Array.isArray(role?.permissions) && role.permissions.includes(permission);
  });
};

export default useHasPermission;
