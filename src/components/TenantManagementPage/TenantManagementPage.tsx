// src/components/TenantManagementPage/TenantManagementPage.tsx
// super_admin only: all tenants. Same shape as the User List: PageTitle + DataGrid + confirm Modal.
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import {
  IconAlertCircle,
  IconCirclePlus,
  IconDeviceMobile,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconSettings2,
  IconUsers,
} from '@tabler/icons-react';
import PageTitle from '../common/PageTitle';
import Button from '../common/Button';
import Badge from '../common/Badge';
import Modal from '../common/Modal';
import DataGrid from '../common/dataGrid/dataGrid';
import Pagination from '../common/Pagination';
import AccessDenied from '../common/AccessDenied';
import LinearProgress from '../common/LinearProgress';
import { FloatingLabelInput } from '../common/Form';
import ModuleBadges from '../TenantPage/components/ModuleBadges';
import TenantFormModal from './components/TenantFormModal';
import TenantEditModal, { type TenantEditMode } from './components/TenantEditModal';
import TenantDevicesModal from './components/TenantDevicesModal';
import useHasAnyRole from '../../hooks/useHasAnyRole';
import { useTenants } from '../../hooks/useTenants';
import { useAlert } from '../../contexts/alertContext';
import type { Tenant } from '../../models/interfaces/Tenant';
import { utcDate } from '../../utils/formatters';

const PAGE_SIZE = 10;

const TenantManagementPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { setAlert } = useAlert();
  const isSuperAdmin = useHasAnyRole(['super_admin']);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { tenants, hasMore, loading, error, saving, knownModules, actions } = useTenants({
    search,
    page,
    pageSize: PAGE_SIZE,
  });

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<{ tenant: Tenant; mode: TenantEditMode } | null>(null);
  const [toggling, setToggling] = useState<Tenant | null>(null);
  const [devicesFor, setDevicesFor] = useState<Tenant | null>(null);

  // Debounce the search box; a new search always starts on page 1.
  useEffect(() => {
    const id = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const confirmToggle = async () => {
    if (!toggling) return;
    const suspending = toggling.is_active;
    const result = await actions.update(
      toggling.id,
      { is_active: !suspending },
      suspending
        ? t('tenant.messages.suspended', { name: toggling.name })
        : t('tenant.messages.reactivated', { name: toggling.name }),
    );
    if (result !== true && result.message) setAlert({ type: 'error', message: result.message });
    setToggling(null);
  };

  const columnDefs = useMemo(
    () => [
      { headerName: t('tenant.fields.name'), field: 'name', flex: 1, minWidth: 160, resizable: false, filter: false },
      {
        headerName: t('tenant.fields.status'),
        field: 'is_active',
        width: 130,
        resizable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: Tenant }) =>
          data ? (
            <Badge
              label={data.is_active ? t('tenant.status.active') : t('tenant.status.suspended')}
              variant={data.is_active ? 'success' : 'danger'}
            />
          ) : null,
      },
      {
        headerName: t('tenant.fields.modules'),
        field: 'modules',
        flex: 2,
        minWidth: 220,
        resizable: false,
        filter: false,
        sortable: false,
        autoHeight: true,
        cellRenderer: ({ data }: { data?: Tenant }) => (
          <div className="py-1">
            <ModuleBadges modules={data?.modules} />
          </div>
        ),
      },
      { headerName: t('tenant.fields.user_count'), field: 'user_count', width: 110, resizable: false, filter: false },
      {
        headerName: t('tenant.fields.created'),
        field: 'created_at',
        width: 130,
        resizable: false,
        filter: false,
        valueFormatter: ({ value }: { value?: string | null }) =>
          value ? utcDate(value).toLocaleDateString(i18n.language) : '–',
      },
      {
        headerName: '',
        field: 'actions',
        width: 220,
        filter: false,
        sortable: false,
        resizable: false,
        pinned: 'right' as const,
        cellRenderer: ({ data }: { data?: Tenant }) =>
          data ? (
            <div className="flex gap-1 items-center justify-center h-full">
              <Button
                label={t('tenant.actions.edit_modules')}
                icon={<IconSettings2 size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent"
                onClick={() => setEditing({ tenant: data, mode: 'modules' })}
              />
              <Button
                label={t('tenant.actions.rename')}
                icon={<IconPencil size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent"
                onClick={() => setEditing({ tenant: data, mode: 'rename' })}
              />
              <Button
                label={data.is_active ? t('tenant.actions.suspend') : t('tenant.actions.reactivate')}
                icon={
                  data.is_active ? <IconPlayerPause size={16} stroke={1.5} /> : <IconPlayerPlay size={16} stroke={1.5} />
                }
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className={data.is_active ? 'bg-transparent text-red-500' : 'bg-transparent text-green-600'}
                onClick={() => setToggling(data)}
              />
              <Button
                label={t('tenant.actions.assign_phones')}
                icon={<IconDeviceMobile size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent"
                onClick={() => setDevicesFor(data)}
              />
              <Button
                label={t('tenant.actions.open_users')}
                icon={<IconUsers size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent"
                onClick={() => navigate(`/users?tenant=${encodeURIComponent(data.id)}`)}
              />
            </div>
          ) : null,
      },
    ],
    [t, i18n.language, navigate],
  );

  if (!isSuperAdmin) {
    return <AccessDenied/>;
  }

  const suspending = toggling?.is_active ?? true;
  // The API has no total: "one extra row" tells us there is a next page, which is all Pagination needs.
  const total = (page - 1) * PAGE_SIZE + tenants.length + (hasMore ? 1 : 0);

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageTitle
        title={t('tenant.list.title')}
        subtitle={t('tenant.list.subtitle')}
        actions={
          <Button
            label={t('tenant.create.button')}
            variant="secondary"
            icon={<IconCirclePlus size={16} className="text-gray-500" />}
            iconPosition="left"
            rounded="lg"
            onClick={() => setCreateOpen(true)}
          />
        }
      />

      <div className="mb-4 max-w-sm">
        <FloatingLabelInput
          id="tenant_search"
          name="search"
          type="search"
          label={t('tenant.list.search')}
          placeholder='Nhap ten to chuc'
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          alwaysFloat
        />
      </div>

      {loading && <LinearProgress position="absolute" thickness="h-1" duration={3000} />}

      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center space-y-3">
          <p className="text-sm text-red-700">{error}</p>
          <Button label={t('tenant.retry')} variant="secondary" rounded="lg" onClick={actions.fetchTenants} />
        </div>
      ) : (
        <>
          <div style={{ flex: '1 1 auto', minHeight: 0 }}>
            <DataGrid rowData={tenants} columnDefs={columnDefs} pagination={false} height="auto" />
          </div>
          <Pagination
            page={page}
            total={total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            loading={loading}
            showInfo={false}
          />
        </>
      )}

      <TenantFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        saving={saving}
        knownModules={knownModules}
        onSubmit={actions.create}
      />

      <TenantEditModal
        tenant={editing?.tenant ?? null}
        mode={editing?.mode ?? 'rename'}
        onClose={() => setEditing(null)}
        saving={saving}
        knownModules={knownModules}
        onSubmit={actions.update}
      />

      <TenantDevicesModal tenant={devicesFor} onClose={() => setDevicesFor(null)} />

      <Modal
        showCloseButton={false}
        size="xsmall"
        isOpen={toggling !== null}
        onClose={() => !saving && setToggling(null)}
        content={
          <div className="text-sm px-10 pt-6 pb-10 text-center space-y-2">
            <IconAlertCircle size={64} className={`${suspending ? 'text-red-500' : 'text-green-500'} mb-4 mx-auto`} />
            <p className="text-base font-semibold">
              {suspending
                ? t('tenant.confirm.suspend_title', { name: toggling?.name ?? '' })
                : t('tenant.confirm.reactivate_title', { name: toggling?.name ?? '' })}
            </p>
            <p className="text-gray-500 dark:text-gray-300">
              {suspending ? t('tenant.confirm.suspend_note') : t('tenant.confirm.reactivate_note')}
            </p>
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={suspending ? t('tenant.actions.suspend') : t('tenant.actions.reactivate')}
              variant={suspending ? 'danger' : 'primary'}
              onClick={confirmToggle}
              disabled={saving}
              className="min-w-[150px]"
              rounded="lg"
            />
            <Button
              label={t('tenant.cancel')}
              variant="secondary"
              onClick={() => setToggling(null)}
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

export default TenantManagementPage;
