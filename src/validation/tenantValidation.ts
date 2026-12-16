// src/validation/tenantValidation.ts
// Yup schemas for the tenant screens. Messages are i18n KEYS: components render them with t(message).
import * as Yup from 'yup';

export const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,50}$/;
export const PASSWORD_MIN_BYTES = 8;
export const PASSWORD_MAX_BYTES = 72; // bcrypt limit: counted in bytes, not characters

const utf8Bytes = (value: string): number => new TextEncoder().encode(value).length;

const emailRule = Yup.string()
  .trim()
  .email('tenant.validation.email_invalid')
  .required('tenant.validation.email_required');

export const tenantNameRule = Yup.string()
  .trim()
  .min(2, 'tenant.validation.name_min')
  .max(100, 'tenant.validation.name_max')
  .required('tenant.validation.name_required');

/** Rename (tenant admin or super_admin). */
export const tenantRenameSchema = Yup.object().shape({
  name: tenantNameRule,
});

/** Super admin: create a tenant and invite its first admin. */
export const tenantCreateSchema = Yup.object().shape({
  name: tenantNameRule,
  admin_email: emailRule,
});

/** Tenant admin / super admin: invite a staff member. */
export const inviteStaffSchema = Yup.object().shape({
  email: emailRule,
  role: Yup.string().required('tenant.validation.role_required'),
});

/** Public accept-invitation form. First/last name and phone are optional. */
export const acceptInviteSchema = Yup.object().shape({
  username: Yup.string()
    .trim()
    .required('tenant.validation.username_required')
    .matches(USERNAME_PATTERN, 'tenant.validation.username_format'),
  password: Yup.string()
    .required('tenant.validation.password_required')
    .test('min-bytes', 'tenant.validation.password_min', (v) => !v || utf8Bytes(v) >= PASSWORD_MIN_BYTES)
    .test('max-bytes', 'tenant.validation.password_max', (v) => !v || utf8Bytes(v) <= PASSWORD_MAX_BYTES),
  first_name: Yup.string().trim().max(100, 'tenant.validation.too_long'),
  last_name: Yup.string().trim().max(100, 'tenant.validation.too_long'),
  phone_number: Yup.string().trim().max(30, 'tenant.validation.too_long'),
});
