// src/components/TenantPage/ModuleNotEnabledPage.tsx
// Friendly page for route guards and for a 403 "module not enabled" from the API.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { IconLock } from '@tabler/icons-react';
import Button from '../common/Button';
import PageTitle from '../common/PageTitle';

const ModuleNotEnabledPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageTitle title={t('tenant.module_blocked.title')} />
      <div className="flex flex-col items-center justify-center text-center space-y-4 mt-10">
        <IconLock size={64} stroke={1.5} className="text-gray-400" />
        <p className="max-w-md text-sm text-gray-600 dark:text-gray-400">{t('tenant.module_blocked.message')}</p>
        <Button
          label={t('tenant.module_blocked.back')}
          variant="secondary"
          rounded="lg"
          onClick={() => navigate('/tenant')}
        />
      </div>
    </div>
  );
};

export default ModuleNotEnabledPage;
