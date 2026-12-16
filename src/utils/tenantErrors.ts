// src/utils/tenantErrors.ts
// One place to turn tenant/invite/member API errors into text the user can read.
import type { TFunction } from 'i18next';
import { parseApiErrors } from './errorUtils';

export const getStatus = (err: unknown): number | undefined =>
  (err as { response?: { status?: number } })?.response?.status;

export interface ApiFailure {
  status?: number;
  message: string;
  /** 422 field errors keyed by field name (from parseApiErrors). */
  fieldErrors: Record<string, string>;
}

/**
 * - 404  -> neutral "not found" (never hint that the record exists in another tenant)
 * - 400/403/409/422 -> the server's own text via parseApiErrors (e.g. "A tenant must keep at least one
 *   active admin", "You cannot change your own status", "Only the platform super admin can manage this account")
 * - no response at all (network) -> the caller's fallback
 */
export function toApiFailure(err: unknown, t: TFunction, fallbackKey: string): ApiFailure {
  const status = getStatus(err);
  if (status === 404) {
    return { status, message: t('tenant.errors.not_found'), fieldErrors: {} };
  }
  if (status === undefined) {
    return { status, message: t(fallbackKey), fieldErrors: {} };
  }
  const parsed = parseApiErrors(err);
  return { status, message: parsed.message, fieldErrors: parsed.fieldErrors };
}
