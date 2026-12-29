// src/components/layout/TenantSwitcher.tsx
// Shown only to accounts that belong to more than one tenant.
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconBuilding, IconCheck } from '@tabler/icons-react';
import DropdownButton from '../common/DropdownButton';
import { useAuth } from '../../contexts/authContext';
import { useAlert } from '../../contexts/alertContext';
import { getMyTenants, type TenantChoice } from '../../services/tenantContextService';
import { toApiFailure } from '../../utils/tenantErrors';

const TenantSwitcher: React.FC = () => {
  const { t } = useTranslation();
  const { user, isSuperAdmin, switchTenant } = useAuth();
  const { setAlert } = useAlert();
  const [choices, setChoices] = useState<TenantChoice[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    getMyTenants()
      .then((list) => !cancelled && setChoices(list))
      .catch(() => !cancelled && setChoices([]));
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.client_id]);

  const current = choices.find((c) => c.is_current);
  if (!user || !current || choices.length < 2) return null;

  const items = choices.map((c) => ({
    value: c.client_id,
    icon: c.is_current ? <IconCheck size={16} /> : <IconBuilding size={16} />,
    disabled: !c.is_active && !isSuperAdmin,
    label: (
      <span className="min-w-0">
        <span className="block truncate">{c.name}</span>
        <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
          {[
            c.roles.join(', '),
            c.is_home && t('tenant.switcher.home'),
            !c.is_active && t('tenant.switcher.suspended'),
          ].filter(Boolean).join(' · ')}
        </span>
      </span>
    ),
  }));

  const handleSelect = async (clientId: string) => {
    if (clientId === current.client_id) return;
    try {
      await switchTenant(clientId);
    } catch (err) {
      setAlert({ type: 'error', message: toApiFailure(err, t, 'tenant.switcher.failed').message });
    }
  };

  return (
    <div className="px-4 pt-3" aria-label={t('tenant.switcher.label')}>
      <DropdownButton
        width="100%"
        size="sm"
        className="w-full"
        items={items}
        onSelect={(item) => handleSelect(item.value)}
        label={
          <>
            <IconBuilding size={16} />
            <span className="max-w-36 truncate">{current.name}</span>
          </>
        }
      />
    </div>
  );
};

export default TenantSwitcher;
