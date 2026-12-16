// src/components/TenantManagementPage/components/TenantEditModal.tsx
// super_admin: rename a tenant or change its enabled modules (PATCH /tenants/{id}, only the changed field is sent).
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import InlineNotice from '../../common/InlineNotice';
import { FormGroup, FloatingLabelInput } from '../../common/Form';
import ModuleCheckboxes from './ModuleCheckboxes';
import { tenantRenameSchema } from '../../../validation/tenantValidation';
import type { Tenant, TenantPlatformUpdate } from '../../../models/interfaces/Tenant';
import type { WriteResult } from '../../../hooks/useTenants';

export type TenantEditMode = 'rename' | 'modules';

interface Props {
  tenant: Tenant | null;
  mode: TenantEditMode;
  onClose: () => void;
  saving: boolean;
  knownModules: string[];
  onSubmit: (tenantId: string, data: TenantPlatformUpdate, okMessage: string) => Promise<WriteResult>;
}

const TenantEditModal: React.FC<Props> = ({ tenant, mode, onClose, saving, knownModules, onSubmit }) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [modules, setModules] = useState<string[]>([]);
  const [nameError, setNameError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (tenant) {
      setName(tenant.name);
      setModules(tenant.modules ?? []);
      setNameError(null);
      setServerError(null);
    }
  }, [tenant, mode]);

  const handleSubmit = async () => {
    if (!tenant) return;
    setServerError(null);

    let body: TenantPlatformUpdate;
    let ok: string;
    if (mode === 'rename') {
      try {
        await tenantRenameSchema.validate({ name });
        setNameError(null);
      } catch (err) {
        if (err instanceof Yup.ValidationError) setNameError(t(err.message));
        return;
      }
      if (name.trim() === tenant.name) return onClose();
      body = { name: name.trim() };
      ok = t('tenant.messages.renamed');
    } else {
      const before = [...(tenant.modules ?? [])].sort().join(',');
      if ([...modules].sort().join(',') === before) return onClose();
      body = { modules };
      ok = t('tenant.messages.modules_updated');
    }

    const result = await onSubmit(tenant.id, body, ok);
    if (result === true) return onClose();
    if (result.fieldErrors.name) setNameError(result.fieldErrors.name);
    setServerError(result.message);
  };

  return (
    <Modal
      isOpen={tenant !== null}
      onClose={() => !saving && onClose()}
      title={mode === 'rename' ? t('tenant.edit.rename_title') : t('tenant.edit.modules_title')}
      size="small"
      content={
        <div className="px-7 pb-4 space-y-4">
          {mode === 'rename' ? (
            <FormGroup className="space-y-1">
              <FloatingLabelInput
                id="edit_tenant_name"
                name="name"
                type="text"
                label={t('tenant.fields.name')}
                value={name}
                alwaysFloat
                onChange={(e) => setName(e.target.value)}
                disabled={saving}
                required
              />
              {nameError && <p className="text-red-500 text-xs">{nameError}</p>}
            </FormGroup>
          ) : (
            <div className="space-y-2">
              <p className="block text-sm font-medium text-gray-700 dark:text-gray-100">
                {t('tenant.edit.modules_for', { name: tenant?.name ?? '' })}
              </p>
              <ModuleCheckboxes
                idPrefix="edit_tenant_modules"
                known={knownModules}
                selected={modules}
                onChange={setModules}
                disabled={saving}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">{t('tenant.edit.modules_note')}</p>
            </div>
          )}
          {serverError && <InlineNotice variant="danger">{serverError}</InlineNotice>}
        </div>
      }
      actions={
        <div className="flex gap-4">
          <Button
            label={saving ? t('btn.saving') : t('btn.save')}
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

export default TenantEditModal;
