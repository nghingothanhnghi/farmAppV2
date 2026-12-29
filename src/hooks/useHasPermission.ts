// src/hooks/useHasPermission.ts
// UI-only check for a backend permission such as `billiard.billing_review.resolve`.
// The server enforces it: a 403 can still happen (role changed while the app is open).
import { useAuth } from '../contexts/authContext';

const useHasPermission = (permission: string): boolean => useAuth().can(permission);

export default useHasPermission;
