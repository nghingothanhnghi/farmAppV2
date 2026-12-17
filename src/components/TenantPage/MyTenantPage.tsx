// src/components/TenantPage/MyTenantPage.tsx
// "My organisation": every member can read it, only the tenant admin can rename (PUT /tenants/me).
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import Form, { FormActions, FormGroup, FloatingLabelInput } from '../common/Form';
import PageTitle from '../common/PageTitle';
import Button from '../common/Button';
import Badge from '../common/Badge';
import LinearProgress from '../common/LinearProgress';
import ModuleBadges from './components/ModuleBadges';
import { useAuth } from '../../contexts/authContext';
import { useAlert } from '../../contexts/alertContext';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { renameMyTenant } from '../../services/tenantService';
import { tenantRenameSchema } from '../../validation/tenantValidation';
import { toApiFailure } from '../../utils/tenantErrors';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid gap-1 sm:grid-cols-3 sm:gap-6 py-3">
    <dt className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</dt>
    <dd className="sm:col-span-2 text-sm text-gray-900 dark:text-gray-100">{children}</dd>
  </div>
);

const MyTenantPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { setAlert } = useAlert();
  const { tenant, loading, refreshTenant } = useAuth();
  const canEdit = useHasAnyRole(['admin']);

  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (tenant) setName(tenant.name);
  }, [tenant]);

  if (loading) return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;

  if (!tenant) {
    return <div className="text-center mt-10 text-gray-500">{t('tenant.errors.load_failed')}</div>;
  }

  const dirty = name.trim() !== tenant.name;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldError(null);
    try {
      await tenantRenameSchema.validate({ name });
    } catch (err) {
      if (err instanceof Yup.ValidationError) setFieldError(t(err.message));
      return;
    }

    setSaving(true);
    try {
      await renameMyTenant({ name: name.trim() });
      await refreshTenant();
      setAlert({ type: 'success', message: t('tenant.messages.renamed') });
    } catch (err) {
      const failure = toApiFailure(err, t, 'tenant.errors.save_failed');
      if (failure.fieldErrors.name) setFieldError(failure.fieldErrors.name);
      setAlert({ type: 'error', message: failure.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageTitle title={t('tenant.my.title')} subtitle={t('tenant.my.subtitle')} />
      <div className='mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 dark:bg-gray-800 p-4 space-y-4'>
        <dl className="divide-y divide-gray-200 dark:divide-gray-800 border-y border-gray-200 dark:border-gray-800">
          <Row label={t('tenant.fields.name')}>{tenant.name}</Row>
          <Row label={t('tenant.fields.status')}>
            <Badge
              label={tenant.is_active ? t('tenant.status.active') : t('tenant.status.suspended')}
              variant={tenant.is_active ? 'success' : 'danger'}
            />
          </Row>
          <Row label={t('tenant.fields.user_count')}>{tenant.user_count ?? '–'}</Row>
          <Row label={t('tenant.fields.created')}>
            {tenant.created_at ? new Date(tenant.created_at).toLocaleDateString(i18n.language) : '–'}
          </Row>
          <Row label={t('tenant.fields.modules')}>
            <ModuleBadges modules={tenant.modules} />
          </Row>
        </dl>

        {canEdit && (
          <Form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-base font-semibold text-zinc-950 dark:text-white">{t('tenant.my.rename_title')}</h2>
            <FormGroup className="space-y-1">
              <FloatingLabelInput
                id="tenant_name"
                name="name"
                type="text"
                label={t('tenant.fields.name')}
                value={name}
                alwaysFloat
                onChange={(e) => setName(e.target.value)}
                disabled={saving}
                required
              />
              {fieldError && <p className="text-red-500 text-xs">{fieldError}</p>}
            </FormGroup>
            <FormActions className="flex justify-end gap-4">
              <Button
                type="submit"
                label={saving ? t('btn.saving') : t('btn.save')}
                variant="primary"
                rounded="lg"
                disabled={saving || !dirty}
              />
            </FormActions>
          </Form>
        )}
      </div>
    </div>
  );
};

export default MyTenantPage;
