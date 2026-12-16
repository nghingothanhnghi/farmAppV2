// src/components/TenantPage/components/ModuleBadges.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import Badge from '../../common/Badge';
import { useModuleLabel } from '../../../hooks/useModuleLabel';

interface Props {
  modules?: string[];
  className?: string;
}

const ModuleBadges: React.FC<Props> = ({ modules = [], className = '' }) => {
  const { t } = useTranslation();
  const label = useModuleLabel();

  if (modules.length === 0) {
    return <span className="text-xs text-gray-400">{t('tenant.no_modules')}</span>;
  }
  return (
    <div className={`flex flex-wrap gap-1 ${className}`}>
      {modules.map((m) => (
        <Badge key={m} label={label(m)} variant="info" size="small" />
      ))}
    </div>
  );
};

export default ModuleBadges;
