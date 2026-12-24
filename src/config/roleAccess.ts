// src/config/roleAccess.ts
// Which roles may open restricted pages. Used by both the menu and the route guards.
// Cosmetic only: the server must enforce the same rules.
// Staff (`user`, `moderator`) are not listed: they get the POS tables, a session's bill and shifts.
export const MANAGER_ROLES = ['manager', 'admin', 'super_admin'];
export const ADMIN_ROLES = ['admin', 'super_admin'];
export const SUPER_ADMIN_ROLES = ['super_admin'];
