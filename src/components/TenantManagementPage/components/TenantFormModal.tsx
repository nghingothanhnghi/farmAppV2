// src/components/TenantManagementPage/components/TenantFormModal.tsx
// super_admin: create a tenant. The backend e-mails an invitation to `admin_email`.
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import InlineNotice from '../../common/InlineNotice';
import { FormGroup, FloatingLabelInput } from '../../common/Form';
import ModuleCheckboxes from './ModuleCheckboxes';
import { tenantCreateSchema } from '../../../validation/tenantValidation';
import type { TenantCreate } from '../../../models/interfaces/Tenant';
import type { WriteResult } from '../../../hooks/useTenants';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  saving: boolean;
  knownModules: string[];
  onSubmit: (data: TenantCreate) => Promise<WriteResult>;
}

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? <p className="text-red-500 text-xs">{msg}</p> : null;

const TenantFormModal: React.FC<Props> = ({ isOpen, onClose, saving, knownModules, onSubmit }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setAdminEmail('');
      setModules([]);
      setErrors({});
      setServerError(null);
    }
  }, [isOpen]);

  const handleSubmit = async () => {
    setServerError(null);
    try {
      await tenantCreateSchema.validate({ name, admin_email: adminEmail }, { abortEarly: false });
      setErrors({});
    } catch (err) {
      if (err instanceof Yup.ValidationError) {
        const next: Record<string, string> = {};
        err.inner.forEach((e) => {
          if (e.path && !next[e.path]) next[e.path] = t(e.message);
        });
        setErrors(next);
      }
      return;
    }

    const result = await onSubmit({ name: name.trim(), admin_email: adminEmail.trim(), modules });
    if (result === true) {
      onClose();
      return;
    }
    if (Object.keys(result.fieldErrors).length > 0) setErrors((prev) => ({ ...prev, ...result.fieldErrors }));
    setServerError(result.message);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      title={t('tenant.create.title')}
      size="small"
      content={
        <div className="px-7 pb-4 space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">{t('tenant.create.hint')}</p>

          <FormGroup className="space-y-1">
            <FloatingLabelInput
              id="new_tenant_name"
              name="name"
              type="text"
              label={t('tenant.fields.name')}
              value={name}
              alwaysFloat
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              required
            />
            <FieldError msg={errors.name} />
          </FormGroup>

          <FormGroup className="space-y-1">
            <FloatingLabelInput
              id="new_tenant_admin_email"
              name="admin_email"
              type="email"
              label={t('tenant.fields.admin_email')}
              value={adminEmail}
              alwaysFloat
              onChange={(e) => setAdminEmail(e.target.value)}
              disabled={saving}
              required
            />
            <FieldError msg={errors.admin_email} />
          </FormGroup>

          <div className="space-y-2">
            <p className="block text-sm font-medium text-gray-700 dark:text-gray-100">{t('tenant.fields.modules')}</p>
            <ModuleCheckboxes
              idPrefix="new_tenant_modules"
              known={knownModules}
              selected={modules}
              onChange={setModules}
              disabled={saving}
            />
          </div>

          {serverError && <InlineNotice variant="danger">{serverError}</InlineNotice>}
        </div>
      }
      actions={
        <div className="flex gap-4">
          <Button
            label={saving ? t('btn.saving') : t('tenant.create.submit')}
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

export default TenantFormModal;
