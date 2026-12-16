// src/hooks/useModuleLabel.ts
import { useTranslation } from 'react-i18next';

/** Human label for a tenant business module key (billiard, hydro, ai_vision, ...). Unknown keys show as is. */
export const useModuleLabel = () => {
  const { t } = useTranslation();
  return (module: string) => t(`tenant.modules.${module}`, { defaultValue: module });
};
