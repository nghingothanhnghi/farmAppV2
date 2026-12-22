// src/components/TenantPage/ModuleNotEnabledPage.tsx
// Friendly page for route guards and for a 403 "module not enabled" from the API.
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { IconLock, IconBuildingCommunity } from '@tabler/icons-react';
import Button from '../common/Button';

const ModuleNotEnabledPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex flex-col h-full min-h-0 items-center justify-center text-center space-y-6 mt-20">
      <IconLock size={64} stroke={1.5} className="text-gray-400" />
      <div className='space-y-2'>
        <h1 className='text-xl font-semibold text-zinc-950 sm:text-xl/8 dark:text-white'>{t('tenant.module_blocked.title')}</h1>
        <p className="max-w-md text-sm text-gray-600 dark:text-gray-400">{t('tenant.module_blocked.message')}</p>
      </div>
      <Button
        label={t('tenant.module_blocked.back')}
        rounded="lg"
        icon={<IconBuildingCommunity/>}
        iconPosition='left'
        onClick={() => navigate('/tenant')}
      />
    </div>
  );
};

export default ModuleNotEnabledPage;
