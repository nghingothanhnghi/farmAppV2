// src/components/billiard/components/PackageCard.tsx
import React from 'react';
import { IconPencil, IconPlayerPause, IconPlayerPlay } from '@tabler/icons-react';
import { useTranslation } from 'react-i18next';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import { DEFAULT_CURRENCY, formatDuration, formatMoneyString } from '../../../utils/billiard';
import type { BilliardPackage } from '../../../models/interfaces/Billiard';

interface Props {
  pkg: BilliardPackage;
  canManage: boolean;
  disabled: boolean;
  onEdit: (pkg: BilliardPackage) => void;
  onDeactivate: (pkg: BilliardPackage) => void;
  onReactivate: (pkg: BilliardPackage) => void;
}

const PackageCard: React.FC<Props> = ({ pkg, canManage, disabled, onEdit, onDeactivate, onReactivate }) => {
  const { t } = useTranslation();
  return (
  <div
    className={`rounded-lg shadow border border-gray-100 dark:border-white/5 bg-gradient-to-b from-white to-zinc-50 dark:from-gray-900 dark:to-gray-800 p-4 space-y-3 flex flex-col ${
      pkg.is_active ? '' : 'opacity-60'
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="text-sm font-medium text-gray-800 dark:text-gray-100 truncate">{pkg.name}</h3>
        <p className="text-[0.625rem] text-gray-500 dark:text-gray-400">{formatDuration(pkg.duration_minutes)}</p>
      </div>
      <Badge
        label={pkg.is_active ? 'Active' : 'Inactive'}
        variant={pkg.is_active ? 'success' : 'gray'}
        size="xsmall"
        className="shrink-0"
      />
    </div>

    <p className="text-lg font-semibold text-gray-900 dark:text-white">
      {formatMoneyString(pkg.price, DEFAULT_CURRENCY)}
    </p>

    <div className="flex-1">
      {pkg.items?.length ? (
        <ul className="space-y-0.5 text-xs text-gray-600 dark:text-gray-300">
          {pkg.items.map((i) => (
            <li key={i.product_id}>
              {i.included_quantity} × {i.product_name ?? `Product #${i.product_id}`}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-gray-400">Table time only</p>
      )}
    </div>

    {canManage && (
      <div className="flex items-center gap-2">
        <Button
          label={t("btn.edit")}
          variant="secondary"
          rounded="lg"
          size="sm"
          fullWidth
          disabled={disabled}
          icon={<IconPencil size={15} />}
          iconPosition="left"
          onClick={() => onEdit(pkg)}
        />
        {pkg.is_active ? (
          <Button
            label={t("btn.deactivate")}
            variant="danger"
            rounded="lg"
            size="sm"
            fullWidth
            disabled={disabled}
            icon={<IconPlayerPause size={15} />}
            iconPosition="left"
            onClick={() => onDeactivate(pkg)}
          />
        ) : (
          <Button
            label="Reactivate"
            variant="secondary"
            rounded="lg"
            size="sm"
            fullWidth
            disabled={disabled}
            icon={<IconPlayerPlay size={15} />}
            iconPosition="left"
            onClick={() => onReactivate(pkg)}
          />
        )}
      </div>
    )}
  </div>
);
}

export default PackageCard;
