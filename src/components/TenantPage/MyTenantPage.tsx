// src/components/TenantPage/MyTenantPage.tsx
// "My organisation": every member can read it, only the tenant admin can rename (PUT /tenants/me).
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';
import { FormGroup, FloatingLabelInput } from '../common/Form';
import { IconEdit } from '@tabler/icons-react';
import PageTitle from '../common/PageTitle';
import Button from '../common/Button';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import LinearProgress from '../common/LinearProgress';
import ModuleBadges from './components/ModuleBadges';
import TenantDomainsSection from './components/TenantDomainsSection';
import { useAuth } from '../../contexts/authContext';
import { useAlert } from '../../contexts/alertContext';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import useHasPermission from '../../hooks/useHasPermission';
import { renameMyTenant } from '../../services/tenantService';
import { tenantRenameSchema } from '../../validation/tenantValidation';
import { toApiFailure } from '../../utils/tenantErrors';
import ContentList from '../common/contentList/ContentList';
import ContentListItem from '../common/contentList/ContentListItem';
import ListItemText from '../common/contentList/ListItemText';
import { utcDate } from '../../utils/formatters';

const MyTenantPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { setAlert } = useAlert();
  const { tenant, loading, refreshTenant } = useAuth();
  const canEdit = useHasPermission('tenant.update');
  const canManageDomains = useHasPermission('tenant.domain.manage');
  const isModerator = useHasAnyRole(['moderator']);
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (tenant) setName(tenant.name);
  }, [tenant]);

  if (loading) return <LinearProgress position="absolute" thickness="h-1" duration={3000} />;

  if (!tenant) {
    return <div className="text-center mt-10 text-gray-500">{t('tenant.errors.load_failed')}</div>;
  }

  const dirty = name.trim() !== tenant.name;

  const handleOpenEdit = () => {
    setName(tenant.name);
    setFieldError(null);
    setEditing(true);
  };

  const handleCloseEdit = () => {
    if (saving) return;

    setName(tenant.name);
    setFieldError(null);
    setEditing(false);
  };

  const handleSave = async () => {
    if (!canEdit || saving || !dirty) return;

    setFieldError(null);

    try {
      await tenantRenameSchema.validate({ name });
    } catch (err) {
      if (err instanceof Yup.ValidationError) {
        setFieldError(t(err.message));
      }
      return;
    }

    setSaving(true);

    try {
      await renameMyTenant({ name: name.trim() });
      await refreshTenant();
      setEditing(false);

      setAlert({
        type: 'success',
        message: t('tenant.messages.renamed'),
      });
    } catch (err) {
      const failure = toApiFailure(err, t, 'tenant.errors.save_failed');

      if (failure.fieldErrors.name) {
        setFieldError(failure.fieldErrors.name);
      }

      setAlert({ type: 'error', message: failure.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageTitle title={t('tenant.my.title')} subtitle={t('tenant.my.subtitle')} />
      <div className='mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col overflow-y-auto bg-white rounded-lg shadow border border-gray-100 dark:border-white/5 dark:bg-gray-800 px-4 pt-4 pb-6 space-y-4'>
        <ContentList>
          <ContentListItem
            left={<ListItemText title={t('tenant.fields.name')} description={t('input.tenant_name.helper')} />}
            right={
              <div className="flex items-center justify-end gap-3">
                <span className="text-sm text-gray-900 dark:text-gray-100">
                  {tenant.name}
                </span>

                {canEdit && (
                  <Button
                    type="button"
                    variant="outline"
                    rounded="lg"
                    size='sm'
                    icon={<IconEdit size={16} />}
                    label={t('btn.edit')}
                    onClick={handleOpenEdit}
                  />
                )}
              </div>
            }
          />
          <ContentListItem
            left={<ListItemText title={t('tenant.fields.status')} description="Current status of your organisation." />}
            right={
              <Badge
                label={tenant.is_active ? t('tenant.status.active') : t('tenant.status.suspended')}
                variant={tenant.is_active ? 'success' : 'danger'}
              />
            }
          />
          <ContentListItem
            left={<ListItemText title={t('tenant.fields.user_count')} description="Number of members in your organisation." />}
            right={
              <span className="text-sm text-gray-900 dark:text-gray-100">
                {tenant.user_count ?? '–'}
              </span>
            }
          />
          <ContentListItem
            left={<ListItemText title={t('tenant.fields.created')} description="Date your organisation was created." />}
            right={
              <span className="text-sm text-gray-900 dark:text-gray-100">
                {tenant.created_at
                  ? utcDate(tenant.created_at).toLocaleDateString(i18n.language)
                  : '–'}
              </span>
            }
          />
          {!isModerator && (
            <ContentListItem
              left={
                <ListItemText
                  title={t('tenant.fields.modules')}
                  description="Modules available to your organisation."
                />
              }
              right={<ModuleBadges modules={tenant.modules} />}
              className="items-start"
              rightClassName="max-w-[65%]"
            />
          )}

        </ContentList>

        {canManageDomains && <TenantDomainsSection />}

        {canEdit && (
          <Modal
            isOpen={editing}
            onClose={handleCloseEdit}
            title={t('tenant.my.rename_title')}
            size="small"
            content={
              <div className="px-7 pb-4 space-y-4">
                <FormGroup className="space-y-1">
                  <FloatingLabelInput
                    id="tenant_name"
                    name="name"
                    type="text"
                    label={t('tenant.fields.name')}
                    value={name}
                    alwaysFloat
                    onChange={(e) => {
                      setName(e.target.value);
                      setFieldError(null);
                    }}
                    disabled={saving}
                    required
                  />

                  {fieldError && (
                    <p className="text-xs text-red-500">
                      {fieldError}
                    </p>
                  )}
                </FormGroup>
              </div>
            }
            actions={
              <div className="flex justify-end gap-2 w-full">
                <Button
                  label={saving ? t('btn.saving') : t('btn.save')}
                  variant="primary"
                  rounded="lg"
                  disabled={saving || !dirty}
                  onClick={handleSave}
                />
                <Button
                  label={t('btn.cancel')}
                  variant="secondary"
                  rounded="lg"
                  disabled={saving}
                  onClick={handleCloseEdit}
                />

              </div>
            }
          />
        )}

      </div>
    </div>
  );
};

export default MyTenantPage;
