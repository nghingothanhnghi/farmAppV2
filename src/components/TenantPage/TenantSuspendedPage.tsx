// src/components/TenantPage/TenantSuspendedPage.tsx
// Full-screen notice shown after the interceptor saw 403 "This tenant is suspended" (session already cleared).
import React from 'react';
import { useTranslation } from 'react-i18next';
import { IconBuildingOff } from '@tabler/icons-react';
import Button from '../common/Button';
import { useAuth } from '../../contexts/authContext';

const TenantSuspendedPage: React.FC = () => {
  const { t } = useTranslation();
  const { dismissTenantSuspended } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-mesh">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-xl rounded-2xl p-8 text-center space-y-4">
        <IconBuildingOff size={64} stroke={1.5} className="mx-auto text-red-500" />
        <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">{t('tenant.suspended.title')}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">{t('tenant.suspended.message')}</p>
        <Button
          label={t('tenant.suspended.back')}
          variant="secondary"
          rounded="lg"
          onClick={dismissTenantSuspended}
        />
      </div>
    </div>
  );
};

export default TenantSuspendedPage;
