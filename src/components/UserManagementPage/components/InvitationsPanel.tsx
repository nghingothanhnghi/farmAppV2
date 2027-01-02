// src/components/UserManagementPage/components/InvitationsPanel.tsx
// The "Invitations" tab: status chips + Revoke (pending only).
import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Badge, { type BadgeVariant } from '../../common/Badge';
import Button from '../../common/Button';
import DataGrid from '../../common/dataGrid/dataGrid';
import LinearProgress from '../../common/LinearProgress';
import type { Invite } from '../../../models/interfaces/Tenant';
import { utcDate } from '../../../utils/formatters';

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  pending: 'info',
  accepted: 'success',
  revoked: 'gray',
  expired: 'warning',
};

interface Props {
  invites: Invite[];
  loading: boolean;
  error: string | null;
  saving: boolean;
  onRevoke: (invite: Invite) => void;
  onRetry: () => void;
}

const InvitationsPanel: React.FC<Props> = ({ invites, loading, error, saving, onRevoke, onRetry }) => {
  const { t, i18n } = useTranslation();

  const columnDefs = useMemo(() => {
    const date = ({ value }: { value?: string | null }) =>
      value ? utcDate(value).toLocaleString(i18n.language) : '–';

    return [
      { headerName: t('tenant.fields.email'), field: 'email', flex: 1, minWidth: 200, resizable: false, filter: false },
      { headerName: t('tenant.fields.role'), field: 'role_name', width: 150, resizable: false, filter: false },
      {
        headerName: t('tenant.fields.status'),
        field: 'status',
        width: 130,
        resizable: false,
        filter: false,
        cellRenderer: ({ data }: { data?: Invite }) =>
          data ? (
            <Badge
              label={t(`tenant.invite_status.${data.status}`, { defaultValue: data.status })}
              variant={STATUS_VARIANT[data.status] ?? 'gray'}
            />
          ) : null,
      },
      { headerName: t('tenant.fields.sent'), field: 'created_at', width: 180, resizable: false, filter: false, valueFormatter: date },
      { headerName: t('tenant.fields.expires'), field: 'expires_at', width: 180, resizable: false, filter: false, valueFormatter: date },
      {
        headerName: '',
        field: 'actions',
        width: 120,
        filter: false,
        sortable: false,
        resizable: false,
        pinned: 'right' as const,
        cellRenderer: ({ data }: { data?: Invite }) =>
          data?.status === 'pending' ? (
            <div className="flex items-center justify-center h-full">
              <Button
                label={t('tenant.invite.revoke')}
                variant="danger"
                size="xs"
                rounded="lg"
                disabled={saving}
                onClick={() => onRevoke(data)}
              />
            </div>
          ) : null,
      },
    ];
  }, [t, i18n.language, saving, onRevoke]);

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center space-y-3">
        <p className="text-sm text-red-700">{error}</p>
        <Button label={t('tenant.retry')} variant="secondary" rounded="lg" onClick={onRetry} />
      </div>
    );
  }

  return (
    <>
      {loading && <LinearProgress position="absolute" thickness="h-1" duration={3000} />}
      <DataGrid rowData={invites} columnDefs={columnDefs} pagination paginationPageSize={10} height="auto" />
    </>
  );
};

export default InvitationsPanel;
