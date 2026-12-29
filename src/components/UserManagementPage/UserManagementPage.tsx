import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { getAllUsers, deleteUser } from '../../services/userService';
import { useAlert } from '../../contexts/alertContext';
import { toggleRoleActive, getAllRoles } from '../../services/roleService';
import { grantMemberRole, removeMember, removeMemberRole, setMemberActive } from '../../services/memberService';
import type { UserWithStatus } from '../../models/interfaces/User';
import type { Role } from '../../models/interfaces/Role';
import useHasPermission from '../../hooks/useHasPermission';
import { useAuth } from '../../contexts/authContext';
import { useInvites } from '../../hooks/useInvites';
import { useTenantDirectory } from '../../hooks/useTenantDirectory';
import { toApiFailure } from '../../utils/tenantErrors';
import type { Invite } from '../../models/interfaces/Tenant';
import ModeToggle from '../common/ModeToggle';
import PageTitle from '../common/PageTitle';
import LinearProgress from '../common/LinearProgress';
import DataGrid from '../common/dataGrid/dataGrid';
import ActionButtons from '../common/dataGrid/actionButton';
import AccessDenied from '../common/AccessDenied';
import Button from '../common/Button';
import DropdownButton from '../common/DropdownButton';
import Modal from '../common/Modal';
import Badge from '../common/Badge';
import Avatar from '../common/Avatar';
import Tabs from '../common/Tabs';
import { FloatingLabelSelect } from '../common/Form';
import InviteStaffModal from './components/InviteStaffModal';
import InvitationsPanel from './components/InvitationsPanel';
import UserPermissionList from './components/UserPermissionList';
import { IconMinus, IconAlertCircle, IconUserPlus, IconUserOff, IconUserCheck, IconUserMinus } from '@tabler/icons-react';

type UserRow = UserWithStatus; // GET /users row; `is_active` comes from the generated schema

type ConfirmMode = 'role' | 'delete' | 'deactivate' | 'remove';

const UserManagementPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { setAlert } = useAlert();
  const { user: me, isSuperAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isRoles = useHasPermission('members.manage');
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [confirmMode, setConfirmMode] = useState<ConfirmMode>('role'); // remove role | delete user | deactivate user
  const deleteMode = confirmMode === 'delete';

  // Tabs + tenant scoping (super_admin sees every tenant and can filter by one).
  const [activeTab, setActiveTab] = useState('users');
  const [inviteOpen, setInviteOpen] = useState(false);
  const tenantFilter = isSuperAdmin ? searchParams.get('tenant') ?? '' : '';
  const { tenants, nameOf } = useTenantDirectory(isSuperAdmin);
  const { invites, loading: invitesLoading, error: invitesError, saving: invitesSaving, actions: inviteActions } =
    useInvites({ enabled: isRoles && activeTab === 'invitations', clientId: tenantFilter || undefined });

  const setTenantFilter = (value: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set('tenant', value);
      else next.delete('tenant');
      return next;
    });

  const visibleUsers = useMemo(
    () => (tenantFilter ? users.filter((u) => u.client_id === tenantFilter) : users),
    [users, tenantFilter],
  );


  const [roles, setRoles] = useState<Role[]>([]);

  const handleToggle = useCallback(async (roleId: number) => {
    try {
      const updatedRole = await toggleRoleActive(roleId);
      setUsers((prevUsers) =>
        prevUsers.map((user) => ({
          ...user,
          roles: user.roles?.map((role) =>
            role.id === roleId ? { ...role, is_active: updatedRole.is_active } : role
          ),
        }))
      );
    } catch (err: any) {
      console.error('Failed to toggle role:', err);

      // Try to extract backend error message
      const message =
        err?.response?.data?.detail || // FastAPI "detail" message
        err?.message ||                // generic JS error
        'Failed to toggle role status. Please try again.';

      setAlert({
        type: 'error',
        message,
      });
    }
  }, [setAlert]);

  const handleAssignRole = async (userId: number, roleId: number) => {
    try {
      const assignedRole = roles.find((r) => r.id === roleId);
      if (!assignedRole) return;
      await grantMemberRole(userId, assignedRole.name);

      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user.id === userId
            ? {
              ...user,
              roles: user.roles.some((r) => r.id === roleId)
                ? user.roles // already has this role
                : [...user.roles, assignedRole], // add new role
            }
            : user
        )
      );
      setAlert({
        message: `Role "${assignedRole.display_name}" assigned successfully.`,
        type: 'success',
      });
    } catch (err) {
      setAlert({ message: toApiFailure(err, t, 'tenant.errors.save_failed').message, type: 'error' });
    }
  };

  const handleConfirmRemove = async () => {
    if (!selectedUser) return;

    if (deleteMode) {
      // Confirm delete user
      try {
        await deleteUser(selectedUser.id);
        setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id));

        setAlert({
          message: `User "${selectedUser.username}" deleted successfully.`,
          type: 'success',
        });
      } catch (err) {
        setAlert({ message: toApiFailure(err, t, 'tenant.errors.save_failed').message, type: 'error' });
      }
    } else if (confirmMode === 'deactivate') {
      await handleSetActive(selectedUser, false);
    } else if (confirmMode === 'remove') {
      try {
        await removeMember(selectedUser.id);
        setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id));
        setAlert({ message: t('tenant.messages.member_removed', { name: selectedUser.username }), type: 'success' });
      } catch (err) {
        setAlert({ message: toApiFailure(err, t, 'tenant.errors.save_failed').message, type: 'error' });
      }
    } else if (selectedRole) {
      // Confirm remove role
      try {
        await removeMemberRole(selectedUser.id, selectedRole.name);
        setUsers((prevUsers) =>
          prevUsers.map((user) =>
            user.id === selectedUser.id
              ? {
                ...user,
                roles: user.roles.filter((r) => r.id !== selectedRole.id),
              }
              : user
          )
        );

        setAlert({
          message: `Role "${selectedRole.display_name}" removed successfully.`,
          type: 'success',
        });
      } catch (err) {
        setAlert({ message: toApiFailure(err, t, 'tenant.errors.save_failed').message, type: 'error' });
      }
    }

    closeConfirm();
  };

  const closeConfirm = () => {
    setConfirmModalOpen(false);
    setSelectedUser(null);
    setSelectedRole(null);
    setConfirmMode('role');
  };

  /** PATCH /members/{id}/status. Server texts (e.g. "A tenant must keep at least one active admin") are shown as is. */
  const handleSetActive = async (user: UserRow, isActive: boolean) => {
    try {
      await setMemberActive(user.id, isActive);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, is_active: isActive } : u)));
      setAlert({
        message: t(isActive ? 'tenant.messages.user_reactivated' : 'tenant.messages.user_deactivated', {
          name: user.username,
        }),
        type: 'success',
      });
    } catch (err) {
      setAlert({ message: toApiFailure(err, t, 'tenant.errors.save_failed').message, type: 'error' });
    }
  };

  const columnDefs = useMemo(() => [
    { headerName: 'ID', field: 'id', width: 80, resizable: false, filter: false },
    {
      headerName: '',
      field: 'image_url',
      width: 30,
      resizable: false,
      filter: false,
      cellStyle: { display: "flex", justifyContent: "center", alignItems: "center", padding: 0 },
      cellRenderer: ({ data }: any) => (
        <Avatar
          imageUrl={data?.image_url}   // ✅ assuming your User model has `imageUrl` (adjust if different)
          alt={data?.username}
          size={24}                   // slightly smaller for table display
          rounded="full"
        />
      ),
    },
    {
      headerName: 'Username',
      field: 'username',
      width: 230,
      resizable: false,
      filter: false,
      cellRenderer: ({ data }: { data?: UserRow }) =>
        data ? (
          <span className="flex items-center gap-2">
            <span className="truncate">{data.username}</span>
            {data.is_guest && <Badge label={t('tenant.users.guest')} variant="secondary" />}
          </span>
        ) : null,
    },
    { headerName: 'Email', field: 'email', flex: 1, resizable: false, filter: false },
    ...(isSuperAdmin
      ? [{
        headerName: t('tenant.fields.tenant'),
        field: 'client_id',
        width: 170,
        resizable: false,
        filter: false,
        valueGetter: ({ data }: { data?: UserRow }) => nameOf(data?.client_id),
      }]
      : []),
    {
      headerName: t('tenant.fields.status'),
      field: 'is_active',
      width: 110,
      resizable: false,
      filter: false,
      cellRenderer: ({ data }: { data?: UserRow }) =>
        data ? (
          <Badge
            label={data.is_active ? t('tenant.status.active') : t('tenant.status.inactive')}
            variant={data.is_active ? 'success' : 'gray'}
          />
        ) : null,
    },
    {
      headerName: 'Roles',
      field: 'roles',
      filter: false,
      resizable: false,
      pinned: "right",
      width: 230, // allow it to grow to fit
      cellRenderer: ({ data }: any) => {
        if (!data?.roles?.length) return <Badge label="No roles" variant="secondary" />;
        return data.roles.map((role: Role) => (
          <div key={role.id} className="flex items-center gap-2">
            <ModeToggle
              isActive={role.is_active ?? false}
              onToggle={() => handleToggle(role.id)}
              currentLabel={role.display_name}
              nextLabel={role.is_active ? 'Deactivate' : 'Activate'}
              disabled={!isSuperAdmin} // role.is_active is global: only the platform owner may flip it
            />
            <Button
              onClick={() => {
                setSelectedUser(data);
                setSelectedRole(role); // ✅ use the scoped 'role' from the current map iteration
                setConfirmMode('role');
                setConfirmModalOpen(true);
              }}
              variant="link"
              className='text-red-500'
              icon={<IconMinus size={18} />}
              iconOnly
              disabled={!isRoles || data.id === me?.id}
            />
          </div>
        ));
      },
      autoHeight: true,
    },
    {
      headerName: 'Permissions',
      field: 'permissions',
      filter: false,
      resizable: false,
      pinned: 'right',
      width: 250,
      autoHeight: true,
      cellRenderer: ({ data }: any) => {
        if (!data?.roles?.length) {
          return <Badge label="No permissions" variant="secondary" />;
        }

        return (
          <div className="flex flex-col gap-2">
            {data.roles.map((role: Role) => (
              <UserPermissionList
                key={role.id}
                permissions={role.permissions || []}
                isActive={role.is_active}
              />
            ))}
          </div>
        );
      },
    },
    {
      headerName: 'Assign Role',
      field: 'assignRole',
      filter: false,
      sortable: false,
      resizable: false,
      pinned: "right",
      width: 200,
      cellRenderer: ({ data }: any) => {
        const dropdownItems = roles.map((role) => ({
          label: role.display_name,
          value: String(role.id),
        }));

        return (
          <div className="flex flex-col gap-2">
            <DropdownButton
              label="Assign Role"
              items={dropdownItems}
              disabled={!isRoles || data.id === me?.id}
              onSelect={(item) => handleAssignRole(data.id, parseInt(item.value))}
              variant="secondary"
              size="xs"
            />
          </div>

        );
      },
    },
    {
      headerName: '',
      field: 'actions',
      width: 170,
      filter: false,
      sortable: false,
      resizable: false,
      pinned: "right",
      cellStyle: { textAlign: "center" },
      cellRenderer: ({ data }: { data?: UserRow }) => {
        if (!data) return null;
        const isSelf = data.id === me?.id; // never act on your own row
        return (
          <div className="flex items-center justify-center gap-1 h-full">
            <ActionButtons
              row={data}
              onEdit={(row) => navigate(`/users/${row.id}/edit`)}
              onDelete={(row) => {
                setSelectedUser(row);
                setConfirmMode('delete');
                setConfirmModalOpen(true);
              }}
              disableDelete={!isRoles || isSelf || data.is_guest}
            />
            {/* A guest's account belongs to another organisation: only the membership can be ended. */}
            {data.is_guest && (
              <Button
                label={t('tenant.users.remove_member')}
                icon={<IconUserMinus size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent text-red-500"
                disabled={!isRoles || isSelf}
                onClick={() => {
                  setSelectedUser(data);
                  setConfirmMode('remove');
                  setConfirmModalOpen(true);
                }}
              />
            )}
            {!data.is_guest && data.is_active && (
              <Button
                label={t('tenant.users.deactivate')}
                icon={<IconUserOff size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent text-red-500"
                disabled={!isRoles || isSelf}
                onClick={() => {
                  setSelectedUser(data);
                  setConfirmMode('deactivate');
                  setConfirmModalOpen(true);
                }}
              />
            )}
            {!data.is_guest && !data.is_active && (
              <Button
                label={t('tenant.users.reactivate')}
                icon={<IconUserCheck size={16} stroke={1.5} />}
                iconOnly
                variant="secondary"
                size="xs"
                rounded="full"
                className="bg-transparent text-green-600"
                disabled={!isRoles || isSelf}
                onClick={() => handleSetActive(data, true)}
              />
            )}
          </div>
        );
      },
    },
  ], [isRoles, isSuperAdmin, roles, handleToggle, me?.id, t, nameOf]);



  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getAllUsers();
        setUsers(res);
      } catch (err) {
        console.error('Failed to fetch users:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await getAllRoles();
        setRoles(res);
      } catch (err) {
        console.error('Failed to fetch roles:', err);
      }
    };
    fetchRoles();
  }, []);

  if (loading) return <LinearProgress
    position='absolute'
    thickness="h-1"
    duration={3000}
  />;

  if (!isRoles) {
    return <AccessDenied />
  }

  const tenantSelect = isSuperAdmin && (
    <div className="mb-4 max-w-xs">
      <FloatingLabelSelect
        id="users_tenant_filter"
        name="tenant"
        label={t('tenant.fields.tenant')}
        value={tenantFilter}
        onChange={(e) => setTenantFilter(e.target.value)}
      >
        <option value="">{t('tenant.users.all_tenants')}</option>
        {tenants.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name}
          </option>
        ))}
      </FloatingLabelSelect>
    </div>
  );

  return (
    <div className="flex flex-col h-full min-h-0">
      <PageTitle
        title="User Management"
        subtitle="Manage user accounts, assign roles, control role status, and review permissions to ensure each user has the appropriate level of access.  
"
        actions={
          <Button
            label={t('tenant.invite.button')}
            variant="secondary"
            icon={<IconUserPlus size={16} className="text-gray-500" />}
            iconPosition="left"
            rounded="lg"
            onClick={() => setInviteOpen(true)}
          />
        }
      />

      <Tabs
        tabs={[
          { id: 'users', label: t('tenant.users.tab_users') },
          { id: 'invitations', label: t('tenant.users.tab_invitations') },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        equalWidth={false}
        variant='pill'
        className="mb-4"
      />

      {tenantSelect}

      {activeTab === 'users' ? (
        <div style={{ flex: '1 1 auto', minHeight: 0 }}>
          <DataGrid
            rowData={visibleUsers}
            columnDefs={columnDefs}
            pagination
            paginationPageSize={10}
            height="auto"
          />
        </div>
      ) : (
        <div style={{ flex: '1 1 auto', minHeight: 0 }}>
          <InvitationsPanel
            invites={invites}
            loading={invitesLoading}
            error={invitesError}
            saving={invitesSaving}
            onRevoke={(invite: Invite) => inviteActions.revoke(invite.id)}
            onRetry={inviteActions.fetchInvites}
          />
        </div>
      )}

      <InviteStaffModal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        roles={roles}
        saving={invitesSaving}
        isSuperAdmin={isSuperAdmin}
        tenants={tenants}
        defaultTenantId={tenantFilter}
        onSubmit={inviteActions.invite}
      />

      <Modal
        showCloseButton={false}
        size='xsmall'
        isOpen={confirmModalOpen}
        onClose={closeConfirm}
        content={
          <div className="text-sm px-10 pt-6 pb-10 text-center space-y-2">
            <IconAlertCircle size={64} className="text-red-500 mb-4 mx-auto" />
            {confirmMode === 'delete' ? (
              <>
                <p>
                  Are you sure you want to delete user{' '}
                  <strong>{selectedUser?.username}</strong>?
                </p>
                <p className="text-amber-600 dark:text-amber-400">{t('tenant.users.delete_warning')}</p>
              </>
            ) : confirmMode === 'remove' ? (
              <>
                <p>{t('tenant.users.remove_member_confirm', { name: selectedUser?.username ?? '' })}</p>
                <p className="text-gray-500 dark:text-gray-300">{t('tenant.users.remove_member_note')}</p>
              </>
            ) : confirmMode === 'deactivate' ? (
              <>
                <p>
                  {t('tenant.users.deactivate_confirm', { name: selectedUser?.username ?? '' })}
                </p>
                <p className="text-gray-500 dark:text-gray-300">{t('tenant.users.deactivate_note')}</p>
              </>
            ) : (
              <>
                Are you sure you want to remove role{' '}
                <strong>{selectedRole?.display_name}</strong> from user{' '}
                <strong>{selectedUser?.username}</strong>?
              </>
            )}
          </div>
        }
        actions={
          <div className="flex gap-4">
            <Button
              label={confirmMode === 'deactivate' ? t('tenant.users.deactivate') : 'Yes, Remove'}
              variant="danger"
              onClick={handleConfirmRemove}
              className='min-w-[100px]'
              rounded='lg'
            />
            <Button
              label="Cancel"
              variant="secondary"
              onClick={closeConfirm}
              className='min-w-[100px]'
              rounded='lg'
            />
          </div>
        }
      />
    </div>
  );
};

export default UserManagementPage;
