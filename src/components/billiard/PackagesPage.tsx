// src/components/billiard/PackagesPage.tsx  (screen 12: packages, manager)
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { IconAlertCircle, IconArrowLeft, IconCirclePlus, IconMoodEmpty } from '@tabler/icons-react';
import PageTitle from '../common/PageTitle';
import Button from '../common/Button';
import Modal from '../common/Modal';
import LinearProgress from '../common/LinearProgress';
import EmptyState from '../common/EmptyState';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { usePackages } from '../../hooks/usePackages';
import PackageCard from './components/PackageCard';
import PackageFormModal from './components/PackageFormModal';
import type { BilliardPackage } from '../../models/interfaces/Billiard';

const PackagesPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // Listing is open to any user of the club; the server enforces manager/admin on every write.
  const canManage = useHasAnyRole(['admin', 'super_admin', 'manager']);

  // Managers also see inactive packages (greyed out, with Reactivate).
  const { packages, loading, error, saving, actions } = usePackages({ includeInactive: canManage });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BilliardPackage | null>(null);
  const [deactivating, setDeactivating] = useState<BilliardPackage | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p: BilliardPackage) => {
    setEditing(p);
    setFormOpen(true);
  };

  const confirmDeactivate = async () => {
    if (!deactivating) return;
    const ok = await actions.deactivate(deactivating.id);
    if (ok) setDeactivating(null);
  };

  // Active first, then newest.
  const sorted = [...packages].sort((a, b) => Number(b.is_active) - Number(a.is_active) || b.id - a.id);

  return (
    <div className="flex flex-col h-full min-h-0 space-y-6">
      <PageTitle
        title={t('billiard_tables.packages_title', { defaultValue: 'Packages' })}
        subtitle={t('billiard_tables.packages_description', {
          defaultValue:
            'A fixed price for a number of minutes of table time, with some products included free. Time beyond the package is billed by the normal pricing rule.',
        })}
        actions={
          <>
            <Button
              label={t('btn.back_to_tables')}
              variant="secondary"
              icon={<IconArrowLeft size={16} />}
              iconPosition="left"
              rounded="lg"
              onClick={() => navigate('/billiard')}
            />
            {canManage && (
              <Button
                label={t('btn.add_package', { defaultValue: 'Add package' })}
                variant="secondary"
                icon={<IconCirclePlus size={16} className="text-gray-500" />}
                iconPosition="left"
                rounded="lg"
                onClick={openCreate}
              />
            )}
          </>
        }
      />

      {!canManage && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          You can view packages, but only admins and managers can change them.
        </p>
      )}

      {loading ? (
        <LinearProgress position="absolute" thickness="h-1" duration={3000} />
      ) : error && packages.length === 0 ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <Button label="Retry" variant="secondary" rounded="lg" onClick={actions.fetchPackages} />
        </div>
      ) : packages.length === 0 ? (
        <EmptyState icon={<IconMoodEmpty size={48} />} message="No packages yet." />
      ) : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
          {sorted.map((p) => (
            <PackageCard
              key={p.id}
              pkg={p}
              canManage={canManage}
              disabled={saving}
              onEdit={openEdit}
              onDeactivate={setDeactivating}
              onReactivate={(pkg) => actions.setActive(pkg, true)}
            />
          ))}
        </div>
      )}

      {canManage && (
        <PackageFormModal
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          pkg={editing}
          saving={saving}
          onSubmit={actions.savePackage}
        />
      )}

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={canManage && deactivating !== null}
        onClose={() => !saving && setDeactivating(null)}
        content={
          <div className="text-sm px-10 pt-6 pb-10 text-center space-y-2">
            <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
            <p className="text-base font-semibold">
              {t('billiard_tables.packages.deactivate_title', {
                name: deactivating?.name ?? '',
                defaultValue: `Deactivate "${deactivating?.name ?? ''}"?`,
              })}
            </p>
            <p className="text-gray-500 dark:text-gray-300">
              {t('billiard_tables.packages.deactivate_note', {
                defaultValue:
                  'It will no longer be offered when starting a table. Existing bills are not affected and you can reactivate it later.',
              })}
            </p>
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={saving ? t('btn.deactivating', { defaultValue: 'Deactivating...' }) : t('btn.deactivate', { defaultValue: 'Deactivate' })}
              variant="danger"
              onClick={confirmDeactivate}
              disabled={saving}
              className="min-w-[150px]"
              rounded="lg"
            />
            <Button
              label={t('btn.cancel')}
              variant="secondary"
              onClick={() => setDeactivating(null)}
              disabled={saving}
              className="min-w-[150px]"
              rounded="lg"
            />
          </div>
        }
      />
    </div>
  );
};

export default PackagesPage;
