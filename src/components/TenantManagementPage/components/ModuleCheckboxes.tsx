// src/components/TenantManagementPage/components/ModuleCheckboxes.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import { FormCheckbox } from '../../common/Form';
import { useModuleLabel } from '../../../hooks/useModuleLabel';

interface Props {
  idPrefix: string;
  /** Options from GET /tenants/modules. */
  known: string[];
  selected: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
}

const ModuleCheckboxes: React.FC<Props> = ({ idPrefix, known, selected, onChange, disabled }) => {
  const { t } = useTranslation();
  const label = useModuleLabel();

  // Keep modules the tenant already has even if the platform no longer lists them, so saving never drops them silently.
  const options = Array.from(new Set([...known, ...selected]));

  if (options.length === 0) {
    return <p className="text-xs text-gray-400">{t('tenant.no_modules')}</p>;
  }

  const toggle = (m: string, checked: boolean) =>
    onChange(checked ? [...selected, m] : selected.filter((x) => x !== m));

  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map((m) => (
        <FormCheckbox
          key={m}
          id={`${idPrefix}_${m}`}
          checked={selected.includes(m)}
          onChange={(e) => toggle(m, e.target.checked)}
          label={label(m)}
          disabled={disabled}
        />
      ))}
    </div>
  );
};

export default ModuleCheckboxes;
