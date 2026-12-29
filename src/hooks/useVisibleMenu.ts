// src/hooks/useVisibleMenu.ts
// The sidebar menu minus what the caller must not see: items of modules the tenant does not have,
// and role-restricted items (e.g. Tenants -> super_admin). Parents left without children disappear.
import { useMemo } from 'react';
import { menuItems } from '../config/menu';
import type { MenuItem } from '../config/menu';
import { useAuth } from '../contexts/authContext';

export function useVisibleMenu(): MenuItem[] {
  const { roles, hasModule, can } = useAuth();

  return useMemo(() => {
    const roleNames = (roles ?? []).map((r) => r?.name?.toLowerCase()).filter(Boolean);

    const visible = (item: MenuItem): boolean => {
      if (item.module && !hasModule(item.module)) return false;
      if (item.permission && !can(item.permission)) return false;
      if (item.roles && !item.roles.some((r) => roleNames.includes(r.toLowerCase()))) return false;
      return true;
    };

    const walk = (items: MenuItem[]): MenuItem[] =>
      items
        .filter(visible)
        .map((item) => (item.children ? { ...item, children: walk(item.children) } : item))
        .filter((item) => !item.children || item.children.length > 0 || item.to);

    return walk(menuItems);
  }, [roles, hasModule, can]);
}
