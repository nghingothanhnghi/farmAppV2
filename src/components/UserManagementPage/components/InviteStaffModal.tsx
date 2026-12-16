// src/components/UserManagementPage/components/InviteStaffModal.tsx
// admin / super_admin: invite a staff member by e-mail. super_admin must also pick the tenant (client_id).
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import InlineNotice from '../../common/InlineNotice';
import { FormGroup, FloatingLabelInput, FloatingLabelSelect } from '../../common/Form';
import { inviteStaffSchema } from '../../../validation/tenantValidation';
import type { Role } from '../../../models/interfaces/Role';
import type { Tenant, InviteCreate } from '../../../models/interfaces/Tenant';
import type { ApiFailure } from '../../../utils/tenantErrors';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  /** From GET /roles (a tenant admin only receives the roles they may assign). */
  roles: Role[];
  saving: boolean;
  isSuperAdmin: boolean;
  tenants: Tenant[];
  defaultTenantId?: string;
  onSubmit: (data: InviteCreate) => Promise<true | ApiFailure>;
}

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? <p className="text-red-500 text-xs">{msg}</p> : null;

const InviteStaffModal: React.FC<Props> = ({
  isOpen,
  onClose,
  roles,
  saving,
  isSuperAdmin,
  tenants,
  defaultTenantId = '',
  onSubmit,
}) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  // super_admin is a platform role, never granted through an invitation.
  const assignable = useMemo(
    () => roles.filter((r) => r.name.toLowerCase() !== 'super_admin' && r.is_active !== false),
    [roles],
  );

  useEffect(() => {
    if (isOpen) {
      setEmail('');
      setRole(assignable.find((r) => r.name === 'user')?.name ?? assignable[0]?.name ?? '');
      setTenantId(defaultTenantId);
      setErrors({});
      setServerError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const handleSubmit = async () => {
    setServerError(null);
    const next: Record<string, string> = {};
    try {
      await inviteStaffSchema.validate({ email, role }, { abortEarly: false });
    } catch (err) {
      if (err instanceof Yup.ValidationError) {
        err.inner.forEach((e) => {
          if (e.path && !next[e.path]) next[e.path] = t(e.message);
        });
      }
    }
    if (isSuperAdmin && !tenantId) next.client_id = t('tenant.validation.tenant_required');
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const result = await onSubmit({
      email: email.trim(),
      role,
      ...(isSuperAdmin ? { client_id: tenantId } : {}),
    });
    if (result === true) return onClose();
    // 422 field names from the API: email / role / client_id
    if (Object.keys(result.fieldErrors).length > 0) {
      const fields = { ...result.fieldErrors };
      delete fields.general;
      setErrors((prev) => ({ ...prev, ...fields }));
    }
    setServerError(result.message);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      title={t('tenant.invite.title')}
      size="small"
      content={
        <div className="px-7 pb-4 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">{t('tenant.invite.hint')}</p>

          {isSuperAdmin && (
            <FormGroup className="space-y-1">
              <FloatingLabelSelect
                id="invite_tenant"
                name="client_id"
                label={t('tenant.fields.tenant')}
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                disabled={saving}
                required
              >
                <option value="">{t('tenant.invite.select_tenant')}</option>
                {tenants.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </FloatingLabelSelect>
              <FieldError msg={errors.client_id} />
            </FormGroup>
          )}

          <FormGroup className="space-y-1">
            <FloatingLabelInput
              id="invite_staff_email"
              name="email"
              type="email"
              label={t('tenant.fields.email')}
              value={email}
              alwaysFloat
              onChange={(e) => setEmail(e.target.value)}
              disabled={saving}
              required
            />
            <FieldError msg={errors.email} />
          </FormGroup>

          <FormGroup className="space-y-1">
            <FloatingLabelSelect
              id="invite_staff_role"
              name="role"
              label={t('tenant.fields.role')}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={saving}
              required
            >
              {assignable.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.display_name}
                </option>
              ))}
            </FloatingLabelSelect>
            <FieldError msg={errors.role} />
          </FormGroup>

          {serverError && <InlineNotice variant="danger">{serverError}</InlineNotice>}
        </div>
      }
      actions={
        <div className="flex gap-4">
          <Button
            label={saving ? t('btn.saving') : t('tenant.invite.submit')}
            variant="primary"
            rounded="lg"
            className="min-w-[150px]"
            onClick={handleSubmit}
            disabled={saving}
          />
          <Button
            label={t('tenant.cancel')}
            variant="secondary"
            rounded="lg"
            className="min-w-[150px]"
            onClick={onClose}
            disabled={saving}
          />
        </div>
      }
    />
  );
};

export default InviteStaffModal;
